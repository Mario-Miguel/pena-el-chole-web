package com.penaelchole.backend.finance;

import static org.assertj.core.api.Assertions.assertThat;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.Collections;
import java.util.List;

import org.junit.jupiter.api.Test;

import com.google.api.services.sheets.v4.model.GridRange;
import com.google.api.services.sheets.v4.model.Request;

/** Las partes del writer de Google que no llaman a Google. */
class GoogleSheetsReportWriterTest {

    private static List<Object> row(Object... values) {
        return new ArrayList<>(Arrays.asList(values));
    }

    @Test
    void findsTheHeaderBelowTheTotalsRow() {
        // Como la plantilla de Google: totales en la fila 1, cabecera en la 2, desde la columna B
        List<List<Object>> cells = List.of(
                row("", "Total", "30,00 €"),
                row("", "Socio", "Total Aportado (€)", "Meses Pagados"),
                row("", "Ana", "10", "1"));

        assertThat(GoogleSheetsReportWriter.findHeader(cells, List.of("Socio", "Total Aportado (€)", "Meses Pagados")))
                .isEqualTo(new HeaderPosition(1, 1));
    }

    @Test
    void findsTwoTablesSideBySide() {
        List<List<Object>> cells = List.of(
                row(),
                row("", "Socio", "Cervezas", "", "Fecha", "Tipo"));

        assertThat(GoogleSheetsReportWriter.findHeader(cells, List.of("Socio", "Cervezas")))
                .isEqualTo(new HeaderPosition(1, 1));
        assertThat(GoogleSheetsReportWriter.findHeader(cells, List.of("Fecha", "Tipo")))
                .isEqualTo(new HeaderPosition(1, 4));
    }

    @Test
    void headerNotFound() {
        List<List<Object>> cells = List.of(row("Socio", "Cervezas"));

        assertThat(GoogleSheetsReportWriter.findHeader(cells, List.of("Socio", "Debe (€)"))).isNull();
        // Pestaña vacía: la API no devuelve values
        assertThat(GoogleSheetsReportWriter.findHeader(null, List.of("Socio"))).isNull();
    }

    @Test
    void convertsValuesForUserEntered() {
        List<List<Object>> rows = new ArrayList<>();
        rows.add(row(new BigDecimal("10.50"), 3L, LocalDate.of(2026, 5, 1), true, "00701", "=1+1", "", null));

        assertThat(GoogleSheetsReportWriter.toGoogleRows(rows)).containsExactly(
                List.of(10.5, 3.0, "2026-05-01", true, "'00701", "'=1+1", "", ""));
    }

    @Test
    void buildsA1Ranges() {
        assertThat(GoogleSheetsReportWriter.dataRange("Cuotas", 2, 1, 15)).isEqualTo("'Cuotas'!B3:P");
        assertThat(GoogleSheetsReportWriter.cellAddress("Lotería", 2, 12)).isEqualTo("'Lotería'!M3");
        assertThat(GoogleSheetsReportWriter.quote("Peña's")).isEqualTo("'Peña''s'");
    }

    private static GridRange grid(int startRow, int endRow, int firstCol, int endCol) {
        return new GridRange().setSheetId(7).setStartRowIndex(startRow).setEndRowIndex(endRow)
                .setStartColumnIndex(firstCol).setEndColumnIndex(endCol);
    }

    private static ReportTable tableWithRows(int rows) {
        return new ReportTable("T", List.of("A", "B"), Collections.nCopies(rows, List.<Object>of("x", 1)));
    }

    @Test
    void findsTheTotalsRowBelowTheData() {
        // Cabecera en la fila 2 (índice 1), dos filas de datos y los totales
        List<List<Object>> cells = List.of(
                row(),
                row("", "Socio", "Cervezas"),
                row("", "Ana", "3"),
                row("", "Luis", "2"),
                row("", "Totales", "5"));

        assertThat(GoogleSheetsReportWriter.layout(cells, new HeaderPosition(1, 1), 2))
                .isEqualTo(new GoogleSheetsReportWriter.TableLayout(1, 1, 2, 2, true));
    }

    @Test
    void tableWithoutTotals() {
        List<List<Object>> cells = List.of(row("Campaña", "Vendidas"), row("Navidad", "10"));

        assertThat(GoogleSheetsReportWriter.layout(cells, new HeaderPosition(0, 0), 2))
                .isEqualTo(new GoogleSheetsReportWriter.TableLayout(0, 0, 1, 0, false));
    }

    @Test
    void moreRowsInsertsCellsBelowTheHeaderWithTheSampleFormat() {
        var layout = new GoogleSheetsReportWriter.TableLayout(1, 1, 3, 1, true);

        List<Request> requests = GoogleSheetsReportWriter.resize(7, layout, 4);

        assertThat(requests).hasSize(2);
        assertThat(requests.get(0).getInsertRange().getRange()).isEqualTo(grid(2, 5, 1, 4));
        assertThat(requests.get(0).getInsertRange().getShiftDimension()).isEqualTo("ROWS");
        assertThat(requests.get(1).getCopyPaste().getSource()).isEqualTo(grid(5, 6, 1, 4));
        assertThat(requests.get(1).getCopyPaste().getDestination()).isEqualTo(grid(2, 5, 1, 4));
        assertThat(requests.get(1).getCopyPaste().getPasteType()).isEqualTo("PASTE_FORMAT");
    }

    @Test
    void fewerRowsDeletesCellsBelowTheHeader() {
        var layout = new GoogleSheetsReportWriter.TableLayout(1, 1, 3, 5, true);

        List<Request> requests = GoogleSheetsReportWriter.resize(7, layout, 2);

        assertThat(requests).hasSize(1);
        assertThat(requests.get(0).getDeleteRange().getRange()).isEqualTo(grid(2, 5, 1, 4));
        assertThat(requests.get(0).getDeleteRange().getShiftDimension()).isEqualTo("ROWS");
    }

    @Test
    void sameRowsOrNoTotalsChangesNothing() {
        assertThat(GoogleSheetsReportWriter.resize(7, new GoogleSheetsReportWriter.TableLayout(1, 1, 3, 2, true), 2))
                .isEmpty();
        assertThat(GoogleSheetsReportWriter.resize(7, new GoogleSheetsReportWriter.TableLayout(1, 1, 3, 0, false), 9))
                .isEmpty();
    }

    @Test
    void aTableMovesWhenTheOneAboveGrows() {
        List<GoogleSheetsReportWriter.TableLayout> layouts = List.of(
                new GoogleSheetsReportWriter.TableLayout(1, 1, 3, 1, true),    // arriba: de 1 a 3 filas
                new GoogleSheetsReportWriter.TableLayout(6, 2, 4, 1, true),    // debajo, columnas que se cruzan
                new GoogleSheetsReportWriter.TableLayout(6, 6, 7, 1, true));   // debajo, pero en otras columnas
        List<ReportTable> tables = List.of(tableWithRows(3), tableWithRows(1), tableWithRows(1));

        assertThat(GoogleSheetsReportWriter.shiftFromAbove(layouts, tables, 0)).isZero();
        assertThat(GoogleSheetsReportWriter.shiftFromAbove(layouts, tables, 1)).isEqualTo(2);
        assertThat(GoogleSheetsReportWriter.shiftFromAbove(layouts, tables, 2)).isZero();
    }

    @Test
    void anEmptyTableStillTakesOneRow() {
        assertThat(tableWithRows(0).sheetRows()).isEqualTo(1);
        assertThat(tableWithRows(3).sheetRows()).isEqualTo(3);
    }

    @Test
    void buildsAreaRanges() {
        assertThat(GoogleSheetsReportWriter.areaRange("Cuotas", 2, 1, 4, 15)).isEqualTo("'Cuotas'!B3:P5");
    }
}
