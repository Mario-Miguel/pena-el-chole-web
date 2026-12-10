package com.penaelchole.backend.fee;

import static org.assertj.core.api.Assertions.assertThat;
import static org.hamcrest.Matchers.contains;
import static org.hamcrest.Matchers.hasSize;
import static org.hamcrest.Matchers.notNullValue;
import static org.hamcrest.Matchers.nullValue;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.math.BigDecimal;
import java.time.LocalDate;

import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.context.annotation.Import;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;

import com.penaelchole.backend.TestcontainersConfiguration;
import com.penaelchole.backend.appconfig.AppConfig;
import com.penaelchole.backend.appconfig.AppConfigRepository;
import com.penaelchole.backend.auth.TokenService;
import com.penaelchole.backend.auth.UserSession;
import com.penaelchole.backend.member.Member;
import com.penaelchole.backend.member.MemberRepository;

/**
 * /api/entities/Cuota. Los cuerpos imitan lo que manda el frontend:
 * - CuotasContent.jsx / GestionSocios.jsx: create({ integrante_id, integrante_nombre, concepto, importe, pagada: false })
 * - Marcar pagada: update(id, { pagada: true, fecha_pago: "2026-03-01" }); desmarcar: fecha_pago: "".
 * - Tesoreria.jsx: filter({ pagada: true }). Contabilidad.jsx: list("-created_date", 500).
 * Leer: cualquier usuario. Escribir: ROLE_ADMIN o tesorero.
 */
@SpringBootTest
@AutoConfigureMockMvc
@Import(TestcontainersConfiguration.class)
class FeeControllerTest {

    private static final String URL = "/api/entities/Cuota";

    @Autowired
    MockMvc mockMvc;

    @Autowired
    FeeRepository repository;

    @Autowired
    MemberRepository memberRepository;

    @Autowired
    AppConfigRepository appConfigRepository;

    @Autowired
    TokenService tokenService;

    Member pepe;
    Member lucia;
    Fee pepeMayo;
    Fee luciaMayo;
    Fee pepeJunioPagada;

    @BeforeEach
    void setUp() {
        repository.deleteAll();
        pepe = memberRepository.saveAndFlush(new Member("Pepe Cuota", "socios", null));
        lucia = memberRepository.saveAndFlush(new Member("Lucía Cuota", "socios", null));
        pepeMayo = repository.saveAndFlush(
                new Fee(pepe.getId(), "Pepe Cuota", "Cuota Mayo 2026", new BigDecimal("10.00"), false, null, null));
        luciaMayo = repository.saveAndFlush(
                new Fee(lucia.getId(), "Lucía Cuota", "Cuota Mayo 2026", new BigDecimal("10.00"), false, null, null));
        pepeJunioPagada = repository.saveAndFlush(new Fee(pepe.getId(), "Pepe Cuota", "Cuota Junio 2026",
                new BigDecimal("12.50"), true, LocalDate.of(2026, 6, 3), null));
    }

    // Otros tests borran todos los integrantes: si quedan cuotas, la clave
    // foránea no les dejaría.
    @AfterEach
    void cleanUp() {
        repository.deleteAll();
        appConfigRepository.findByKey(FeeService.MONTHLY_FEE_KEY).ifPresent(appConfigRepository::delete);
        memberRepository.delete(pepe);
        memberRepository.delete(lucia);
    }

    private String token(String cargo) {
        return tokenService.createToken(new UserSession("socio-1", "Alguien", cargo, null, false, null));
    }

    /** Token de un integrante concreto (el "sub" es su id). */
    private String memberToken(Member m) {
        return tokenService.createToken(new UserSession(m.getId(), m.getName(), null, null, false, null));
    }

    private void configureMonthlyFee(String value) {
        appConfigRepository.saveAndFlush(new AppConfig(FeeService.MONTHLY_FEE_KEY, value));
    }

    private String markMonthJson(Member m, String month) {
        // Lo que manda MisMesesCuota.jsx
        return """
                {"integrante_id": "%s", "integrante_nombre": "%s", "concepto": "Cuota", "importe": 10,
                 "pagada": true, "mes": "%s"}
                """.formatted(m.getId(), m.getName(), month);
    }

    private String userToken() {
        return token("vocal");
    }

    private String treasurerToken() {
        return token("tesorero");
    }

    private String presidentToken() {
        return token("presidente");
    }

    private ResultActions perform(MockHttpServletRequestBuilder request, String token) throws Exception {
        return mockMvc.perform(request.header("Authorization", "Bearer " + token));
    }

    private ResultActions postJson(String url, String json, String token) throws Exception {
        return perform(post(url).contentType(MediaType.APPLICATION_JSON).content(json), token);
    }

    private ResultActions patchCuota(String id, String json, String token) throws Exception {
        return perform(patch(URL + "/{id}", id).contentType(MediaType.APPLICATION_JSON).content(json), token);
    }

    private Fee stored(Fee f) {
        return repository.findById(f.getId()).orElseThrow();
    }

    @Test
    void withoutTokenReturns401() throws Exception {
        mockMvc.perform(get(URL)).andExpect(status().isUnauthorized());
    }

    @Test
    void getReturnsSpanishKeys() throws Exception {
        perform(get(URL + "/{id}", pepeJunioPagada.getId()), userToken())
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.integrante_id").value(pepe.getId()))
                .andExpect(jsonPath("$.integrante_nombre").value("Pepe Cuota"))
                .andExpect(jsonPath("$.concepto").value("Cuota Junio 2026"))
                .andExpect(jsonPath("$.importe").value(12.5))
                .andExpect(jsonPath("$.pagada").value(true))
                .andExpect(jsonPath("$.fecha_pago").value("2026-06-03"))
                .andExpect(jsonPath("$.created_date").value(notNullValue()))
                .andExpect(jsonPath("$.amount").doesNotExist());
    }

    @Test
    void getMissingReturns404() throws Exception {
        perform(get(URL + "/{id}", "no-existe"), userToken()).andExpect(status().isNotFound());
    }

    @Test
    void filterByPagadaLikeTesoreria() throws Exception {
        perform(get(URL).param("pagada", "true"), userToken())
                .andExpect(status().isOk())
                .andExpect(jsonPath("$", hasSize(1)))
                .andExpect(jsonPath("$[0].id").value(pepeJunioPagada.getId()));
    }

    @Test
    void listSortedByCreatedDateDesc() throws Exception {
        perform(get(URL).param("sort", "-created_date").param("limit", "500"), userToken())
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[*].id").value(contains(
                        pepeJunioPagada.getId(), luciaMayo.getId(), pepeMayo.getId())));
    }

    @Test
    void treasurerCreatesLikeCuotasContent() throws Exception {
        postJson(URL, """
                {"integrante_id": "%s", "integrante_nombre": "Lucía Cuota", "concepto": "Cuota Julio 2026",
                 "importe": 10, "pagada": false}
                """.formatted(lucia.getId()), treasurerToken())
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.id").value(notNullValue()))
                .andExpect(jsonPath("$.concepto").value("Cuota Julio 2026"))
                .andExpect(jsonPath("$.importe").value(10))
                .andExpect(jsonPath("$.pagada").value(false))
                .andExpect(jsonPath("$.fecha_pago").value(nullValue()));
        assertThat(repository.count()).isEqualTo(4);
    }

    @Test
    void createAcceptsFechaPagoWithTime() throws Exception {
        postJson(URL, """
                {"integrante_id": "%s", "integrante_nombre": "Pepe Cuota", "concepto": "Lotería",
                 "importe": 0.30, "pagada": true, "fecha_pago": "2026-03-01T10:15:00.000Z"}
                """.formatted(pepe.getId()), presidentToken())
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.fecha_pago").value("2026-03-01"))
                .andExpect(jsonPath("$.importe").value(0.30));
    }

    @Test
    void createWithoutConceptoReturns400() throws Exception {
        postJson(URL, """
                {"integrante_id": "%s", "integrante_nombre": "Pepe Cuota", "concepto": " ", "importe": 10}
                """.formatted(pepe.getId()), presidentToken())
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message").value("El concepto no puede estar vacío"));
        assertThat(repository.count()).isEqualTo(3);
    }

    @Test
    void createWithNegativeImporteReturns400() throws Exception {
        postJson(URL, """
                {"integrante_id": "%s", "integrante_nombre": "Pepe Cuota", "concepto": "X", "importe": -1}
                """.formatted(pepe.getId()), presidentToken())
                .andExpect(status().isBadRequest());
    }

    @Test
    void createWithUnknownIntegranteReturns409() throws Exception {
        postJson(URL, """
                {"integrante_id": "no-existe", "integrante_nombre": "Nadie", "concepto": "X", "importe": 10}
                """, presidentToken())
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.message").value("Ese integrante no existe o tiene cuotas"));
    }

    @Test
    void regularUserCannotCreate() throws Exception {
        postJson(URL, """
                {"integrante_id": "%s", "integrante_nombre": "Pepe Cuota", "concepto": "X", "importe": 10}
                """.formatted(pepe.getId()), userToken())
                .andExpect(status().isForbidden());
        assertThat(repository.count()).isEqualTo(3);
    }

    @Test
    void markAsPaidLikeGestionSocios() throws Exception {
        patchCuota(pepeMayo.getId(), "{\"pagada\": true, \"fecha_pago\": \"2026-05-10\"}", treasurerToken())
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.pagada").value(true))
                .andExpect(jsonPath("$.fecha_pago").value("2026-05-10"));

        Fee saved = stored(pepeMayo);
        assertThat(saved.isPaid()).isTrue();
        assertThat(saved.getPaymentDate()).isEqualTo(LocalDate.of(2026, 5, 10));
        // lo que no venía en el JSON no cambia
        assertThat(saved.getConcept()).isEqualTo("Cuota Mayo 2026");
        assertThat(saved.getAmount()).isEqualByComparingTo("10.00");
    }

    @Test
    void unmarkWithEmptyFechaPagoClearsIt() throws Exception {
        patchCuota(pepeJunioPagada.getId(), "{\"pagada\": false, \"fecha_pago\": \"\"}", treasurerToken())
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.fecha_pago").value(nullValue()));
        assertThat(stored(pepeJunioPagada).getPaymentDate()).isNull();
    }

    @Test
    void patchNullConceptoReturns400() throws Exception {
        patchCuota(pepeMayo.getId(), "{\"concepto\": null}", presidentToken())
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message").value("El concepto no puede estar vacío"));
        assertThat(stored(pepeMayo).getConcept()).isEqualTo("Cuota Mayo 2026");
    }

    // --- PATCH genérico (PatchApplier) ---

    @Test
    void patchNegativeOrNullImporteReturns400AndChangesNothing() throws Exception {
        patchCuota(pepeMayo.getId(), "{\"pagada\": true, \"importe\": -1}", treasurerToken())
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message").value("El importe no puede estar vacío ni ser negativo"));
        patchCuota(pepeMayo.getId(), "{\"importe\": null}", treasurerToken())
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message").value("El importe no puede estar vacío ni ser negativo"));
        Fee saved = stored(pepeMayo);
        assertThat(saved.isPaid()).isFalse();
        assertThat(saved.getAmount()).isEqualByComparingTo("10.00");
    }

    @Test
    void patchNullPagadaReturns400() throws Exception {
        patchCuota(pepeJunioPagada.getId(), "{\"pagada\": null}", treasurerToken())
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message").value("El campo pagada no puede ser null"));
        assertThat(stored(pepeJunioPagada).isPaid()).isTrue();
    }

    @Test
    void patchMesValidatesFormatAndEmptyMeansNull() throws Exception {
        patchCuota(pepeMayo.getId(), "{\"mes\": \"2026-13\"}", treasurerToken())
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message").value("El mes debe tener el formato AAAA-MM"));
        patchCuota(pepeMayo.getId(), "{\"mes\": \"2026-05\"}", treasurerToken())
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.mes").value("2026-05"));
        patchCuota(pepeMayo.getId(), "{\"mes\": \"\"}", treasurerToken())
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.mes").value(nullValue()));
        assertThat(stored(pepeMayo).getMonth()).isNull();
    }

    @Test
    void patchFechaPagoWithTimeAndIgnoresSystemFields() throws Exception {
        patchCuota(pepeMayo.getId(), """
                {"id": "otro-id", "created_by_id": "hacker", "created_date": "2020-01-01T00:00:00Z",
                 "pagada": true, "fecha_pago": "2026-05-10T09:30:00.000Z"}
                """, treasurerToken())
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.id").value(pepeMayo.getId()))
                .andExpect(jsonPath("$.fecha_pago").value("2026-05-10"));
        Fee saved = stored(pepeMayo);
        assertThat(saved.getCreatedById()).isNotEqualTo("hacker");
        assertThat(repository.existsById("otro-id")).isFalse();
    }

    @Test
    void regularUserCannotPatch() throws Exception {
        patchCuota(pepeMayo.getId(), "{\"pagada\": true}", userToken())
                .andExpect(status().isForbidden());
        assertThat(stored(pepeMayo).isPaid()).isFalse();
    }

    @Test
    void treasurerCanDelete() throws Exception {
        perform(delete(URL + "/{id}", luciaMayo.getId()), treasurerToken())
                .andExpect(status().isNoContent());
        assertThat(repository.existsById(luciaMayo.getId())).isFalse();
    }

    @Test
    void regularUserCannotDelete() throws Exception {
        perform(delete(URL + "/{id}", luciaMayo.getId()), userToken())
                .andExpect(status().isForbidden());
        assertThat(repository.existsById(luciaMayo.getId())).isTrue();
    }

    @Test
    void memberWithFeesCannotBeDeleted() throws Exception {
        perform(delete("/api/entities/Integrante/{id}", lucia.getId()), presidentToken())
                .andExpect(status().isConflict());
        assertThat(memberRepository.existsById(lucia.getId())).isTrue();
    }

    // --- cada integrante marca sus meses pagados ---

    @Test
    void memberMarksOwnMonthWithConfiguredAmount() throws Exception {
        configureMonthlyFee("10");
        // aunque mande otro importe, se usa el de la configuración
        postJson(URL, markMonthJson(lucia, "2026-05").replace("\"importe\": 10", "\"importe\": 1"),
                memberToken(lucia))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.integrante_id").value(lucia.getId()))
                .andExpect(jsonPath("$.integrante_nombre").value("Lucía Cuota"))
                .andExpect(jsonPath("$.mes").value("2026-05"))
                .andExpect(jsonPath("$.concepto").value("Cuota Mayo 2026"))
                .andExpect(jsonPath("$.importe").value(10))
                .andExpect(jsonPath("$.pagada").value(true))
                .andExpect(jsonPath("$.fecha_pago").value(LocalDate.now().toString()))
                .andExpect(jsonPath("$.created_by_id").value(lucia.getId()));
    }

    @Test
    void monthlyAmountComesFromConfigWithComma() throws Exception {
        configureMonthlyFee("12,5");
        postJson(URL, markMonthJson(lucia, "2026-01"), memberToken(lucia))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.importe").value(12.5))
                .andExpect(jsonPath("$.concepto").value("Cuota Enero 2026"));
    }

    @Test
    void markingMonthWithoutConfigReturns400() throws Exception {
        postJson(URL, markMonthJson(lucia, "2026-05"), memberToken(lucia))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message").value("No está configurada la cuota mensual"));
    }

    @Test
    void memberCannotMarkMonthForSomeoneElse() throws Exception {
        configureMonthlyFee("10");
        postJson(URL, markMonthJson(pepe, "2026-05"), memberToken(lucia))
                .andExpect(status().isForbidden());
        assertThat(repository.count()).isEqualTo(3);
    }

    @Test
    void memberCannotCreateFeesThatAreNotMonths() throws Exception {
        configureMonthlyFee("10");
        postJson(URL, markMonthJson(lucia, ""), memberToken(lucia))
                .andExpect(status().isForbidden());
    }

    @Test
    void invalidMonthReturns400() throws Exception {
        configureMonthlyFee("10");
        postJson(URL, markMonthJson(lucia, "2026-13"), memberToken(lucia))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message").value("El mes debe tener el formato AAAA-MM"));
    }

    @Test
    void sameMonthTwiceReturns409() throws Exception {
        configureMonthlyFee("10");
        postJson(URL, markMonthJson(lucia, "2026-05"), memberToken(lucia)).andExpect(status().isCreated());
        postJson(URL, markMonthJson(lucia, "2026-05"), memberToken(lucia))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.message").value("Ese mes ya está apuntado"));
    }

    @Test
    void filterByMesAndIntegrante() throws Exception {
        configureMonthlyFee("10");
        postJson(URL, markMonthJson(lucia, "2026-05"), memberToken(lucia)).andExpect(status().isCreated());
        perform(get(URL).param("integrante_id", lucia.getId()).param("mes", "2026-05"), userToken())
                .andExpect(status().isOk())
                .andExpect(jsonPath("$", hasSize(1)));
    }

    @Test
    void memberCanUnmarkOwnMonth() throws Exception {
        configureMonthlyFee("10");
        String body = postJson(URL, markMonthJson(lucia, "2026-05"), memberToken(lucia))
                .andReturn().getResponse().getContentAsString();
        String id = com.jayway.jsonpath.JsonPath.read(body, "$.id");

        perform(delete(URL + "/{id}", id), memberToken(lucia)).andExpect(status().isNoContent());
        assertThat(repository.existsById(id)).isFalse();
    }

    @Test
    void memberCannotUnmarkMonthMarkedByTreasurer() throws Exception {
        String body = postJson(URL, """
                {"integrante_id": "%s", "integrante_nombre": "Lucía Cuota", "concepto": "Cuota Mayo 2026",
                 "importe": 10, "pagada": true, "mes": "2026-05"}
                """.formatted(lucia.getId()), treasurerToken())
                .andExpect(status().isCreated())
                .andReturn().getResponse().getContentAsString();
        String id = com.jayway.jsonpath.JsonPath.read(body, "$.id");

        perform(delete(URL + "/{id}", id), memberToken(lucia)).andExpect(status().isForbidden());
        assertThat(repository.existsById(id)).isTrue();
    }

    @Test
    void memberCannotDeleteOtherFees() throws Exception {
        perform(delete(URL + "/{id}", luciaMayo.getId()), memberToken(lucia))
                .andExpect(status().isForbidden());
        assertThat(repository.existsById(luciaMayo.getId())).isTrue();
    }

    @Test
    void memberCannotPatchOwnMonth() throws Exception {
        configureMonthlyFee("10");
        String body = postJson(URL, markMonthJson(lucia, "2026-05"), memberToken(lucia))
                .andReturn().getResponse().getContentAsString();
        String id = com.jayway.jsonpath.JsonPath.read(body, "$.id");

        patchCuota(id, "{\"importe\": 1}", memberToken(lucia)).andExpect(status().isForbidden());
    }
}
