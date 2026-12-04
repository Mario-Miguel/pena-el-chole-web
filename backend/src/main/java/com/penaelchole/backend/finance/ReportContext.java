package com.penaelchole.backend.finance;

import java.time.Instant;
import java.util.Map;

/**
 * Lo que comparten todas las hojas al construir un informe.
 *
 * @param period      periodo del informe
 * @param memberNames nombre de cada integrante por id (se carga una vez)
 * @param generatedAt momento en que se genera
 */
public record ReportContext(ReportPeriod period, Map<String, String> memberNames, Instant generatedAt) {
}
