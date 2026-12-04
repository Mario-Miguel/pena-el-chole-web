package com.penaelchole.backend.finance;

import java.util.List;

/** Una hoja del informe con sus tablas (en la plantilla puede haber varias por hoja). */
public record ReportSheet(String name, List<ReportTable> tables) {
}
