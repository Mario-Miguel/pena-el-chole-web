package com.penaelchole.backend.finance;

import java.time.LocalDate;

import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.ContentDisposition;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

/**
 * GET /api/informes/contabilidad?desde=2026-01-01&hasta=2026-12-31
 * Descarga el informe de contabilidad en Excel. Sin fechas, el año en curso.
 */
@RestController
@RequestMapping("/api/informes")
public class FinanceExportController {

    private final FinanceReportService reportService;
    private final XlsxReportWriter xlsxWriter;

    public FinanceExportController(FinanceReportService reportService, XlsxReportWriter xlsxWriter) {
        this.reportService = reportService;
        this.xlsxWriter = xlsxWriter;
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
}
