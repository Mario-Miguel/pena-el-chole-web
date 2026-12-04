package com.penaelchole.backend.finance;

import java.util.List;

/**
 * Una tabla de Excel ("tabla inteligente") del informe.
 *
 * @param name    nombre de la tabla en la plantilla (el que usan las fórmulas,
 *                p. ej. Movimientos[Importe (€)])
 * @param headers columnas, en el mismo orden y con el mismo texto que en la
 *                plantilla (el writer lo comprueba)
 * @param rows    filas de datos. Valores: String, Number, LocalDate,
 *                Boolean o null (celda vacía)
 */
public record ReportTable(String name, List<String> headers, List<List<Object>> rows) {

    /**
     * Filas de datos que ocupa en la hoja: las del informe, y al menos una,
     * porque las tablas de las plantillas (Excel y Google) necesitan una fila
     * de datos entre la cabecera y los totales. Lo usan los dos writers.
     */
    public int sheetRows() {
        return Math.max(1, rows.size());
    }
}
