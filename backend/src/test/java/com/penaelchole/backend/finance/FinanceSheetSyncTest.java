package com.penaelchole.backend.finance;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

import java.time.Instant;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

/** Cuándo sincroniza FinanceSheetSync, con un destino falso en vez de Google. */
class FinanceSheetSyncTest {

    private final List<FinanceReport> written = new ArrayList<>();
    private boolean failing;
    private FinanceSheetSync sync;

    @BeforeEach
    void setUp() {
        FinanceReportService reportService = mock(FinanceReportService.class);
        when(reportService.build(any(), any())).thenAnswer(inv -> new FinanceReport(
                inv.getArgument(0), inv.getArgument(1), Instant.now(), List.of(), Map.of()));
        ReportSink sink = report -> {
            if (failing) {
                throw new IllegalStateException("Google no responde");
            }
            written.add(report);
            return "https://docs.google.com/spreadsheets/d/test/edit";
        };
        sync = new FinanceSheetSync(reportService, sink);
    }

    @Test
    void withoutChangesNothingIsWritten() {
        sync.syncIfPending();

        assertThat(written).isEmpty();
    }

    @Test
    void manyChangesAreOneSync() {
        sync.onFinanceChanged(new FinanceChangedEvent());
        sync.onFinanceChanged(new FinanceChangedEvent());
        sync.syncIfPending();
        sync.syncIfPending();

        assertThat(written).hasSize(1);
        assertThat(sync.isPending()).isFalse();
    }

    @Test
    void syncsTheCurrentYear() {
        assertThat(sync.syncNow()).isEqualTo("https://docs.google.com/spreadsheets/d/test/edit");

        int year = LocalDate.now(ReportValues.ZONE).getYear();
        assertThat(written.getFirst().from()).isEqualTo(LocalDate.of(year, 1, 1));
        assertThat(written.getFirst().to()).isEqualTo(LocalDate.of(year, 12, 31));
    }

    @Test
    void aFailureIsRetried() {
        failing = true;
        sync.onFinanceChanged(new FinanceChangedEvent());
        sync.syncIfPending();
        assertThat(sync.isPending()).isTrue();

        failing = false;
        sync.syncIfPending();
        assertThat(written).hasSize(1);
        assertThat(sync.isPending()).isFalse();
    }

    @Test
    void nightlySyncRunsWithoutChanges() {
        sync.nightly();

        assertThat(written).hasSize(1);
    }
}
