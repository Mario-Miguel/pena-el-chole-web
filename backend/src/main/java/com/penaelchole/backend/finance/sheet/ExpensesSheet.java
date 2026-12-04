package com.penaelchole.backend.finance.sheet;

import static com.penaelchole.backend.finance.ReportValues.capitalize;
import static com.penaelchole.backend.finance.ReportValues.dayOr;

import java.time.LocalDate;
import java.util.Arrays;
import java.util.Comparator;
import java.util.List;

import org.springframework.core.annotation.Order;
import org.springframework.stereotype.Component;

import com.penaelchole.backend.finance.ReportContext;
import com.penaelchole.backend.finance.ReportSheet;
import com.penaelchole.backend.finance.ReportSheetBuilder;
import com.penaelchole.backend.finance.ReportTable;
import com.penaelchole.backend.invoice.Invoice;
import com.penaelchole.backend.invoice.InvoiceRepository;

/** Hoja Gastos: los tickets y facturas del periodo, con quién los adelantó. */
@Component
@Order(2)
public class ExpensesSheet implements ReportSheetBuilder {

    private final InvoiceRepository invoiceRepository;

    public ExpensesSheet(InvoiceRepository invoiceRepository) {
        this.invoiceRepository = invoiceRepository;
    }

    @Override
    public ReportSheet build(ReportContext context) {
        List<List<Object>> rows = invoiceRepository.findAll().stream()
                .filter(t -> context.period().contains(date(t)))
                .sorted(Comparator.comparing(ExpensesSheet::date))
                .map(t -> Arrays.<Object>asList(date(t), t.getName(), t.getSupplier(), capitalize(t.getType()),
                        t.getAmount(), t.isPaid(), t.getPaymentDate(), t.getMemberName(), t.getNotes()))
                .toList();
        ReportTable table = new ReportTable("Gastos", List.of("Fecha", "Concepto", "Proveedor", "Tipo",
                "Importe (€)", "Pagado", "Fecha de pago", "Adelantado por", "Notas"), rows);
        return new ReportSheet("Gastos", List.of(table));
    }

    private static LocalDate date(Invoice t) {
        return dayOr(t.getDate(), t.getCreatedDate());
    }
}
