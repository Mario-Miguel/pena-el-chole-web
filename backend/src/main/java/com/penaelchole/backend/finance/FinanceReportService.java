package com.penaelchole.backend.finance;

import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;
import java.time.format.DateTimeFormatter;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.penaelchole.backend.member.Member;
import com.penaelchole.backend.member.MemberRepository;
import com.penaelchole.backend.supplierdebt.SupplierDebt;
import com.penaelchole.backend.supplierdebt.SupplierDebtRepository;

/**
 * Monta el informe de contabilidad de un periodo recorriendo las hojas
 * (implementaciones de ReportSheetBuilder en el paquete finance.sheet, en el
 * orden de su @Order). Para añadir una hoja no hay que tocar esta clase.
 *
 * La hoja Resumen no tiene builder: sus fórmulas están en la plantilla y
 * suman los totales de las demás tablas. Aquí solo se rellenan sus celdas
 * con nombre (periodo, fecha de generación y deudas pendientes).
 *
 * Lo ven los mismos que la página Contabilidad: admin (presidente y
 * vicepresidente) y cualquier otro cargo.
 */
@Service
@PreAuthorize("hasAnyRole('ADMIN', 'SECRETARIO', 'TESORERO', 'VOCAL')")
public class FinanceReportService {

    private static final DateTimeFormatter DAY = DateTimeFormatter.ofPattern("dd/MM/yyyy");
    private static final DateTimeFormatter DAY_TIME = DateTimeFormatter.ofPattern("dd/MM/yyyy HH:mm");

    // Spring inyecta todas las hojas ordenadas por @Order
    private final List<ReportSheetBuilder> sheets;
    private final MemberRepository memberRepository;
    private final SupplierDebtRepository supplierDebtRepository;

    public FinanceReportService(List<ReportSheetBuilder> sheets, MemberRepository memberRepository,
            SupplierDebtRepository supplierDebtRepository) {
        this.sheets = sheets;
        this.memberRepository = memberRepository;
        this.supplierDebtRepository = supplierDebtRepository;
    }

    @Transactional(readOnly = true)
    public FinanceReport build(LocalDate from, LocalDate to) {
        ReportPeriod period = new ReportPeriod(from, to);
        Map<String, String> memberNames = memberRepository.findAll().stream()
                .collect(Collectors.toMap(Member::getId, Member::getName));
        ReportContext context = new ReportContext(period, memberNames, Instant.now());

        List<ReportSheet> built = sheets.stream().map(sheet -> sheet.build(context)).toList();
        return new FinanceReport(from, to, context.generatedAt(), built, summaryValues(context));
    }

    private Map<String, Object> summaryValues(ReportContext context) {
        BigDecimal pendingDebts = supplierDebtRepository.findAll().stream()
                .filter(d -> !d.isPaid()).map(SupplierDebt::getAmount).reduce(BigDecimal.ZERO, BigDecimal::add);
        Map<String, Object> named = new LinkedHashMap<>();
        named.put("Periodo", "Contabilidad del " + context.period().from().format(DAY) + " al "
                + context.period().to().format(DAY));
        named.put("DeudasPendientes", pendingDebts);
        named.put("Generado", "Generado el " + context.generatedAt().atZone(ReportValues.ZONE).format(DAY_TIME));
        return named;
    }
}
