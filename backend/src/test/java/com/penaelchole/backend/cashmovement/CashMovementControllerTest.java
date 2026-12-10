package com.penaelchole.backend.cashmovement;

import static org.assertj.core.api.Assertions.assertThat;
import static org.hamcrest.Matchers.contains;
import static org.hamcrest.Matchers.notNullValue;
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
import com.penaelchole.backend.auth.TokenService;
import com.penaelchole.backend.auth.UserSession;

/**
 * /api/entities/MovimientoCaja. Dos formularios lo crean:
 * - LibroCajaContent.jsx: { fecha, concepto, categoria, cantidad } con el
 *   signo en cantidad (-20 = gasto).
 * - NuevoMovimientoDialog.jsx: { tipo, cantidad (positiva), concepto,
 *   categoria, usuario, fecha, notas, fuente: "manual" }.
 * Lee con list("-fecha"), list("-created_date", 5) y list(); borra de uno en uno.
 * Gestionar: admin/presidente/vicepresidente y tesorero.
 */
@SpringBootTest
@AutoConfigureMockMvc
@Import(TestcontainersConfiguration.class)
class CashMovementControllerTest {

    private static final String URL = "/api/entities/MovimientoCaja";

    @Autowired
    MockMvc mockMvc;

    @Autowired
    CashMovementRepository repository;

    @Autowired
    TokenService tokenService;

    CashMovement subvencion;
    CashMovement pintura;

    @BeforeEach
    void setUp() {
        repository.deleteAll();
        // Creados en orden contrario a su fecha, para que el orden no salga por casualidad
        subvencion = repository.saveAndFlush(new CashMovement(new BigDecimal("500.00"), null,
                "Subvención ayuntamiento", "subvencion", LocalDate.of(2026, 6, 1), null, null, null));
        pintura = repository.saveAndFlush(new CashMovement(new BigDecimal("-45.50"), null,
                "Pintura carroza", "compra", LocalDate.of(2026, 3, 10), null, "Bricomart", "Mario"));
    }

    @AfterEach
    void cleanUp() {
        repository.deleteAll();
    }

    private String token(String cargo) {
        return tokenService.createToken(new UserSession("socio-1", "Alguien", cargo, null, false, null));
    }

    private String managerToken() {
        return token("tesorero");
    }

    private String userToken() {
        return token(null);
    }

    private ResultActions perform(MockHttpServletRequestBuilder request, String token) throws Exception {
        return mockMvc.perform(request.header("Authorization", "Bearer " + token));
    }

    private ResultActions postJson(String url, String json, String token) throws Exception {
        return perform(post(url).contentType(MediaType.APPLICATION_JSON).content(json), token);
    }

    private ResultActions patchMovimiento(String id, String json, String token) throws Exception {
        return perform(patch(URL + "/{id}", id).contentType(MediaType.APPLICATION_JSON).content(json), token);
    }

    private CashMovement stored(CashMovement m) {
        return repository.findById(m.getId()).orElseThrow();
    }

    @Test
    void withoutTokenReturns401() throws Exception {
        mockMvc.perform(get(URL)).andExpect(status().isUnauthorized());
    }

    @Test
    void getReturnsSpanishKeys() throws Exception {
        perform(get(URL + "/{id}", pintura.getId()), userToken())
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.cantidad").value(-45.5))
                .andExpect(jsonPath("$.tipo").value("gasto"))
                .andExpect(jsonPath("$.concepto").value("Pintura carroza"))
                .andExpect(jsonPath("$.categoria").value("compra"))
                .andExpect(jsonPath("$.fecha").value("2026-03-10"))
                .andExpect(jsonPath("$.notas").value("Bricomart"))
                .andExpect(jsonPath("$.usuario").value("Mario"))
                .andExpect(jsonPath("$.created_date").value(notNullValue()))
                .andExpect(jsonPath("$.userName").doesNotExist());
    }

    @Test
    void getMissingReturns404() throws Exception {
        perform(get(URL + "/{id}", "no-existe"), userToken()).andExpect(status().isNotFound());
    }

    @Test
    void listSortedByFechaDesc() throws Exception {
        perform(get(URL).param("sort", "-fecha"), userToken())
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[*].id").value(contains(subvencion.getId(), pintura.getId())));
    }

    @Test
    void listSortedByCreatedDateDesc() throws Exception {
        perform(get(URL).param("sort", "-created_date").param("limit", "5"), userToken())
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[*].id").value(contains(pintura.getId(), subvencion.getId())));
    }

    @Test
    void createExpenseLikeLibroCajaWithNegativeQuantity() throws Exception {
        postJson(URL, """
                {"fecha": "2026-04-02", "concepto": "Cola y clavos", "categoria": "compra", "cantidad": -12.3}
                """, managerToken())
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.id").value(notNullValue()))
                .andExpect(jsonPath("$.cantidad").value(-12.3))
                .andExpect(jsonPath("$.tipo").value("gasto"));
        assertThat(repository.count()).isEqualTo(3);
    }

    @Test
    void createIncomeLikeLibroCaja() throws Exception {
        postJson(URL, """
                {"fecha": "2026-04-02", "concepto": "Rifa", "categoria": "evento", "cantidad": 80}
                """, managerToken())
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.cantidad").value(80))
                .andExpect(jsonPath("$.tipo").value("ingreso"));
    }

    @Test
    void createExpenseLikeContabilidadStoresNegativeQuantity() throws Exception {
        postJson(URL, """
                {"tipo": "gasto", "cantidad": 30, "concepto": "Compra de pintura", "categoria": "compra",
                 "usuario": "Mario", "fecha": "2026-04-02", "notas": "Bricomart", "fuente": "manual"}
                """, managerToken())
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.cantidad").value(-30))
                .andExpect(jsonPath("$.tipo").value("gasto"))
                .andExpect(jsonPath("$.fuente").value("manual"))
                .andExpect(jsonPath("$.usuario").value("Mario"));
    }

    @Test
    void typeWinsOverSignWhenBothCome() throws Exception {
        postJson(URL, """
                {"tipo": "ingreso", "cantidad": -15, "concepto": "Devolución fianza", "fecha": "2026-04-02"}
                """, managerToken())
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.cantidad").value(15))
                .andExpect(jsonPath("$.tipo").value("ingreso"));
    }

    @Test
    void missingCategoryDefaultsToOtros() throws Exception {
        postJson(URL, "{\"concepto\": \"Varios\", \"cantidad\": 5, \"fecha\": \"2026-04-02\"}", managerToken())
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.categoria").value("otros"));
    }

    @Test
    void createWithoutConceptReturns400() throws Exception {
        postJson(URL, "{\"concepto\": \"  \", \"cantidad\": 5, \"fecha\": \"2026-04-02\"}", managerToken())
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message").value("El concepto no puede estar vacío"));
        assertThat(repository.count()).isEqualTo(2);
    }

    @Test
    void createWithZeroQuantityReturns400() throws Exception {
        postJson(URL, "{\"concepto\": \"Nada\", \"cantidad\": 0, \"fecha\": \"2026-04-02\"}", managerToken())
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message").value("El importe no puede estar vacío ni ser 0"));
        assertThat(repository.count()).isEqualTo(2);
    }

    @Test
    void createWithoutQuantityReturns400() throws Exception {
        postJson(URL, "{\"concepto\": \"Nada\", \"fecha\": \"2026-04-02\"}", managerToken())
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message").value("El importe no puede estar vacío ni ser 0"));
    }

    @Test
    void createWithoutDateReturns400() throws Exception {
        postJson(URL, "{\"concepto\": \"Rifa\", \"cantidad\": 5, \"fecha\": \"\"}", managerToken())
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message").value("La fecha no puede estar vacía"));
    }

    @Test
    void createWithUnknownTypeReturns400() throws Exception {
        postJson(URL, "{\"tipo\": \"traspaso\", \"concepto\": \"Rifa\", \"cantidad\": 5, \"fecha\": \"2026-04-02\"}",
                managerToken())
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message").value("El tipo debe ser ingreso o gasto"));
    }

    @Test
    void regularUserCannotCreate() throws Exception {
        postJson(URL, "{\"concepto\": \"Rifa\", \"cantidad\": 5, \"fecha\": \"2026-04-02\"}", userToken())
                .andExpect(status().isForbidden());
        assertThat(repository.count()).isEqualTo(2);
    }

    @Test
    void secretarioCannotCreate() throws Exception {
        postJson(URL, "{\"concepto\": \"Rifa\", \"cantidad\": 5, \"fecha\": \"2026-04-02\"}", token("secretario"))
                .andExpect(status().isForbidden());
    }

    @Test
    void patchChangesConceptAndKeepsTheRest() throws Exception {
        patchMovimiento(pintura.getId(), "{\"concepto\": \"Pintura y brochas\"}", managerToken())
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.concepto").value("Pintura y brochas"));

        CashMovement saved = stored(pintura);
        assertThat(saved.getConcept()).isEqualTo("Pintura y brochas");
        assertThat(saved.getQuantity()).isEqualByComparingTo("-45.50");
        assertThat(saved.getType()).isEqualTo("gasto");
        assertThat(saved.getDate()).isEqualTo(LocalDate.of(2026, 3, 10));
    }

    @Test
    void patchTypeFlipsTheSign() throws Exception {
        patchMovimiento(pintura.getId(), "{\"tipo\": \"ingreso\"}", managerToken())
                .andExpect(status().isOk());

        CashMovement saved = stored(pintura);
        assertThat(saved.getType()).isEqualTo("ingreso");
        assertThat(saved.getQuantity()).isEqualByComparingTo("45.50");
    }

    @Test
    void patchNegativeQuantityTurnsItIntoExpense() throws Exception {
        patchMovimiento(subvencion.getId(), "{\"cantidad\": -100}", managerToken())
                .andExpect(status().isOk());

        CashMovement saved = stored(subvencion);
        assertThat(saved.getType()).isEqualTo("gasto");
        assertThat(saved.getQuantity()).isEqualByComparingTo("-100");
    }

    @Test
    void invalidPatchReturns400AndChangesNothing() throws Exception {
        patchMovimiento(pintura.getId(), "{\"concepto\": \"Otro\", \"fecha\": null}", managerToken())
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message").value("La fecha no puede estar vacía"));
        assertThat(stored(pintura).getConcept()).isEqualTo("Pintura carroza");
    }

    @Test
    void regularUserCannotUpdate() throws Exception {
        patchMovimiento(pintura.getId(), "{\"concepto\": \"Otro\"}", userToken())
                .andExpect(status().isForbidden());
        assertThat(stored(pintura).getConcept()).isEqualTo("Pintura carroza");
    }

    @Test
    void managerDeletesIt() throws Exception {
        perform(delete(URL + "/{id}", pintura.getId()), managerToken())
                .andExpect(status().isNoContent());
        assertThat(repository.existsById(pintura.getId())).isFalse();
    }

    @Test
    void regularUserCannotDelete() throws Exception {
        perform(delete(URL + "/{id}", pintura.getId()), userToken())
                .andExpect(status().isForbidden());
        assertThat(repository.existsById(pintura.getId())).isTrue();
    }

    @Test
    void managerWithoutAdminCannotDeleteMany() throws Exception {
        postJson(URL + "/delete-many", "{\"ids\": [\"%s\"]}".formatted(pintura.getId()), managerToken())
                .andExpect(status().isForbidden());
        assertThat(repository.existsById(pintura.getId())).isTrue();
    }
}
