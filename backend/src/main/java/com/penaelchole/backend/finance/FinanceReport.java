package com.penaelchole.backend.finance;

import java.time.Instant;
import java.time.LocalDate;
import java.util.List;
import java.util.Map;

/**
 * Informe de contabilidad de un periodo, sin formato: qué tablas hay y qué
 * filas tienen. Cómo se pinta lo decide el writer (XlsxReportWriter rellena
 * la plantilla de Excel).
 *
 * @param namedValues valores sueltos que van a celdas con nombre de la
 *                    plantilla ("Periodo", "Generado"...).
 */
public record FinanceReport(LocalDate from, LocalDate to, Instant generatedAt, List<ReportSheet> sheets,
        Map<String, Object> namedValues) {
}
