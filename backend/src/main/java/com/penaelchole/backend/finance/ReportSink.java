package com.penaelchole.backend.finance;

/**
 * Destino de la sincronización del informe (la hoja de Google). Es una
 * interfaz para que FinanceSheetSync se pueda probar sin llamar a Google.
 */
public interface ReportSink {

    /** Escribe el informe y devuelve la URL donde se puede ver. */
    String write(FinanceReport report);
}
