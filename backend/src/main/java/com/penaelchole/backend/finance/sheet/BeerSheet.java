package com.penaelchole.backend.finance.sheet;

import static com.penaelchole.backend.finance.ReportValues.GUESTS;
import static com.penaelchole.backend.finance.ReportValues.day;
import static com.penaelchole.backend.finance.ReportValues.dayOr;
import static com.penaelchole.backend.finance.ReportValues.parseDecimal;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.Comparator;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.function.Function;

import org.springframework.core.annotation.Order;
import org.springframework.stereotype.Component;

import com.penaelchole.backend.appconfig.AppConfig;
import com.penaelchole.backend.appconfig.AppConfigRepository;
import com.penaelchole.backend.beerbatch.BeerBatch;
import com.penaelchole.backend.beerbatch.BeerBatchRepository;
import com.penaelchole.backend.beerconsumption.BeerConsumption;
import com.penaelchole.backend.beerconsumption.BeerConsumptionRepository;
import com.penaelchole.backend.beerpayment.BeerPayment;
import com.penaelchole.backend.beerpayment.BeerPaymentRepository;
import com.penaelchole.backend.finance.ReportContext;
import com.penaelchole.backend.finance.ReportPeriod;
import com.penaelchole.backend.finance.ReportSheet;
import com.penaelchole.backend.finance.ReportSheetBuilder;
import com.penaelchole.backend.finance.ReportTable;

/**
 * Hoja Cerveza: cuentas por socio y lotes comprados.
 *
 * Cuentas: cervezas apuntadas en el periodo (por fecha de alta del consumo)
 * por el precio actual, y pagos con fecha en el periodo. Incluye lo
 * archivado, porque el archivo cierra temporadas, no periodos.
 */
@Component
@Order(4)
public class BeerSheet implements ReportSheetBuilder {

    /** Clave de AppConfig con el precio de una cerveza (la misma que usa el frontend). */
    static final String PRICE_KEY = "cerveza_precio";

    private final BeerConsumptionRepository beerConsumptionRepository;
    private final BeerPaymentRepository beerPaymentRepository;
    private final BeerBatchRepository beerBatchRepository;
    private final AppConfigRepository appConfigRepository;

    public BeerSheet(BeerConsumptionRepository beerConsumptionRepository,
            BeerPaymentRepository beerPaymentRepository, BeerBatchRepository beerBatchRepository,
            AppConfigRepository appConfigRepository) {
        this.beerConsumptionRepository = beerConsumptionRepository;
        this.beerPaymentRepository = beerPaymentRepository;
        this.beerBatchRepository = beerBatchRepository;
        this.appConfigRepository = appConfigRepository;
    }

    @Override
    public ReportSheet build(ReportContext context) {
        return new ReportSheet("Cerveza", List.of(accounts(context), purchases(context.period())));
    }

    private ReportTable accounts(ReportContext context) {
        ReportPeriod period = context.period();
        BigDecimal price = appConfigRepository.findByKey(PRICE_KEY).map(AppConfig::getValue)
                .map(v -> parseDecimal(v, BigDecimal.ONE)).orElse(BigDecimal.ONE);
        Function<String, String> account = id -> id == null ? GUESTS
                : context.memberNames().getOrDefault(id, "Integrante eliminado");

        Map<String, Long> beers = new LinkedHashMap<>();
        for (BeerConsumption c : beerConsumptionRepository.findAll()) {
            if (period.contains(day(c.getCreatedDate()))) {
                beers.merge(account.apply(c.getMemberId()), (long) c.getQuantity(), Long::sum);
            }
        }
        Map<String, BigDecimal> paid = new LinkedHashMap<>();
        for (BeerPayment p : beerPaymentRepository.findAll()) {
            LocalDate date = day(p.getDate() != null ? p.getDate() : p.getCreatedDate());
            if (period.contains(date) && p.getAmount() != null) {
                paid.merge(account.apply(p.getMemberId()), p.getAmount(), BigDecimal::add);
            }
        }

        // Socios por nombre e invitados al final
        List<String> names = new ArrayList<>(beers.keySet());
        paid.keySet().stream().filter(n -> !beers.containsKey(n)).forEach(names::add);
        names.sort(Comparator.comparing((String n) -> n.equals(GUESTS)).thenComparing(String.CASE_INSENSITIVE_ORDER));

        List<List<Object>> rows = names.stream().map(n -> {
            long count = beers.getOrDefault(n, 0L);
            BigDecimal owed = price.multiply(BigDecimal.valueOf(count));
            BigDecimal payments = paid.getOrDefault(n, BigDecimal.ZERO);
            return Arrays.<Object>asList(n, count, owed, payments, owed.subtract(payments));
        }).toList();
        return new ReportTable("Cerveza", List.of("Socio", "Cervezas", "Debe (€)", "Pagado (€)", "Pendiente (€)"), rows);
    }

    private ReportTable purchases(ReportPeriod period) {
        List<List<Object>> rows = beerBatchRepository.findAll().stream()
                .filter(b -> period.contains(date(b)))
                .sorted(Comparator.comparing(BeerSheet::date))
                .map(b -> Arrays.<Object>asList(date(b), b.getType(), b.getQuantity(), b.getCost()))
                .toList();
        return new ReportTable("Compras_Cerveza", List.of("Fecha", "Tipo", "Cantidad", "Coste (€)"), rows);
    }

    private static LocalDate date(BeerBatch b) {
        return dayOr(b.getDate(), b.getCreatedDate());
    }
}
