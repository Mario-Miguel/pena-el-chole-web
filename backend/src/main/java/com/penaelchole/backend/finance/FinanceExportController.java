package com.penaelchole.backend.finance;

import java.time.LocalDate;
import java.util.Map;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.ObjectProvider;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.ContentDisposition;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

/**
 * GET /api/informes/contabilidad?desde=2026-01-01&hasta=2026-12-31
 * Descarga el informe de contabilidad en Excel. Sin fechas, el año en curso.
 *
 * POST /api/informes/contabilidad/google-sheets
 * Sincroniza ya la hoja de Google (año en curso) y devuelve su URL. 503 si
 * la sincronización está apagada.
 *
 * Lo ven los mismos que la página Contabilidad: admin (presidente y
 * vicepresidente) y cualquier otro cargo.
 */
@RestController
@RequestMapping("/api/informes")
@PreAuthorize("hasAnyRole('ADMIN', 'SECRETARIO', 'TESORERO', 'VOCAL')")
public class FinanceExportController {

    private static final Logger log = LoggerFactory.getLogger(FinanceExportController.class);

    private final FinanceReportService reportService;
    private final XlsxReportWriter xlsxWriter;
    // Solo existe con app.google-sheets.enabled=true
    private final ObjectProvider<FinanceSheetSync> sheetSync;

    public FinanceExportController(FinanceReportService reportService, XlsxReportWriter xlsxWriter,
            ObjectProvider<FinanceSheetSync> sheetSync) {
        this.reportService = reportService;
        this.xlsxWriter = xlsxWriter;
        this.sheetSync = sheetSync;
    }

    @GetMapping("/contabilidad")
    public ResponseEntity<byte[]> accounting(
            @RequestParam(name = "desde", required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate from,
            @RequestParam(name = "hasta", required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate to) {
        LocalDate today = LocalDate.now(ReportValues.ZONE);
        LocalDate start = from != null ? from : today.withDayOfYear(1);
        LocalDate end = to != null ? to : start.withDayOfYear(start.lengthOfYear());

        byte[] xlsx = xlsxWriter.write(reportService.build(start, end));
        String fileName = "contabilidad-" + start + "-a-" + end + ".xlsx";
        return ResponseEntity.ok()
                .contentType(MediaType.parseMediaType(XlsxReportWriter.CONTENT_TYPE))
                .header(HttpHeaders.CONTENT_DISPOSITION, ContentDisposition.attachment().filename(fileName).build().toString())
                .body(xlsx);
    }

    // El mensaje va en el cuerpo ({ message }), como en GlobalExceptionHandler:
    // con ResponseStatusException Spring no lo enviaría al cliente
    @PostMapping("/contabilidad/google-sheets")
    public ResponseEntity<Map<String, String>> syncGoogleSheets() {
        FinanceSheetSync sync = sheetSync.getIfAvailable();
        if (sync == null) {
            return ResponseEntity.status(HttpStatus.SERVICE_UNAVAILABLE)
                    .body(Map.of("message", "La sincronización con Google Sheets no está activada"));
        }
        try {
            return ResponseEntity.ok(Map.of("url", sync.syncNow()));
        } catch (IllegalStateException e) {
            // Plantilla o permisos mal configurados, o Google no responde
            log.warn("Falló la sincronización manual con Google Sheets: {}", e.getMessage(), e);
            return ResponseEntity.status(HttpStatus.BAD_GATEWAY).body(Map.of("message", e.getMessage()));
        }
    }
}
