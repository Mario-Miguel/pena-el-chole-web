package com.penaelchole.backend.finance;

/**
 * Una hoja del informe de contabilidad.
 *
 * Para añadir una hoja: crea una clase que implemente esta interfaz, márcala
 * con @Component y con @Order (la posición de la hoja en el libro), y añade a
 * la plantilla (resources/report/plantilla-contabilidad.xlsx) una hoja con ese
 * nombre y sus tablas. FinanceReportService recibe todas las implementaciones
 * ya ordenadas y las recorre.
 */
public interface ReportSheetBuilder {

    ReportSheet build(ReportContext context);
}
