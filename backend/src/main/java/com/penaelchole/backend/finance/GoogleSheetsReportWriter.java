package com.penaelchole.backend.finance;

import java.io.IOException;
import java.io.InputStream;
import java.nio.file.Files;
import java.nio.file.Path;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.Set;

import org.apache.poi.ss.util.CellReference;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.stereotype.Component;

import com.google.api.client.googleapis.json.GoogleJsonResponseException;
import com.google.api.client.http.javanet.NetHttpTransport;
import com.google.api.client.json.gson.GsonFactory;
import com.google.api.services.sheets.v4.Sheets;
import com.google.api.services.sheets.v4.SheetsScopes;
import com.google.api.services.sheets.v4.model.BatchClearValuesRequest;
import com.google.api.services.sheets.v4.model.BatchUpdateSpreadsheetRequest;
import com.google.api.services.sheets.v4.model.BatchUpdateValuesRequest;
import com.google.api.services.sheets.v4.model.CopyPasteRequest;
import com.google.api.services.sheets.v4.model.CopySheetToAnotherSpreadsheetRequest;
import com.google.api.services.sheets.v4.model.DeleteRangeRequest;
import com.google.api.services.sheets.v4.model.GridRange;
import com.google.api.services.sheets.v4.model.InsertRangeRequest;
import com.google.api.services.sheets.v4.model.NamedRange;
import com.google.api.services.sheets.v4.model.Request;
import com.google.api.services.sheets.v4.model.Sheet;
import com.google.api.services.sheets.v4.model.SheetProperties;
import com.google.api.services.sheets.v4.model.Spreadsheet;
import com.google.api.services.sheets.v4.model.UpdateSheetPropertiesRequest;
import com.google.api.services.sheets.v4.model.ValueRange;
import com.google.auth.http.HttpCredentialsAdapter;
import com.google.auth.oauth2.GoogleCredentials;

/**
 * Escribe un FinanceReport en una hoja de Google (el destino) a partir de
 * una plantilla que también está en Google.
 *
 * 1. Copia de la plantilla las pestañas que falten en el destino, con su
 * formato y fórmulas.
 * 2. Busca en cada pestaña la cabecera de cada tabla del informe; los datos
 * van justo debajo. Borra los datos anteriores (solo valores y solo en
 * las columnas de la tabla) y escribe los nuevos.
 * 3. Escribe los valores sueltos (namedValues) en la celda de la pestaña
 * copiada donde está el rango con nombre de la plantilla (copyTo no copia
 * los rangos con nombre).
 *
 * Ver GUIA_EXPORTAR_FINANZAS.md, paso 8, para cómo preparar la plantilla.
 */
@Component
@ConditionalOnProperty(prefix = "app.google-sheets", name = "enabled", havingValue = "true")
public class GoogleSheetsReportWriter implements ReportSink {

    static final String SUMMARY_SHEET = "Resumen";
    /** Primera celda de la fila de totales de cada tabla, como en la plantilla de Excel. */
    static final String TOTALS_LABEL = "Totales";

    private final Sheets sheetsClient;
    private final GoogleSheetsProperties props;

    public GoogleSheetsReportWriter(GoogleSheetsProperties props) {
        this.props = props;
        GoogleCredentials credentials;
        try (InputStream in = Files.newInputStream(Path.of(props.credentialsFile()))) {
            credentials = GoogleCredentials.fromStream(in).createScoped(List.of(SheetsScopes.SPREADSHEETS));
        } catch (Exception e) {
            throw new IllegalStateException("No Google credentials found", e);
        }
        try {
            this.sheetsClient = new Sheets.Builder(
                    new NetHttpTransport(),
                    GsonFactory.getDefaultInstance(),
                    new HttpCredentialsAdapter(credentials))
                    .setApplicationName("pena-el-chole-backend")
                    .build();
        } catch (Exception e) {
            throw new IllegalStateException("Google Sheets couldn't be created", e);
        }
    }

    @Override
    public String write(FinanceReport report) {
        try {
            Spreadsheet template = sheetsClient.spreadsheets()
                    .get(props.templateSpreadsheetId())
                    .setFields("sheets.properties(sheetId,title),namedRanges(name,range)")
                    .execute();
            Map<String, Integer> sheetIds = copyMissingSheets(report, template);
            updateValues(report, template, sheetIds);
        } catch (IOException ioe) {
            throw new IllegalStateException("No se pudo escribir en la hoja de Google: " + googleMessage(ioe), ioe);
        }
        return "https://docs.google.com/spreadsheets/d/" + props.spreadsheetId() + "/edit";
    }

    /** Devuelve las pestañas del destino (título → sheetId), incluidas las copiadas. */
    private Map<String, Integer> copyMissingSheets(FinanceReport report, Spreadsheet template) throws IOException {
        Map<String, Integer> existing = tabs(sheetsClient.spreadsheets()
                .get(props.spreadsheetId())
                .setFields("sheets.properties(sheetId,title)")
                .execute());
        // Orden de la plantilla, para que las fórmulas que apuntan a otras
        // pestañas encuentren las anteriores ya copiadas
        Map<String, Integer> templateTabs = tabs(template);

        Set<String> wanted = new LinkedHashSet<>();
        wanted.add(SUMMARY_SHEET);
        report.sheets().forEach(s -> wanted.add(s.name()));
        for (String name : wanted) {
            if (!templateTabs.containsKey(name)) {
                throw new IllegalStateException("La plantilla de Google no tiene la hoja " + name);
            }
        }

        List<Request> renames = new ArrayList<>();
        for (Map.Entry<String, Integer> tab : templateTabs.entrySet()) {
            String name = tab.getKey();
            if (!wanted.contains(name) || existing.containsKey(name)) {
                continue;
            }
            SheetProperties copied = sheetsClient.spreadsheets().sheets()
                    .copyTo(props.templateSpreadsheetId(), tab.getValue(),
                            new CopySheetToAnotherSpreadsheetRequest()
                                    .setDestinationSpreadsheetId(props.spreadsheetId()))
                    .execute();
            existing.put(name, copied.getSheetId());
            renames.add(new Request().setUpdateSheetProperties(new UpdateSheetPropertiesRequest()
                    .setProperties(new SheetProperties().setSheetId(copied.getSheetId()).setTitle(name))
                    .setFields("title")));
        }

        if (!renames.isEmpty()) {
            sheetsClient.spreadsheets()
                    .batchUpdate(props.spreadsheetId(), new BatchUpdateSpreadsheetRequest().setRequests(renames))
                    .execute();
        }
        return existing;
    }

    private static Map<String, Integer> tabs(Spreadsheet spreadsheet) {
        Map<String, Integer> tabs = new LinkedHashMap<>();
        for (Sheet sheet : spreadsheet.getSheets()) {
            // La API omite los campos que valen 0, como el sheetId de la primera pestaña
            tabs.put(sheet.getProperties().getTitle(), orZero(sheet.getProperties().getSheetId()));
        }
        return tabs;
    }

    // --- 2 y 3. Valores ------------------------------------------------------

    private void updateValues(FinanceReport report, Spreadsheet template, Map<String, Integer> sheetIds)
            throws IOException {
        // Todo el contenido actual de las pestañas del informe, en una llamada
        List<String> ranges = report.sheets().stream().map(s -> quote(s.name())).toList();
        List<ValueRange> current = sheetsClient.spreadsheets().values()
                .batchGet(props.spreadsheetId())
                .setRanges(ranges)
                .execute()
                .getValueRanges();

        List<Request> resizes = new ArrayList<>();
        List<String> toClear = new ArrayList<>();
        List<ValueRange> toWrite = new ArrayList<>();
        for (int i = 0; i < report.sheets().size(); i++) {
            ReportSheet sheet = report.sheets().get(i);
            int sheetId = sheetIds.get(sheet.name());
            List<List<Object>> cells = current.get(i).getValues();

            List<TableLayout> layouts = new ArrayList<>();
            for (ReportTable table : sheet.tables()) {
                HeaderPosition header = findHeader(cells, table.headers());
                if (header == null) {
                    throw new IllegalStateException("La plantilla de Google no tiene la tabla " + table.name()
                            + " en la hoja " + sheet.name() + " (no se encuentra la cabecera " + table.headers() + ")");
                }
                TableLayout layout = layout(cells, header, table.headers().size());
                if (layout.hasTotals() && layout.dataRows() == 0) {
                    throw new IllegalStateException("La tabla " + table.name() + " de la plantilla de Google necesita"
                            + " una fila de datos entre la cabecera y la de " + TOTALS_LABEL);
                }
                layouts.add(layout);
            }

            // De abajo arriba: así ajustar una tabla no mueve las que quedan por ajustar
            for (int t : bottomUp(layouts)) {
                resizes.addAll(resize(sheetId, layouts.get(t), sheet.tables().get(t).sheetRows()));
            }

            for (int t = 0; t < layouts.size(); t++) {
                ReportTable table = sheet.tables().get(t);
                TableLayout layout = layouts.get(t);
                int dataRow = layout.headerRow() + 1 + shiftFromAbove(layouts, sheet.tables(), t);
                toClear.add(layout.hasTotals()
                        ? areaRange(sheet.name(), dataRow, layout.firstCol(), dataRow + table.sheetRows() - 1,
                                layout.lastCol())
                        : dataRange(sheet.name(), dataRow, layout.firstCol(), layout.lastCol()));
                if (!table.rows().isEmpty()) {
                    toWrite.add(new ValueRange()
                            .setRange(cellAddress(sheet.name(), dataRow, layout.firstCol()))
                            .setValues(toGoogleRows(table.rows())));
                }
            }
        }
        toWrite.addAll(namedValues(report, template));

        // Primero se hace sitio (filas de datos justas, totales debajo) y luego se escriben los valores
        if (!resizes.isEmpty()) {
            sheetsClient.spreadsheets()
                    .batchUpdate(props.spreadsheetId(), new BatchUpdateSpreadsheetRequest().setRequests(resizes))
                    .execute();
        }
        sheetsClient.spreadsheets().values()
                .batchClear(props.spreadsheetId(), new BatchClearValuesRequest().setRanges(toClear))
                .execute();
        if (!toWrite.isEmpty()) {
            sheetsClient.spreadsheets().values()
                    .batchUpdate(props.spreadsheetId(), new BatchUpdateValuesRequest()
                            .setValueInputOption("USER_ENTERED")
                            .setData(toWrite))
                    .execute();
        }
    }

    /**
     * Una celda por cada namedValue, en la misma posición que el rango con
     * nombre de la plantilla (la pestaña del destino es una copia).
     */
    private static List<ValueRange> namedValues(FinanceReport report, Spreadsheet template) {
        Map<Integer, String> titles = new LinkedHashMap<>();
        tabs(template).forEach((title, id) -> titles.put(id, title));
        Map<String, GridRange> named = new LinkedHashMap<>();
        if (template.getNamedRanges() != null) {
            for (NamedRange r : template.getNamedRanges()) {
                named.put(r.getName(), r.getRange());
            }
        }

        List<ValueRange> values = new ArrayList<>();
        report.namedValues().forEach((name, value) -> {
            GridRange range = named.get(name);
            if (range == null) {
                throw new IllegalStateException("La plantilla de Google no tiene el rango con nombre " + name);
            }
            String sheet = titles.get(orZero(range.getSheetId()));
            values.add(new ValueRange()
                    .setRange(cellAddress(sheet, orZero(range.getStartRowIndex()), orZero(range.getStartColumnIndex())))
                    .setValues(List.of(List.of(toGoogleValue(value)))));
        });
        return values;
    }

    // --- Funciones puras (probadas en GoogleSheetsReportWriterTest) ----------

    /**
     * Dónde está una tabla en la pestaña (filas y columnas empiezan en 0).
     *
     * @param dataRows  filas de datos que tiene ahora, entre la cabecera y los totales
     * @param hasTotals si debajo hay una fila de totales (la que empieza por "Totales").
     *                  Sin ella, los datos llegan hasta el final de la hoja.
     */
    record TableLayout(int headerRow, int firstCol, int lastCol, int dataRows, boolean hasTotals) {
    }

    /** Busca, en la primera columna de la tabla y bajo la cabecera, la fila que empieza por "Totales". */
    static TableLayout layout(List<List<Object>> cells, HeaderPosition header, int columns) {
        int lastCol = header.col() + columns - 1;
        for (int r = header.row() + 1; cells != null && r < cells.size(); r++) {
            List<Object> row = cells.get(r);
            if (header.col() < row.size()
                    && TOTALS_LABEL.equals(Objects.toString(row.get(header.col()), "").trim())) {
                return new TableLayout(header.row(), header.col(), lastCol, r - header.row() - 1, true);
            }
        }
        return new TableLayout(header.row(), header.col(), lastCol, 0, false);
    }

    /**
     * Peticiones para que una tabla con totales tenga `wanted` filas de datos,
     * desplazando solo las celdas de sus columnas (no la tabla de al lado).
     *
     * Las celdas se insertan o borran justo debajo de la cabecera. Como las
     * fórmulas de los totales van desde la cabecera hasta la última fila de
     * datos (=SUBTOTAL(109;C2:C3)), eso queda dentro de su rango y Google lo
     * amplía o reduce solo; las referencias a los totales (las del Resumen) se
     * desplazan con ellos. Las filas nuevas copian el formato de la primera
     * fila de datos.
     */
    static List<Request> resize(int sheetId, TableLayout t, int wanted) {
        if (!t.hasTotals() || wanted == t.dataRows()) {
            return List.of();
        }
        int firstData = t.headerRow() + 1;
        if (wanted > t.dataRows()) {
            int added = wanted - t.dataRows();
            GridRange inserted = grid(sheetId, firstData, firstData + added, t.firstCol(), t.lastCol());
            // La fila de datos que había arriba ha bajado `added` filas
            GridRange sample = grid(sheetId, firstData + added, firstData + added + 1, t.firstCol(), t.lastCol());
            return List.of(
                    new Request().setInsertRange(new InsertRangeRequest()
                            .setRange(inserted).setShiftDimension("ROWS")),
                    new Request().setCopyPaste(new CopyPasteRequest()
                            .setSource(sample).setDestination(inserted).setPasteType("PASTE_FORMAT")));
        }
        int removed = t.dataRows() - wanted;
        return List.of(new Request().setDeleteRange(new DeleteRangeRequest()
                .setRange(grid(sheetId, firstData, firstData + removed, t.firstCol(), t.lastCol()))
                .setShiftDimension("ROWS")));
    }

    /**
     * Cuántas filas baja (o sube) la tabla `index` porque se ajustan las
     * tablas con totales que tiene encima en las mismas columnas.
     */
    static int shiftFromAbove(List<TableLayout> layouts, List<ReportTable> tables, int index) {
        TableLayout me = layouts.get(index);
        int shift = 0;
        for (int i = 0; i < layouts.size(); i++) {
            TableLayout other = layouts.get(i);
            boolean above = other.headerRow() < me.headerRow();
            boolean sameColumns = other.firstCol() <= me.lastCol() && me.firstCol() <= other.lastCol();
            if (i != index && above && sameColumns && other.hasTotals()) {
                shift += tables.get(i).sheetRows() - other.dataRows();
            }
        }
        return shift;
    }

    /** Índices de las tablas, de la de más abajo a la de más arriba. */
    private static List<Integer> bottomUp(List<TableLayout> layouts) {
        List<Integer> order = new ArrayList<>();
        for (int i = 0; i < layouts.size(); i++) {
            order.add(i);
        }
        order.sort((a, b) -> Integer.compare(layouts.get(b).headerRow(), layouts.get(a).headerRow()));
        return order;
    }

    /** Rango de celdas para la API de hojas (fin exclusivo; columnas inclusivas). */
    private static GridRange grid(int sheetId, int startRow, int endRow, int firstCol, int lastCol) {
        return new GridRange().setSheetId(sheetId)
                .setStartRowIndex(startRow).setEndRowIndex(endRow)
                .setStartColumnIndex(firstCol).setEndColumnIndex(lastCol + 1);
    }

    /**
     * Busca la fila y columna donde aparecen seguidas, exactamente, las
     * cabeceras. null si no están. `cells` es lo que devuelve la API: filas
     * de longitud variable, o null si la pestaña está vacía.
     */
    static HeaderPosition findHeader(List<List<Object>> cells, List<String> headers) {
        if (cells == null || headers.isEmpty()) {
            return null;
        }
        for (int r = 0; r < cells.size(); r++) {
            List<Object> row = cells.get(r);
            for (int c = 0; c + headers.size() <= row.size(); c++) {
                if (matches(row, c, headers)) {
                    return new HeaderPosition(r, c);
                }
            }
        }
        return null;
    }

    private static boolean matches(List<Object> row, int start, List<String> headers) {
        for (int i = 0; i < headers.size(); i++) {
            if (!headers.get(i).equals(Objects.toString(row.get(start + i), "").trim())) {
                return false;
            }
        }
        return true;
    }

    /** Filas del informe en el formato que espera la API. */
    static List<List<Object>> toGoogleRows(List<List<Object>> rows) {
        return rows.stream()
                .map(row -> row.stream().map(GoogleSheetsReportWriter::toGoogleValue).toList())
                .toList();
    }

    /**
     * Valor para escribir con USER_ENTERED (Sheets lo interpreta como si lo
     * tecleara alguien):
     * - números como número (en texto, "10.50" podría leerse como 1050 en una
     * hoja en español);
     * - fechas en ISO, que Sheets convierte en fecha;
     * - texto con un apóstrofo delante, para que quede como texto tal cual: si
     * no, "00701" se convertiría en 701 y "=..." en una fórmula.
     */
    static Object toGoogleValue(Object value) {
        return switch (value) {
            case null -> "";
            case Number n -> n.doubleValue();
            case Boolean b -> b;
            case LocalDate d -> d.toString();
            default -> {
                String s = value.toString();
                yield s.isEmpty() ? "" : "'" + s;
            }
        };
    }

    /**
     * 'Hoja'!B3:P: desde la fila de datos hacia abajo, sin límite, en las columnas
     * de la tabla.
     */
    static String dataRange(String sheet, int row, int firstCol, int lastCol) {
        return quote(sheet) + "!" + CellReference.convertNumToColString(firstCol) + (row + 1) + ":"
                + CellReference.convertNumToColString(lastCol);
    }

    /** 'Hoja'!B3:P5 (filas y columnas empiezan en 0, las dos incluidas). */
    static String areaRange(String sheet, int firstRow, int firstCol, int lastRow, int lastCol) {
        return quote(sheet) + "!" + CellReference.convertNumToColString(firstCol) + (firstRow + 1) + ":"
                + CellReference.convertNumToColString(lastCol) + (lastRow + 1);
    }

    /** 'Hoja'!B3 (fila y columna empiezan en 0). */
    static String cellAddress(String sheet, int row, int col) {
        return quote(sheet) + "!" + CellReference.convertNumToColString(col) + (row + 1);
    }

    /**
     * El nombre de la pestaña entre comillas simples (las comillas de dentro se
     * duplican).
     */
    static String quote(String sheet) {
        return "'" + sheet.replace("'", "''") + "'";
    }

    /**
     * El motivo que da Google, sin el JSON entero. Un .xlsx subido a Drive
     * (aunque se abra con Hojas de cálculo) no es una hoja de Google: la API
     * lo rechaza con FAILED_PRECONDITION.
     */
    private static String googleMessage(IOException e) {
        if (e instanceof GoogleJsonResponseException g && g.getDetails() != null) {
            if ("FAILED_PRECONDITION".equals(g.getDetails().get("status"))) {
                return "la plantilla o el destino es un archivo de Excel subido a Drive, no una hoja de Google"
                        + " (en Drive: Archivo → Guardar como Hojas de cálculo de Google, y usa el ID de la copia)";
            }
            return g.getStatusCode() + " " + g.getDetails().getMessage();
        }
        return e.getMessage();
    }

    private static int orZero(Integer value) {
        return value == null ? 0 : value;
    }
}
