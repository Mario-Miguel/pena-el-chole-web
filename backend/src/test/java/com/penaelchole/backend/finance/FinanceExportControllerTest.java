package com.penaelchole.backend.finance;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.io.ByteArrayInputStream;
import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;

import org.apache.poi.ss.usermodel.Cell;
import org.apache.poi.ss.usermodel.Sheet;
import org.apache.poi.ss.util.CellReference;
import org.apache.poi.xssf.usermodel.XSSFTable;
import org.apache.poi.xssf.usermodel.XSSFWorkbook;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.context.annotation.Import;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;

import com.penaelchole.backend.TestcontainersConfiguration;
import com.penaelchole.backend.auth.TokenService;
import com.penaelchole.backend.auth.UserSession;
import com.penaelchole.backend.beerconsumption.BeerConsumption;
import com.penaelchole.backend.beerconsumption.BeerConsumptionRepository;
import com.penaelchole.backend.beerpayment.BeerPayment;
import com.penaelchole.backend.beerpayment.BeerPaymentRepository;
import com.penaelchole.backend.cashmovement.CashMovement;
import com.penaelchole.backend.cashmovement.CashMovementRepository;
import com.penaelchole.backend.fee.Fee;
import com.penaelchole.backend.fee.FeeRepository;
import com.penaelchole.backend.invoice.Invoice;
import com.penaelchole.backend.invoice.InvoiceRepository;
import com.penaelchole.backend.lottery.Lottery;
import com.penaelchole.backend.lottery.LotteryRepository;
import com.penaelchole.backend.lotterybook.LotteryBook;
import com.penaelchole.backend.lotterybook.LotteryBookRepository;
import com.penaelchole.backend.member.Member;
import com.penaelchole.backend.member.MemberRepository;
import com.penaelchole.backend.supplier.Supplier;
import com.penaelchole.backend.supplier.SupplierRepository;
import com.penaelchole.backend.supplierdebt.SupplierDebt;
import com.penaelchole.backend.supplierdebt.SupplierDebtRepository;

/**
 * GET /api/informes/contabilidad: el Excel sale de la plantilla con las
 * tablas rellenas y las fórmulas (totales y Resumen) ya calculadas.
 */
@SpringBootTest
@AutoConfigureMockMvc
@Import(TestcontainersConfiguration.class)
class FinanceExportControllerTest {

    private static final String URL = "/api/informes/contabilidad";

    @Autowired MockMvc mockMvc;
    @Autowired TokenService tokenService;
    @Autowired MemberRepository memberRepository;
    @Autowired FeeRepository feeRepository;
    @Autowired CashMovementRepository cashMovementRepository;
    @Autowired InvoiceRepository invoiceRepository;
    @Autowired SupplierRepository supplierRepository;
    @Autowired SupplierDebtRepository supplierDebtRepository;
    @Autowired LotteryRepository lotteryRepository;
    @Autowired LotteryBookRepository lotteryBookRepository;
    @Autowired BeerConsumptionRepository beerConsumptionRepository;
    @Autowired BeerPaymentRepository beerPaymentRepository;

    @BeforeEach
    @AfterEach
    void cleanUp() {
        lotteryBookRepository.deleteAll();
        lotteryRepository.deleteAll();
        supplierDebtRepository.deleteAll();
        supplierRepository.deleteAll();
        invoiceRepository.deleteAll();
        cashMovementRepository.deleteAll();
        feeRepository.deleteAll();
        beerConsumptionRepository.deleteAll();
        beerPaymentRepository.deleteAll();
        memberRepository.deleteAll();
    }

    private String token(String cargo, boolean admin) {
        return tokenService.createToken(new UserSession("socio-1", "Alguien", cargo, null, admin, null));
    }

    private ResultActions getReport(String query, String token) throws Exception {
        return mockMvc.perform(get(URL + query).header("Authorization", "Bearer " + token));
    }

    private XSSFWorkbook download(String query) throws Exception {
        byte[] body = getReport(query, token("tesorero", false))
                .andExpect(status().isOk())
                .andExpect(header().string("Content-Type", XlsxReportWriter.CONTENT_TYPE))
                .andReturn().getResponse().getContentAsByteArray();
        return new XSSFWorkbook(new ByteArrayInputStream(body));
    }

    private static Cell cell(XSSFWorkbook wb, String sheet, String ref) {
        CellReference r = new CellReference(ref);
        return wb.getSheet(sheet).getRow(r.getRow()).getCell(r.getCol());
    }

    // Valor calculado (las fórmulas llevan el resultado guardado)
    private static double number(XSSFWorkbook wb, String sheet, String ref) {
        return cell(wb, sheet, ref).getNumericCellValue();
    }

    @Test
    void withoutTokenReturns401() throws Exception {
        mockMvc.perform(get(URL)).andExpect(status().isUnauthorized());
    }

    @Test
    void memberWithoutCargoReturns403() throws Exception {
        getReport("", token(null, false)).andExpect(status().isForbidden());
    }

    @Test
    void googleSheetsSyncWhenDisabledReturns503() throws Exception {
        mockMvc.perform(post(URL + "/google-sheets").header("Authorization", "Bearer " + token("tesorero", false)))
                .andExpect(status().isServiceUnavailable())
                .andExpect(jsonPath("$.message").value("La sincronización con Google Sheets no está activada"));
    }

    @Test
    void googleSheetsSyncForMemberWithoutCargoReturns403() throws Exception {
        mockMvc.perform(post(URL + "/google-sheets").header("Authorization", "Bearer " + token(null, false)))
                .andExpect(status().isForbidden());
    }

    @Test
    void startAfterEndReturns400() throws Exception {
        getReport("?desde=2026-12-31&hasta=2026-01-01", token("tesorero", false))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message").value(
                        "El periodo no es válido: la fecha de inicio va después de la de fin"));
    }

    @Test
    void fillsEveryTableAndTheSummary() throws Exception {
        Member ana = memberRepository.saveAndFlush(new Member("Ana", "socios", null));
        Member luis = memberRepository.saveAndFlush(new Member("Luis", "cargos", "tesorero"));
        feeRepository.saveAndFlush(new Fee(ana.getId(), "Ana", "Cuota marzo", new BigDecimal("10"), true,
                LocalDate.of(2026, 3, 2), "2026-03"));
        feeRepository.saveAndFlush(new Fee(luis.getId(), "Luis", "Cuota marzo", new BigDecimal("10"), false,
                null, "2026-03"));
        feeRepository.saveAndFlush(new Fee(ana.getId(), "Ana", "Cuota diciembre", new BigDecimal("10"), true,
                LocalDate.of(2025, 12, 2), "2025-12")); // fuera del periodo
        cashMovementRepository.saveAndFlush(new CashMovement(new BigDecimal("100"), "ingreso", "Donación bar",
                "donacion", LocalDate.of(2026, 2, 1), null, null, "Luis"));
        invoiceRepository.saveAndFlush(new Invoice("ticket", "Pintura", "Bricomart", LocalDate.of(2026, 4, 1),
                new BigDecimal("30"), luis.getId(), "Luis", null, List.of(), List.of(), null, false, null));
        invoiceRepository.saveAndFlush(new Invoice("ticket", "Viejo", "Bricomart", LocalDate.of(2025, 4, 1),
                new BigDecimal("999"), null, null, null, List.of(), List.of(), null, true, null));
        Supplier imprenta = supplierRepository.saveAndFlush(new Supplier("Imprenta", null));
        supplierDebtRepository.saveAndFlush(new SupplierDebt(imprenta.getId(), "Carteles", new BigDecimal("50"),
                true, null, null, LocalDate.of(2026, 5, 1)));
        supplierDebtRepository.saveAndFlush(new SupplierDebt(imprenta.getId(), "Pegatinas", new BigDecimal("20"),
                false, null, null, null));
        Lottery navidad = lotteryRepository.saveAndFlush(new Lottery("Navidad", null, null,
                LocalDate.of(2026, 12, 20), "12345", new BigDecimal("4"), new BigDecimal("5"), 100, null));
        lotteryBookRepository.saveAndFlush(new LotteryBook(navidad.getId(), ana.getId(), "Ana", "1", "50", 50, 50,
                0, true, false));
        beerConsumptionRepository.saveAndFlush(new BeerConsumption(3, ana.getId(), "Rubia"));
        beerPaymentRepository.saveAndFlush(new BeerPayment(ana.getId(), new BigDecimal("2"),
                Instant.parse("2026-06-01T10:00:00Z"), null));

        try (XSSFWorkbook wb = download("?desde=2026-01-01&hasta=2026-12-31")) {
            List<String> sheets = new ArrayList<>();
            wb.forEach((Sheet s) -> sheets.add(s.getSheetName()));
            assertThat(sheets).containsExactly("Resumen", "Movimientos", "Gastos", "Cuotas", "Cerveza", "Lotería");

            // Movimientos por fecha: donación, ticket, pago a proveedor y pago de cerveza + totales
            XSSFTable movements = wb.getTable("Movimientos");
            assertThat(movements.getArea().formatAsString()).isEqualTo("B2:I7");
            assertThat(cell(wb, "Movimientos", "C3").getStringCellValue()).isEqualTo("Donación bar");
            assertThat(cell(wb, "Movimientos", "E3").getStringCellValue()).isEqualTo("Donaciones");
            assertThat(cell(wb, "Movimientos", "C4").getStringCellValue()).isEqualTo("Ticket: Pintura");
            assertThat(cell(wb, "Movimientos", "G4").getStringCellValue()).isEqualTo("Pendiente");
            assertThat(number(wb, "Movimientos", "F7")).isEqualTo(100 + 2 - 30 - 50);

            // Gastos: solo el ticket del periodo
            assertThat(wb.getTable("Gastos").getArea().formatAsString()).isEqualTo("B2:J4");
            assertThat(number(wb, "Gastos", "F4")).isEqualTo(30);

            // Cuotas: Ana pagó marzo; Luis sale con 0
            assertThat(cell(wb, "Cuotas", "B3").getStringCellValue()).isEqualTo("Ana");
            assertThat(number(wb, "Cuotas", "C3")).isEqualTo(10);
            assertThat(cell(wb, "Cuotas", "G3").getBooleanCellValue()).isTrue(); // Marzo pagado
            assertThat(cell(wb, "Cuotas", "B4").getStringCellValue()).isEqualTo("Luis");
            assertThat(number(wb, "Cuotas", "C5")).isEqualTo(10); // fila de totales

            // Cerveza: 3 cervezas a 1 € (precio por defecto) y 2 € pagados
            assertThat(number(wb, "Cerveza", "F3")).isEqualTo(1);

            // Lotería: 50 vendidas → 200 para la carroza, 50 de beneficio
            assertThat(number(wb, "Lotería", "H3")).isEqualTo(200);
            assertThat(number(wb, "Lotería", "I4")).isEqualTo(50);
            assertThat(number(wb, "Lotería", "O3")).isEqualTo(100); // papeletas pedidas

            // Resumen: saldo 22 + lotería 50 + cuotas 10
            assertThat(number(wb, "Resumen", "C3")).isEqualTo(22);
            assertThat(number(wb, "Resumen", "C4")).isEqualTo(50);
            assertThat(number(wb, "Resumen", "C5")).isEqualTo(10);
            assertThat(number(wb, "Resumen", "C6")).isEqualTo(82);
            assertThat(number(wb, "Resumen", "C9")).isEqualTo(30);  // a deber: ticket sin pagar
            assertThat(number(wb, "Resumen", "C10")).isEqualTo(20); // deuda pendiente
            assertThat(cell(wb, "Resumen", "B1").getStringCellValue())
                    .isEqualTo("Contabilidad del 01/01/2026 al 31/12/2026");
        }
    }

    @Test
    void lotteryGoesToTheYearItIsCreatedWithUnsoldBooks() throws Exception {
        // "El Niño" del año que viene: se crea y se vende este año
        int year = LocalDate.now(ReportValues.ZONE).getYear();
        Lottery nino = lotteryRepository.saveAndFlush(new Lottery("El Niño " + (year + 1), null, null,
                LocalDate.of(year + 1, 1, 6), null, new BigDecimal("4"), new BigDecimal("5"), 100, null));
        lotteryBookRepository.saveAndFlush(new LotteryBook(nino.getId(), null, "Ana", "1", "50", 50, 0, 0,
                false, false));
        lotteryBookRepository.saveAndFlush(new LotteryBook(nino.getId(), null, "Luis", "51", "100", 50, 0, 0,
                false, false));

        try (XSSFWorkbook wb = download("?desde=" + year + "-01-01&hasta=" + year + "-12-31")) {
            assertThat(wb.getTable("Lotería").getArea().formatAsString()).isEqualTo("B2:K5");
            assertThat(cell(wb, "Lotería", "D3").getStringCellValue()).isEqualTo("Ana");
            assertThat(cell(wb, "Lotería", "D4").getStringCellValue()).isEqualTo("Luis");
            assertThat(number(wb, "Lotería", "G5")).isZero(); // nada vendido aún
            assertThat(cell(wb, "Lotería", "K3").getBooleanCellValue()).isFalse(); // sin entregar
        }
        // y no sale también en el informe del año del sorteo
        try (XSSFWorkbook wb = download("?desde=" + (year + 1) + "-01-01&hasta=" + (year + 1) + "-12-31")) {
            assertThat(wb.getTable("Lotería").getArea().formatAsString()).isEqualTo("B2:K4");
        }
    }

    @Test
    void emptyPeriodKeepsOneBlankRowPerTable() throws Exception {
        try (XSSFWorkbook wb = download("?desde=2030-01-01&hasta=2030-12-31")) {
            assertThat(wb.getTable("Movimientos").getArea().formatAsString()).isEqualTo("B2:I4");
            assertThat(wb.getTable("Total_Decimos").getArea().formatAsString()).isEqualTo("M2:P3");
            assertThat(number(wb, "Resumen", "C6")).isZero();
        }
    }
}
