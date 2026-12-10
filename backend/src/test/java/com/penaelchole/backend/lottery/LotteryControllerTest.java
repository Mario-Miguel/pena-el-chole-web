package com.penaelchole.backend.lottery;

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
 * /api/entities/Loteria. Loteria.jsx crea con el formulario entero
 * { nombre, precio_participacion, precio_carroza, total_papeletas,
 *   numero_que_se_juega, fecha_limite, descripcion, estado, imagen_papeleta_url }
 * (fecha_limite y numero_que_se_juega pueden ser ""), edita con PATCH del
 * formulario entero (incluidos id y created_date), cierra/reabre con
 * PATCH { estado } y borra de una en una. Lee con list("-created_date", 50).
 * Gestionar: admin/presidente/vicepresidente, secretario, tesorero y vocal.
 */
@SpringBootTest
@AutoConfigureMockMvc
@Import(TestcontainersConfiguration.class)
class LotteryControllerTest {

    private static final String URL = "/api/entities/Loteria";

    @Autowired
    MockMvc mockMvc;

    @Autowired
    LotteryRepository repository;

    @Autowired
    TokenService tokenService;

    Lottery navidad;
    Lottery nino;

    @BeforeEach
    void setUp() {
        repository.deleteAll();
        navidad = repository.saveAndFlush(new Lottery("Navidad 2026", "Décimos de la carroza", "activa",
                LocalDate.of(2026, 12, 15), "04512", new BigDecimal("0.50"), new BigDecimal("3.00"), 1000, null));
        nino = repository.saveAndFlush(new Lottery("Niño 2027", null, null, null, null, null, null, null, null));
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

    private ResultActions patchLoteria(String id, String json, String token) throws Exception {
        return perform(patch(URL + "/{id}", id).contentType(MediaType.APPLICATION_JSON).content(json), token);
    }

    private Lottery stored(Lottery l) {
        return repository.findById(l.getId()).orElseThrow();
    }

    @Test
    void withoutTokenReturns401() throws Exception {
        mockMvc.perform(get(URL)).andExpect(status().isUnauthorized());
    }

    @Test
    void getReturnsSpanishKeys() throws Exception {
        perform(get(URL + "/{id}", navidad.getId()), userToken())
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.nombre").value("Navidad 2026"))
                .andExpect(jsonPath("$.descripcion").value("Décimos de la carroza"))
                .andExpect(jsonPath("$.estado").value("activa"))
                .andExpect(jsonPath("$.fecha_limite").value("2026-12-15"))
                .andExpect(jsonPath("$.numero_que_se_juega").value("04512"))
                .andExpect(jsonPath("$.precio_carroza").value(0.5))
                .andExpect(jsonPath("$.precio_participacion").value(3.0))
                .andExpect(jsonPath("$.total_papeletas").value(1000))
                .andExpect(jsonPath("$.created_date").value(notNullValue()))
                .andExpect(jsonPath("$.sharePrice").doesNotExist());
    }

    @Test
    void missingValuesTakeFrontendDefaults() throws Exception {
        perform(get(URL + "/{id}", nino.getId()), userToken())
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.estado").value("activa"))
                .andExpect(jsonPath("$.precio_carroza").value(0))
                .andExpect(jsonPath("$.precio_participacion").value(1))
                .andExpect(jsonPath("$.total_papeletas").value(0))
                .andExpect(jsonPath("$.fecha_limite").doesNotExist());
    }

    @Test
    void getMissingReturns404() throws Exception {
        perform(get(URL + "/{id}", "no-existe"), userToken()).andExpect(status().isNotFound());
    }

    @Test
    void listSortedByCreatedDateDesc() throws Exception {
        perform(get(URL).param("sort", "-created_date").param("limit", "50"), userToken())
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[*].id").value(contains(nino.getId(), navidad.getId())));
    }

    @Test
    void createLikeFormLoteria() throws Exception {
        postJson(URL, """
                {"nombre": "Lotería Navidad 2027", "precio_participacion": 1, "precio_carroza": 0,
                 "total_papeletas": 0, "numero_que_se_juega": "", "fecha_limite": "",
                 "descripcion": "", "estado": "activa"}
                """, managerToken())
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.id").value(notNullValue()))
                .andExpect(jsonPath("$.nombre").value("Lotería Navidad 2027"))
                .andExpect(jsonPath("$.numero_que_se_juega").doesNotExist())
                .andExpect(jsonPath("$.fecha_limite").doesNotExist());
        assertThat(repository.count()).isEqualTo(3);
    }

    @Test
    void createKeepsLeadingZerosAndDate() throws Exception {
        postJson(URL, """
                {"nombre": "Navidad", "numero_que_se_juega": "00123", "fecha_limite": "2027-12-20",
                 "imagen_papeleta_url": "https://x/papeleta.jpg"}
                """, managerToken())
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.numero_que_se_juega").value("00123"))
                .andExpect(jsonPath("$.fecha_limite").value("2027-12-20"))
                .andExpect(jsonPath("$.imagen_papeleta_url").value("https://x/papeleta.jpg"));
    }

    @Test
    void createWithoutNameReturns400() throws Exception {
        postJson(URL, "{\"nombre\": \"  \", \"estado\": \"activa\"}", managerToken())
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message").value("El nombre no puede estar vacío"));
        assertThat(repository.count()).isEqualTo(2);
    }

    @Test
    void createWithUnknownStatusReturns400() throws Exception {
        postJson(URL, "{\"nombre\": \"Navidad\", \"estado\": \"pendiente\"}", managerToken())
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message").value("El estado debe ser activa o cerrada"));
        assertThat(repository.count()).isEqualTo(2);
    }

    @Test
    void createWithNegativePriceReturns400() throws Exception {
        postJson(URL, "{\"nombre\": \"Navidad\", \"precio_participacion\": -1}", managerToken())
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message")
                        .value("El precio de la participación no puede estar vacío ni ser negativo"));
    }

    @Test
    void regularUserCannotCreate() throws Exception {
        postJson(URL, "{\"nombre\": \"Navidad\"}", userToken())
                .andExpect(status().isForbidden());
        assertThat(repository.count()).isEqualTo(2);
    }

    @Test
    void managerClosesAndOnlyStatusChanges() throws Exception {
        patchLoteria(navidad.getId(), "{\"estado\": \"cerrada\"}", managerToken())
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.estado").value("cerrada"));

        Lottery saved = stored(navidad);
        assertThat(saved.getStatus()).isEqualTo("cerrada");
        // no venían en el JSON: no cambian
        assertThat(saved.getName()).isEqualTo("Navidad 2026");
        assertThat(saved.getSharePrice()).isEqualByComparingTo("3.00");
        assertThat(saved.getLotteryNumber()).isEqualTo("04512");
    }

    @Test
    void managerEditsWithWholeFormIncludingReadOnlyKeys() throws Exception {
        patchLoteria(navidad.getId(), """
                {"id": "%s", "created_date": "2020-01-01T00:00:00Z", "nombre": "Navidad 2026 (bis)",
                 "precio_participacion": 2.5, "precio_carroza": 0.5, "total_papeletas": 1200,
                 "numero_que_se_juega": "04512", "fecha_limite": "2026-12-20T00:00:00.000Z",
                 "descripcion": "", "estado": "activa", "imagen_papeleta_url": ""}
                """.formatted(navidad.getId()), managerToken())
                .andExpect(status().isOk());

        Lottery saved = stored(navidad);
        assertThat(saved.getName()).isEqualTo("Navidad 2026 (bis)");
        assertThat(saved.getSharePrice()).isEqualByComparingTo("2.5");
        assertThat(saved.getTotalTickets()).isEqualTo(1200);
        assertThat(saved.getDueDate()).isEqualTo(LocalDate.of(2026, 12, 20));
        assertThat(saved.getTicketImageUrl()).isNull();
        assertThat(saved.getCreatedDate()).isEqualTo(navidad.getCreatedDate());
    }

    @Test
    void emptyDateClearsIt() throws Exception {
        patchLoteria(navidad.getId(), "{\"fecha_limite\": \"\"}", managerToken())
                .andExpect(status().isOk());
        assertThat(stored(navidad).getDueDate()).isNull();
    }

    @Test
    void invalidPatchReturns400AndChangesNothing() throws Exception {
        patchLoteria(navidad.getId(), "{\"nombre\": \"Otro\", \"total_papeletas\": -5}", managerToken())
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message").value("El total de papeletas no puede estar vacío ni ser negativo"));

        Lottery saved = stored(navidad);
        assertThat(saved.getName()).isEqualTo("Navidad 2026");
        assertThat(saved.getTotalTickets()).isEqualTo(1000);
    }

    @Test
    void nullPriceReturns400() throws Exception {
        patchLoteria(navidad.getId(), "{\"precio_carroza\": null}", managerToken())
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message").value("El precio de la carroza no puede estar vacío ni ser negativo"));
    }

    @Test
    void unknownStatusOnPatchReturns400() throws Exception {
        patchLoteria(navidad.getId(), "{\"estado\": \"abierta\"}", managerToken())
                .andExpect(status().isBadRequest());
        assertThat(stored(navidad).getStatus()).isEqualTo("activa");
    }

    @Test
    void regularUserCannotUpdate() throws Exception {
        patchLoteria(navidad.getId(), "{\"estado\": \"cerrada\"}", userToken())
                .andExpect(status().isForbidden());
        assertThat(stored(navidad).getStatus()).isEqualTo("activa");
    }

    @Test
    void managerDeletesIt() throws Exception {
        perform(delete(URL + "/{id}", nino.getId()), managerToken())
                .andExpect(status().isNoContent());
        assertThat(repository.existsById(nino.getId())).isFalse();
    }

    @Test
    void regularUserCannotDelete() throws Exception {
        perform(delete(URL + "/{id}", nino.getId()), userToken())
                .andExpect(status().isForbidden());
        assertThat(repository.existsById(nino.getId())).isTrue();
    }

    @Test
    void managerWithoutAdminCannotDeleteMany() throws Exception {
        postJson(URL + "/delete-many", "{\"ids\": [\"%s\"]}".formatted(nino.getId()), managerToken())
                .andExpect(status().isForbidden());
        assertThat(repository.existsById(nino.getId())).isTrue();
    }
}
