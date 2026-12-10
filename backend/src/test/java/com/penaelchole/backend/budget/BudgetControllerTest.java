package com.penaelchole.backend.budget;

import static org.assertj.core.api.Assertions.assertThat;
import static org.hamcrest.Matchers.contains;
import static org.hamcrest.Matchers.hasSize;
import static org.hamcrest.Matchers.notNullValue;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.util.List;
import java.util.Map;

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
 * /api/entities/Presupuesto. PresupuestoContent.jsx (Finanzas) crea
 * { anio, partidas: [], ingresos: [] } y guarda con PATCH { partidas, ingresos };
 * PanelPresupuesto.jsx (Panel de cargos) crea { anio, partidas: [] } y guarda
 * con PATCH { partidas } usando otra forma de partida. Los dos leen con
 * list("-anio") y borran de uno en uno. Gestiona solo ROLE_ADMIN
 * (puedeConfigurar).
 */
@SpringBootTest
@AutoConfigureMockMvc
@Import(TestcontainersConfiguration.class)
class BudgetControllerTest {

    private static final String URL = "/api/entities/Presupuesto";

    @Autowired
    MockMvc mockMvc;

    @Autowired
    BudgetRepository repository;

    @Autowired
    TokenService tokenService;

    Budget ppto2025;
    Budget ppto2026;

    @BeforeEach
    void setUp() {
        repository.deleteAll();
        // Creados en orden contrario al año, para que el orden no salga por casualidad
        ppto2026 = repository.saveAndFlush(new Budget(2026,
                List.of(Map.of("concepto", "Pintura", "categoria", "Materiales",
                        "importe_estimado", 300, "importe_real", 280.5)),
                List.of(Map.of("concepto", "Subvención", "importe_estimado", 1000))));
        ppto2025 = repository.saveAndFlush(new Budget(2025, null, null));
    }

    @AfterEach
    void cleanUp() {
        repository.deleteAll();
    }

    private String token(String cargo, boolean admin) {
        return tokenService.createToken(new UserSession("socio-1", "Alguien", cargo, null, admin, null));
    }

    private String adminToken() {
        return token("presidente", false);
    }

    private String userToken() {
        return token("vocal", false);
    }

    private String treasurerToken() {
        return token("tesorero", false);
    }

    private ResultActions perform(MockHttpServletRequestBuilder request, String token) throws Exception {
        return mockMvc.perform(request.header("Authorization", "Bearer " + token));
    }

    private ResultActions postJson(String url, String json, String token) throws Exception {
        return perform(post(url).contentType(MediaType.APPLICATION_JSON).content(json), token);
    }

    private ResultActions patchPresupuesto(String id, String json, String token) throws Exception {
        return perform(patch(URL + "/{id}", id).contentType(MediaType.APPLICATION_JSON).content(json), token);
    }

    private Budget stored(Budget b) {
        return repository.findById(b.getId()).orElseThrow();
    }

    @Test
    void withoutTokenReturns401() throws Exception {
        mockMvc.perform(get(URL)).andExpect(status().isUnauthorized());
    }

    @Test
    void getReturnsSpanishKeysAndTheLists() throws Exception {
        perform(get(URL + "/{id}", ppto2026.getId()), userToken())
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.anio").value(2026))
                .andExpect(jsonPath("$.partidas", hasSize(1)))
                .andExpect(jsonPath("$.partidas[0].concepto").value("Pintura"))
                .andExpect(jsonPath("$.partidas[0].categoria").value("Materiales"))
                .andExpect(jsonPath("$.partidas[0].importe_estimado").value(300))
                .andExpect(jsonPath("$.partidas[0].importe_real").value(280.5))
                .andExpect(jsonPath("$.ingresos[0].concepto").value("Subvención"))
                .andExpect(jsonPath("$.created_date").value(notNullValue()))
                .andExpect(jsonPath("$.expenseItems").doesNotExist());
    }

    @Test
    void nullListsAreEmpty() throws Exception {
        perform(get(URL + "/{id}", ppto2025.getId()), userToken())
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.partidas", hasSize(0)))
                .andExpect(jsonPath("$.ingresos", hasSize(0)));
    }

    @Test
    void getMissingReturns404() throws Exception {
        perform(get(URL + "/{id}", "no-existe"), userToken()).andExpect(status().isNotFound());
    }

    @Test
    void listSortedByYearDesc() throws Exception {
        perform(get(URL).param("sort", "-anio"), userToken())
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[*].anio").value(contains(2026, 2025)));
    }

    @Test
    void createLikeFinanzas() throws Exception {
        postJson(URL, "{\"anio\": 2027, \"partidas\": [], \"ingresos\": []}", adminToken())
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.id").value(notNullValue()))
                .andExpect(jsonPath("$.anio").value(2027))
                .andExpect(jsonPath("$.partidas", hasSize(0)))
                .andExpect(jsonPath("$.ingresos", hasSize(0)));
        assertThat(repository.count()).isEqualTo(3);
    }

    @Test
    void createLikePanelCargosWithoutIngresos() throws Exception {
        postJson(URL, "{\"anio\": 2027, \"partidas\": []}", adminToken())
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.ingresos", hasSize(0)));
    }

    @Test
    void createWithRepeatedYearReturns409() throws Exception {
        postJson(URL, "{\"anio\": 2026, \"partidas\": []}", adminToken())
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.message").value("Ya hay un presupuesto para ese año"));
        assertThat(repository.count()).isEqualTo(2);
    }

    @Test
    void createWithoutYearReturns400() throws Exception {
        postJson(URL, "{\"partidas\": []}", adminToken())
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message").value("El año debe estar entre 2000 y 2100"));
    }

    @Test
    void createWithYearOutOfRangeReturns400() throws Exception {
        postJson(URL, "{\"anio\": 26}", adminToken())
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message").value("El año debe estar entre 2000 y 2100"));
    }

    @Test
    void treasurerCreatesUpdatesAndDeletes() throws Exception {
        postJson(URL, "{\"anio\": 2027}", treasurerToken())
                .andExpect(status().isCreated());
        patchPresupuesto(ppto2026.getId(), "{\"anio\": 2028}", treasurerToken())
                .andExpect(status().isOk());
        perform(delete(URL + "/{id}", ppto2025.getId()), treasurerToken())
                .andExpect(status().isNoContent());
        assertThat(repository.count()).isEqualTo(2);
    }

    @Test
    void regularUserCannotCreate() throws Exception {
        postJson(URL, "{\"anio\": 2027}", userToken())
                .andExpect(status().isForbidden());
        assertThat(repository.count()).isEqualTo(2);
    }

    @Test
    void saveLikeFinanzasReplacesBothLists() throws Exception {
        patchPresupuesto(ppto2026.getId(), """
                {"partidas": [
                   {"concepto": "Pintura", "categoria": "Materiales", "importe_estimado": 300, "importe_real": 310},
                   {"concepto": "Autobús", "categoria": "Transporte", "importe_estimado": 450}],
                 "ingresos": []}
                """, adminToken())
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.partidas", hasSize(2)))
                .andExpect(jsonPath("$.ingresos", hasSize(0)));

        Budget saved = stored(ppto2026);
        assertThat(saved.getExpenseItems()).hasSize(2);
        assertThat(saved.getExpenseItems().get(1)).containsEntry("concepto", "Autobús");
        assertThat(saved.getIncomes()).isEmpty();
        assertThat(saved.getYear()).isEqualTo(2026);
    }

    @Test
    void saveLikePanelCargosKeepsIngresos() throws Exception {
        patchPresupuesto(ppto2026.getId(), """
                {"partidas": [{"concepto": "Saldo inicial", "importe": 1500, "apartado": "inicial"}]}
                """, adminToken())
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.partidas[0].apartado").value("inicial"))
                .andExpect(jsonPath("$.partidas[0].importe").value(1500));

        // ingresos no venía en el JSON: no cambia
        assertThat(stored(ppto2026).getIncomes()).hasSize(1);
    }

    @Test
    void nullListAndNullItemsBecomeEmpty() throws Exception {
        patchPresupuesto(ppto2026.getId(), "{\"partidas\": null, \"ingresos\": [null, {\"concepto\": \"Rifa\"}]}",
                adminToken())
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.partidas", hasSize(0)))
                .andExpect(jsonPath("$.ingresos", hasSize(1)));
    }

    @Test
    void itemThatIsNotAnObjectReturns400() throws Exception {
        patchPresupuesto(ppto2026.getId(), "{\"partidas\": [\"Pintura\"]}", adminToken())
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message").value("Valor no válido para partidas"));
        assertThat(stored(ppto2026).getExpenseItems()).hasSize(1);
    }

    @Test
    void patchToRepeatedYearReturns409() throws Exception {
        patchPresupuesto(ppto2025.getId(), "{\"anio\": 2026}", adminToken())
                .andExpect(status().isConflict());
        assertThat(stored(ppto2025).getYear()).isEqualTo(2025);
    }

    @Test
    void regularUserCannotUpdate() throws Exception {
        patchPresupuesto(ppto2026.getId(), "{\"partidas\": []}", userToken())
                .andExpect(status().isForbidden());
        assertThat(stored(ppto2026).getExpenseItems()).hasSize(1);
    }

    @Test
    void adminDeletesIt() throws Exception {
        perform(delete(URL + "/{id}", ppto2025.getId()), adminToken())
                .andExpect(status().isNoContent());
        assertThat(repository.existsById(ppto2025.getId())).isFalse();
    }

    @Test
    void regularUserCannotDelete() throws Exception {
        perform(delete(URL + "/{id}", ppto2025.getId()), userToken())
                .andExpect(status().isForbidden());
        assertThat(repository.existsById(ppto2025.getId())).isTrue();
    }
}
