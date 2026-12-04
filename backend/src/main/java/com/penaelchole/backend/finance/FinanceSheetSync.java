package com.penaelchole.backend.finance;

import java.time.LocalDate;
import java.util.concurrent.atomic.AtomicBoolean;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;
import org.springframework.transaction.event.TransactionalEventListener;

/**
 * Cuándo se sincroniza la hoja de Google (siempre con el año en curso):
 *
 * - Tras cada cambio, con espera: FinanceChangeListener publica un
 *   FinanceChangedEvent al guardar o borrar algo que sale en el informe; aquí
 *   solo se marca `pending` (y solo si la transacción se confirmó), y cada 2
 *   minutos se sincroniza si hay algo pendiente. Veinte cuotas seguidas son
 *   una sola sincronización.
 * - Cada noche a las 3, como red de seguridad.
 * - A mano, desde POST /api/informes/contabilidad/google-sheets.
 *
 * Un fallo de Google nunca rompe la petición del usuario: las
 * sincronizaciones automáticas van en el hilo del planificador, registran el
 * error y lo reintentan en el siguiente ciclo.
 */
@Component
@ConditionalOnProperty(prefix = "app.google-sheets", name = "enabled", havingValue = "true")
public class FinanceSheetSync {

    private static final Logger log = LoggerFactory.getLogger(FinanceSheetSync.class);

    private final FinanceReportService reportService;
    private final ReportSink sink;
    private final AtomicBoolean pending = new AtomicBoolean(false);

    public FinanceSheetSync(FinanceReportService reportService, ReportSink sink) {
        this.reportService = reportService;
        this.sink = sink;
    }

    // fallbackExecution: también si el cambio se guardó sin transacción
    @TransactionalEventListener(fallbackExecution = true)
    void onFinanceChanged(FinanceChangedEvent event) {
        pending.set(true);
    }

    @Scheduled(initialDelay = 120_000, fixedDelay = 120_000)
    void syncIfPending() {
        if (pending.getAndSet(false)) {
            syncQuietly();
        }
    }

    @Scheduled(cron = "0 0 3 * * *", zone = "Europe/Madrid")
    void nightly() {
        pending.set(false);
        syncQuietly();
    }

    /** Sincroniza ya y devuelve la URL de la hoja. Lanza la excepción si falla. */
    public synchronized String syncNow() {
        LocalDate today = LocalDate.now(ReportValues.ZONE);
        FinanceReport report = reportService.build(today.withDayOfYear(1), today.withDayOfYear(today.lengthOfYear()));
        return sink.write(report);
    }

    boolean isPending() {
        return pending.get();
    }

    private void syncQuietly() {
        try {
            syncNow();
        } catch (RuntimeException e) {
            log.warn("No se pudo sincronizar la hoja de Google; se reintentará: {}", e.getMessage(), e);
            pending.set(true);
        }
    }
}
