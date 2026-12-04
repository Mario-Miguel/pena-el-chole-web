package com.penaelchole.backend.finance.sheet;

import java.math.BigDecimal;
import java.time.YearMonth;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.stream.IntStream;

import org.springframework.core.annotation.Order;
import org.springframework.stereotype.Component;

import com.penaelchole.backend.fee.Fee;
import com.penaelchole.backend.fee.FeeRepository;
import com.penaelchole.backend.finance.ReportContext;
import com.penaelchole.backend.finance.ReportPeriod;
import com.penaelchole.backend.finance.ReportSheet;
import com.penaelchole.backend.finance.ReportSheetBuilder;
import com.penaelchole.backend.finance.ReportTable;
import com.penaelchole.backend.member.Member;
import com.penaelchole.backend.member.MemberRepository;

/**
 * Hoja Cuotas: una fila por socio (categorías socios y cargos, más quien
 * tenga cuotas pagadas en el periodo). Una cuota cuenta si es de un mes del
 * periodo o, si no es de ningún mes, si se pagó dentro del periodo. Las
 * columnas de mes son booleanas (VERDADERO si ese mes está pagado; pensado para un año).
 */
@Component
@Order(3)
public class FeesSheet implements ReportSheetBuilder {

    private static final String[] MONTHS = { "Enero", "Febrero", "Marzo", "Abril", "Mayo", "Junio", "Julio",
            "Agosto", "Septiembre", "Octubre", "Noviembre", "Diciembre" };

    private final FeeRepository feeRepository;
    private final MemberRepository memberRepository;

    public FeesSheet(FeeRepository feeRepository, MemberRepository memberRepository) {
        this.feeRepository = feeRepository;
        this.memberRepository = memberRepository;
    }

    @Override
    public ReportSheet build(ReportContext context) {
        ReportPeriod period = context.period();
        Map<String, FeeRow> rows = new LinkedHashMap<>();
        memberRepository.findAll().stream()
                .filter(m -> "socios".equals(m.getCategory()) || "cargos".equals(m.getCategory()))
                .sorted(Comparator.comparing(Member::getName, String.CASE_INSENSITIVE_ORDER))
                .forEach(m -> rows.put(m.getId(), new FeeRow(m.getName())));

        for (Fee f : feeRepository.findAll()) {
            if (!f.isPaid() || f.getAmount() == null) {
                continue;
            }
            YearMonth month = f.getMonth() != null ? YearMonth.parse(f.getMonth()) : null;
            boolean inPeriod = month != null ? period.contains(month) : period.contains(f.getPaymentDate());
            if (!inPeriod) {
                continue;
            }
            String key = f.getMemberId() != null ? f.getMemberId() : "nombre:" + f.getMemberName();
            FeeRow row = rows.computeIfAbsent(key, k -> new FeeRow(Objects.toString(f.getMemberName(), "")));
            row.total = row.total.add(f.getAmount());
            if (month != null) {
                row.months[month.getMonthValue() - 1] = true;
            }
        }

        List<String> headers = new ArrayList<>(List.of("Socio", "Total Aportado (€)", "Meses Pagados"));
        headers.addAll(List.of(MONTHS));
        ReportTable table = new ReportTable("Cuotas", headers, rows.values().stream().map(FeeRow::row).toList());
        return new ReportSheet("Cuotas", List.of(table));
    }

    private static final class FeeRow {
        final String name;
        BigDecimal total = BigDecimal.ZERO;
        final boolean[] months = new boolean[12];

        FeeRow(String name) {
            this.name = name;
        }

        List<Object> row() {
            long paid = IntStream.range(0, months.length).filter(i -> months[i]).count();
            List<Object> row = new ArrayList<>(List.of(name, total, paid));
            for (boolean m : months) {
                row.add(m);
            }
            return row;
        }
    }
}
