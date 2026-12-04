package com.penaelchole.backend.finance.sheet;

import static com.penaelchole.backend.finance.ReportValues.EXPENSE;
import static com.penaelchole.backend.finance.ReportValues.GUESTS;
import static com.penaelchole.backend.finance.ReportValues.INCOME;
import static com.penaelchole.backend.finance.ReportValues.category;
import static com.penaelchole.backend.finance.ReportValues.day;
import static com.penaelchole.backend.finance.ReportValues.dayOr;
import static com.penaelchole.backend.finance.ReportValues.firstNonBlank;
import static com.penaelchole.backend.finance.ReportValues.positive;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.Comparator;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.stream.Collectors;

import org.springframework.core.annotation.Order;
import org.springframework.stereotype.Component;

import com.penaelchole.backend.beerbatch.BeerBatch;
import com.penaelchole.backend.beerbatch.BeerBatchRepository;
import com.penaelchole.backend.beerpayment.BeerPayment;
import com.penaelchole.backend.beerpayment.BeerPaymentRepository;
import com.penaelchole.backend.cashmovement.CashMovement;
import com.penaelchole.backend.cashmovement.CashMovementRepository;
import com.penaelchole.backend.finance.ReportContext;
import com.penaelchole.backend.finance.ReportPeriod;
import com.penaelchole.backend.finance.ReportSheet;
import com.penaelchole.backend.finance.ReportSheetBuilder;
import com.penaelchole.backend.finance.ReportTable;
import com.penaelchole.backend.invoice.Invoice;
import com.penaelchole.backend.invoice.InvoiceRepository;
import com.penaelchole.backend.recordedpayment.RecordedPayment;
import com.penaelchole.backend.recordedpayment.RecordedPaymentRepository;
import com.penaelchole.backend.supplier.Supplier;
import com.penaelchole.backend.supplier.SupplierRepository;
import com.penaelchole.backend.supplierdebt.SupplierDebt;
import com.penaelchole.backend.supplierdebt.SupplierDebtRepository;

/**
 * Hoja Movimientos: todo el dinero que entra y sale, salvo cuotas y lotería
 * (tienen sus hojas y el Resumen las suma aparte). Mismas reglas que
 * consolidarContabilidad en el frontend:
 * caja, tickets (todos; si no están pagados quedan "Pendiente"), pagos de
 * cerveza, pagos registrados, lotes de cerveza y deudas ya pagadas.
 */
@Component
@Order(1)
public class MovementsSheet implements ReportSheetBuilder {

    private final CashMovementRepository cashMovementRepository;
    private final InvoiceRepository invoiceRepository;
    private final BeerPaymentRepository beerPaymentRepository;
    private final RecordedPaymentRepository recordedPaymentRepository;
    private final BeerBatchRepository beerBatchRepository;
    private final SupplierDebtRepository supplierDebtRepository;
    private final SupplierRepository supplierRepository;

    public MovementsSheet(CashMovementRepository cashMovementRepository, InvoiceRepository invoiceRepository,
            BeerPaymentRepository beerPaymentRepository, RecordedPaymentRepository recordedPaymentRepository,
            BeerBatchRepository beerBatchRepository, SupplierDebtRepository supplierDebtRepository,
            SupplierRepository supplierRepository) {
        this.cashMovementRepository = cashMovementRepository;
        this.invoiceRepository = invoiceRepository;
        this.beerPaymentRepository = beerPaymentRepository;
        this.recordedPaymentRepository = recordedPaymentRepository;
        this.beerBatchRepository = beerBatchRepository;
        this.supplierDebtRepository = supplierDebtRepository;
        this.supplierRepository = supplierRepository;
    }

    private record Movement(LocalDate date, String concept, String type, String category, BigDecimal amount,
            String status, String paidBy, String notes) {

        List<Object> row() {
            return Arrays.asList(date, concept, type, category, amount, status, paidBy, notes);
        }
    }

    @Override
    public ReportSheet build(ReportContext context) {
        ReportPeriod period = context.period();
        List<Movement> movements = new ArrayList<>();
        cashBook(period, movements);
        invoices(period, movements);
        beerPayments(period, context.memberNames(), movements);
        recordedPayments(period, movements);
        beerBatches(period, movements);
        paidSupplierDebts(period, movements);

        movements.sort(Comparator.comparing(Movement::date).thenComparing(Movement::concept,
                Comparator.nullsLast(Comparator.naturalOrder())));
        ReportTable table = new ReportTable("Movimientos",
                List.of("Fecha", "Concepto/Descripción", "Tipo", "Categoría", "Importe (€)", "Estado",
                        "Pagado por", "Notas"),
                movements.stream().map(Movement::row).toList());
        return new ReportSheet("Movimientos", List.of(table));
    }

    private void cashBook(ReportPeriod period, List<Movement> out) {
        for (CashMovement m : cashMovementRepository.findAll()) {
            if (!period.contains(m.getDate()) || m.getQuantity() == null) {
                continue;
            }
            boolean income = "ingreso".equals(m.getType()) || m.getQuantity().signum() > 0;
            out.add(new Movement(m.getDate(), m.getConcept(), income ? INCOME : EXPENSE, category(m.getCategory()),
                    m.getQuantity().abs(), income ? "Cobrado" : "Pagado", m.getUserName(), m.getNotes()));
        }
    }

    // Todos son gasto; si no están pagados, alguien lo adelantó
    private void invoices(ReportPeriod period, List<Movement> out) {
        for (Invoice t : invoiceRepository.findAll()) {
            LocalDate date = dayOr(t.getDate(), t.getCreatedDate());
            if (!period.contains(date) || !positive(t.getAmount())) {
                continue;
            }
            String name = firstNonBlank(t.getName(), t.getSupplier(), "Sin nombre");
            out.add(new Movement(date, "Ticket: " + name, EXPENSE, category("ticket"), t.getAmount(),
                    t.isPaid() ? "Pagado" : "Pendiente", t.getMemberName(), t.getNotes()));
        }
    }

    // Los importes negativos son correcciones de pagos anteriores
    private void beerPayments(ReportPeriod period, Map<String, String> memberNames, List<Movement> out) {
        for (BeerPayment p : beerPaymentRepository.findAll()) {
            LocalDate date = day(p.getDate() != null ? p.getDate() : p.getCreatedDate());
            if (!period.contains(date) || p.getAmount() == null || p.getAmount().signum() == 0) {
                continue;
            }
            boolean correction = p.getAmount().signum() < 0;
            String who = p.getMemberId() == null ? GUESTS : memberNames.getOrDefault(p.getMemberId(), "");
            out.add(new Movement(date, (correction ? "Corrección pago cerveza: " : "Pago cerveza: ") + who,
                    correction ? EXPENSE : INCOME, category("cerveza"), p.getAmount().abs(),
                    correction ? "Pagado" : "Cobrado", who, p.getNotes()));
        }
    }

    private void recordedPayments(ReportPeriod period, List<Movement> out) {
        for (RecordedPayment p : recordedPaymentRepository.findAll()) {
            LocalDate date = day(p.getCreatedDate());
            if (!period.contains(date) || !positive(p.getAmount())) {
                continue;
            }
            out.add(new Movement(date, "Pago: " + Objects.toString(p.getPerson(), ""), INCOME, category("otros"),
                    p.getAmount(), "Cobrado", p.getPerson(), null));
        }
    }

    private void beerBatches(ReportPeriod period, List<Movement> out) {
        for (BeerBatch b : beerBatchRepository.findAll()) {
            LocalDate date = dayOr(b.getDate(), b.getCreatedDate());
            if (!period.contains(date) || !positive(b.getCost())) {
                continue;
            }
            out.add(new Movement(date, "Lote cerveza: " + Objects.toString(b.getType(), ""), EXPENSE,
                    category("cerveza"), b.getCost(), "Pagado", null, b.getNotes()));
        }
    }

    // Solo las pagadas son dinero que ha salido (las pendientes van al Resumen)
    private void paidSupplierDebts(ReportPeriod period, List<Movement> out) {
        Map<String, String> suppliers = supplierRepository.findAll().stream()
                .collect(Collectors.toMap(Supplier::getId, Supplier::getName));
        for (SupplierDebt d : supplierDebtRepository.findAll()) {
            LocalDate date = dayOr(d.getPaymentDate(), d.getUpdatedDate());
            if (!d.isPaid() || !period.contains(date) || !positive(d.getAmount())) {
                continue;
            }
            String concept = "Pago a proveedor: " + suppliers.getOrDefault(d.getSupplierId(), "Proveedor eliminado")
                    + (d.getConcept() != null ? " - " + d.getConcept() : "");
            out.add(new Movement(date, concept, EXPENSE, category("deuda"), d.getAmount(), "Pagado", null,
                    d.getNotes()));
        }
    }
}
