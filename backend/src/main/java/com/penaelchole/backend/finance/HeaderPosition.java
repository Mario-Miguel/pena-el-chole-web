package com.penaelchole.backend.finance;

/**
 * Dónde está la cabecera de una tabla en una pestaña de Google Sheets.
 *
 * @param row fila de la cabecera, empezando en 0
 * @param col columna de la primera cabecera, empezando en 0
 */
record HeaderPosition(int row, int col) {
}
