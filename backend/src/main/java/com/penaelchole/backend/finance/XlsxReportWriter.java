package com.penaelchole.backend.finance;

import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.io.UncheckedIOException;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;

import org.apache.poi.ss.SpreadsheetVersion;
import org.apache.poi.ss.usermodel.CellStyle;
import org.apache.poi.ss.usermodel.CellType;
import org.apache.poi.ss.usermodel.Name;
import org.apache.poi.ss.util.AreaReference;
import org.apache.poi.ss.util.CellReference;
import org.apache.poi.xssf.usermodel.XSSFCell;
import org.apache.poi.xssf.usermodel.XSSFFormulaEvaluator;
import org.apache.poi.xssf.usermodel.XSSFRow;
import org.apache.poi.xssf.usermodel.XSSFSheet;
import org.apache.poi.xssf.usermodel.XSSFTable;
import org.apache.poi.xssf.usermodel.XSSFTableColumn;
import org.apache.poi.xssf.usermodel.XSSFWorkbook;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.core.io.ClassPathResource;
import org.springframework.stereotype.Component;

/**
 * Escribe un FinanceReport en un .xlsx a partir de la plantilla
 * resources/report/plantilla-contabilidad.xlsx.
 *
 * La plantilla manda en el aspecto: hojas, estilos de tabla, anchos,
 * formatos de número y fórmulas (resumen y filas de totales). Se puede
 * editar con Excel sin tocar este código, siempre que se mantengan los
 * nombres de las tablas y de sus columnas.
 *
 * Cada tabla de la plantilla tiene: cabecera, una fila de datos de muestra
 * (de ella se copia el estilo de cada columna) y, si tiene, la fila de
 * totales. Al rellenarla, la fila de totales baja hasta debajo del último
 * dato y el rango de la tabla se amplía.
 */
@Component
public class XlsxReportWriter {

    static final String TEMPLATE = "report/plantilla-contabilidad.xlsx";
    public static final String CONTENT_TYPE = "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet";

    private static final Logger log = LoggerFactory.getLogger(XlsxReportWriter.class);

    public byte[] write(FinanceReport report) {
        try (InputStream in = new ClassPathResource(TEMPLATE).getInputStream();
                XSSFWorkbook workbook = new XSSFWorkbook(in);
                ByteArrayOutputStream out = new ByteArrayOutputStream()) {
            for (ReportSheet sheet : report.sheets()) {
                for (ReportTable table : sheet.tables()) {
                    fill(workbook, sheet.name(), table);
                }
            }
            report.namedValues().forEach((name, value) -> writeNamed(workbook, name, value));
            calculate(workbook);
            workbook.write(out);
            return out.toByteArray();
        } catch (IOException e) {
            throw new UncheckedIOException("No se pudo generar el Excel", e);
        }
    }

    private void fill(XSSFWorkbook workbook, String sheetName, ReportTable data) {
        XSSFTable table = workbook.getTable(data.name());
        if (table == null || !table.getSheetName().equals(sheetName)) {
            throw new IllegalStateException("La plantilla no tiene la tabla " + data.name() + " en la hoja " + sheetName);
        }
        List<String> templateHeaders = table.getColumns().stream().map(XSSFTableColumn::getName).toList();
        if (!templateHeaders.equals(data.headers())) {
            throw new IllegalStateException("Las columnas de " + data.name() + " no coinciden con la plantilla: "
                    + templateHeaders + " ≠ " + data.headers());
        }

        XSSFSheet sheet = table.getXSSFSheet();
        int header = table.getStartRowIndex();
        int firstCol = table.getStartColIndex();
        int lastCol = table.getEndColIndex();
        int columns = lastCol - firstCol + 1;
        boolean hasTotals = table.getTotalsRowCount() > 0;

        // Lo que hay que conservar de la plantilla antes de borrar
        List<CellStyle> dataStyles = new ArrayList<>();
        List<TemplateCell> totals = new ArrayList<>();
        for (int c = firstCol; c <= lastCol; c++) {
            dataStyles.add(cell(sheet, header + 1, c).getCellStyle());
            if (hasTotals) {
                totals.add(TemplateCell.of(cell(sheet, table.getEndRowIndex(), c)));
            }
        }
        for (int r = header + 1; r <= table.getEndRowIndex(); r++) {
            XSSFRow row = sheet.getRow(r);
            for (int c = firstCol; row != null && c <= lastCol; c++) {
                if (row.getCell(c) != null) {
                    row.removeCell(row.getCell(c));
                }
            }
        }

        // Una tabla de Excel necesita al menos una fila de datos
        int dataRows = Math.max(1, data.rows().size());
        int last = header + dataRows + (hasTotals ? 1 : 0);
        table.setArea(new AreaReference(new CellReference(header, firstCol), new CellReference(last, lastCol),
                SpreadsheetVersion.EXCEL2007));

        for (int i = 0; i < dataRows; i++) {
            List<Object> values = i < data.rows().size() ? data.rows().get(i) : List.of();
            for (int c = 0; c < columns; c++) {
                XSSFCell cell = cell(sheet, header + 1 + i, firstCol + c);
                cell.setCellStyle(dataStyles.get(c));
                setValue(cell, c < values.size() ? values.get(c) : null);
            }
        }
        // Las fórmulas de totales se escriben con el rango ya ampliado
        for (int c = 0; hasTotals && c < columns; c++) {
            totals.get(c).copyTo(cell(sheet, last, firstCol + c));
        }
    }

    private static void setValue(XSSFCell cell, Object value) {
        switch (value) {
            case null -> cell.setBlank();
            case Number n -> cell.setCellValue(n.doubleValue());
            case LocalDate d -> cell.setCellValue(d);
            case Boolean b -> cell.setCellValue(b ? "Sí" : "No");
            default -> cell.setCellValue(value.toString());
        }
    }

    private static void writeNamed(XSSFWorkbook workbook, String name, Object value) {
        Name named = workbook.getName(name);
        if (named == null) {
            throw new IllegalStateException("La plantilla no tiene la celda con nombre " + name);
        }
        CellReference ref = new CellReference(named.getRefersToFormula());
        setValue(cell(workbook.getSheet(ref.getSheetName()), ref.getRow(), ref.getCol()), value);
    }

    // POI no recalcula solo: se calculan aquí los valores (para lectores que
    // no recalculan al abrir) y además se pide a Excel que recalcule.
    private static void calculate(XSSFWorkbook workbook) {
        try {
            XSSFFormulaEvaluator.evaluateAllFormulaCells(workbook);
        } catch (RuntimeException e) {
            log.warn("No se pudieron precalcular las fórmulas del informe: {}", e.getMessage());
        }
        workbook.setForceFormulaRecalculation(true);
    }

    private static XSSFCell cell(XSSFSheet sheet, int row, int col) {
        XSSFRow r = sheet.getRow(row) != null ? sheet.getRow(row) : sheet.createRow(row);
        return r.getCell(col) != null ? r.getCell(col) : r.createCell(col);
    }

    /** Celda de la fila de totales de la plantilla: estilo y fórmula o texto. */
    private record TemplateCell(CellStyle style, String formula, String text) {

        static TemplateCell of(XSSFCell cell) {
            String formula = cell.getCellType() == CellType.FORMULA ? cell.getCellFormula() : null;
            String text = cell.getCellType() == CellType.STRING ? cell.getStringCellValue() : null;
            return new TemplateCell(cell.getCellStyle(), formula, text);
        }

        void copyTo(XSSFCell cell) {
            cell.setCellStyle(style);
            if (formula != null) {
                cell.setCellFormula(formula);
            } else if (text != null) {
                cell.setCellValue(text);
            }
        }
    }
}
