package com.penaelchole.backend.finance.sheet;

import static com.penaelchole.backend.finance.ReportValues.day;
import static com.penaelchole.backend.finance.ReportValues.sortableNumber;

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

import com.penaelchole.backend.finance.ReportContext;
import com.penaelchole.backend.finance.ReportSheet;
import com.penaelchole.backend.finance.ReportSheetBuilder;
import com.penaelchole.backend.finance.ReportTable;
import com.penaelchole.backend.lottery.Lottery;
import com.penaelchole.backend.lottery.LotteryRepository;
import com.penaelchole.backend.lotterybook.LotteryBook;
import com.penaelchole.backend.lotterybook.LotteryBookRepository;

/**
 * Hoja Lotería: todos los talonarios (vendidos o no) de las campañas creadas
 * en el periodo, y un total por campaña.
 *
 * Una campaña va al periodo en que se crea, no al de su fecha límite: "El
 * Niño 2027" se vende en diciembre de 2026 y su beneficio es de 2026. Es la
 * misma fecha con la que Contabilidad (frontend) apunta el beneficio de
 * lotería, así que informe y página cuadran y ninguna campaña sale en dos
 * periodos. "Dinero suyo" es lo
 * que va a la carroza (precio_carroza) y "Dinero nuestro" el beneficio de la
 * peña (participación − carroza), igual que el beneficio de Contabilidad.
 */
@Component
@Order(5)
public class LotterySheet implements ReportSheetBuilder {

    private final LotteryRepository lotteryRepository;
    private final LotteryBookRepository lotteryBookRepository;

    public LotterySheet(LotteryRepository lotteryRepository, LotteryBookRepository lotteryBookRepository) {
        this.lotteryRepository = lotteryRepository;
        this.lotteryBookRepository = lotteryBookRepository;
    }

    @Override
    public ReportSheet build(ReportContext context) {
        List<Lottery> lotteries = lotteryRepository.findAll().stream()
                .filter(l -> context.period().contains(date(l)))
                .sorted(Comparator.comparing(LotterySheet::date))
                .toList();
        Map<String, List<LotteryBook>> books = lotteryBookRepository.findAll().stream()
                .collect(Collectors.groupingBy(LotteryBook::getLotteryId));

        List<List<Object>> bookRows = new ArrayList<>();
        List<List<Object>> totalRows = new ArrayList<>();
        for (Lottery l : lotteries) {
            BigDecimal share = Objects.requireNonNullElse(l.getSharePrice(), BigDecimal.ZERO);
            BigDecimal carroza = Objects.requireNonNullElse(l.getFloatPrice(), BigDecimal.ZERO);
            List<LotteryBook> own = books.getOrDefault(l.getId(), List.of()).stream()
                    .sorted(Comparator.comparing((LotteryBook b) -> sortableNumber(b.getFirstNumber()))).toList();
            int sold = 0;
            int assigned = 0;
            int returned = 0;
            for (int i = 0; i < own.size(); i++) {
                LotteryBook b = own.get(i);
                int s = Objects.requireNonNullElse(b.getSoldQuantity(), 0);
                BigDecimal units = BigDecimal.valueOf(s);
                String person = Objects.toString(b.getMemberName(), "") + (b.isExternal() ? " (externo)" : "");
                bookRows.add(Arrays.asList(l.getName(), i + 1, person, b.getFirstNumber(), b.getLastNumber(), s,
                        carroza.multiply(units), share.subtract(carroza).multiply(units), share.multiply(units),
                        b.isDelivered()));
                sold += s;
                assigned += Objects.requireNonNullElse(b.getAssignedQuantity(), 0);
                returned += Objects.requireNonNullElse(b.getReturnedQuantity(), 0);
            }
            Integer total = l.getTotalTickets();
            int ordered = total != null && total > 0 ? total : assigned;
            totalRows.add(Arrays.asList(l.getName(), sold, ordered, returned));
        }
        return new ReportSheet("Lotería", List.of(
                new ReportTable("Lotería", List.of("Campaña", "Talonario", "Persona", "Nº inicial", "Nº final",
                        "Papeletas vendidas", "Dinero suyo", "Dinero nuestro", "Total", "Entregado"), bookRows),
                new ReportTable("Total_Decimos", List.of("Campaña", "Papeletas vendidas", "Papeletas pedidas",
                        "Papeletas devueltas"), totalRows)));
    }

    private static LocalDate date(Lottery l) {
        return day(l.getCreatedDate());
    }
}
