package com.penaelchole.backend.usefullink;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.hamcrest.Matchers.contains;
import static org.hamcrest.Matchers.notNullValue;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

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
 * /api/entities/EnlaceUtil. Enlaces.jsx hace list("-created_date"),
 * create/update({ titulo, url, descripcion, carpeta, icono }) y, al renombrar
 * una carpeta, update(id, { carpeta }).
 * Leer: cualquiera. Gestionar: admin/presidente/vicepresidente, secretario, tesorero y vocal.
 */
@SpringBootTest
@AutoConfigureMockMvc
@Import(TestcontainersConfiguration.class)
class UsefulLinkControllerTest {

    private static final String URL = "/api/entities/EnlaceUtil";

    @Autowired
    MockMvc mockMvc;

    @Autowired
    UsefulLinkRepository repository;

    @Autowired
    TokenService tokenService;

    UsefulLink pinturas;
    UsefulLink ayuntamiento;

    @BeforeEach
    void setUp() {
        repository.deleteAll();
        pinturas = repository.saveAndFlush(new UsefulLink("Pinturas TOR", "https://torpinturas.com/",
                "Tienda de pinturas", "Compras y tiendas", "🏛️"));
        ayuntamiento = repository.saveAndFlush(new UsefulLink("Ayuntamiento", "https://ayto.example/",
                null, "General", "🔗"));
    }

    private String token(String cargo) {
        return tokenService.createToken(new UserSession("socio-1", "Alguien", cargo, null, false, null));
    }

    private ResultActions perform(MockHttpServletRequestBuilder request, String token) throws Exception {
        return mockMvc.perform(request.header("Authorization", "Bearer " + token));
    }

    private ResultActions postJson(String json, String token) throws Exception {
        return perform(post(URL).contentType(MediaType.APPLICATION_JSON).content(json), token);
    }

    private ResultActions patchEnlace(String id, String json, String token) throws Exception {
        return perform(patch(URL + "/{id}", id).contentType(MediaType.APPLICATION_JSON).content(json), token);
    }

    private UsefulLink stored(UsefulLink l) {
        return repository.findById(l.getId()).orElseThrow();
    }

    @Test
    void withoutTokenReturns401() throws Exception {
        mockMvc.perform(get(URL)).andExpect(status().isUnauthorized());
    }

    @Test
    void getReturnsSpanishKeys() throws Exception {
        perform(get(URL + "/{id}", pinturas.getId()), token(null))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.titulo").value("Pinturas TOR"))
                .andExpect(jsonPath("$.url").value("https://torpinturas.com/"))
                .andExpect(jsonPath("$.descripcion").value("Tienda de pinturas"))
                .andExpect(jsonPath("$.carpeta").value("Compras y tiendas"))
                .andExpect(jsonPath("$.icono").value("🏛️"))
                .andExpect(jsonPath("$.created_date").value(notNullValue()))
                .andExpect(jsonPath("$.title").doesNotExist());
    }

    @Test
    void getMissingReturns404() throws Exception {
        perform(get(URL + "/{id}", "no-existe"), token(null)).andExpect(status().isNotFound());
    }

    @Test
    void listSortedByCreatedDateDesc() throws Exception {
        perform(get(URL).param("sort", "-created_date"), token(null))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[*].id").value(contains(ayuntamiento.getId(), pinturas.getId())));
    }

    @Test
    void vocalCreatesLikeEnlaces() throws Exception {
        postJson("""
                {"titulo": "Bomberos", "url": "https://bomberos.example/", "descripcion": "",
                 "carpeta": "General", "icono": "🚒"}
                """, token("vocal"))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.id").value(notNullValue()))
                .andExpect(jsonPath("$.titulo").value("Bomberos"))
                .andExpect(jsonPath("$.carpeta").value("General"));
        assertThat(repository.count()).isEqualTo(3);
    }

    @Test
    void createWithoutUrlReturns400() throws Exception {
        postJson("{\"titulo\": \"Sin url\"}", token("presidente"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message").value("La URL no puede estar vacía"));
    }

    @Test
    void memberWithoutCargoCannotCreate() throws Exception {
        postJson("{\"titulo\": \"X\", \"url\": \"https://x.example/\"}", token(null))
                .andExpect(status().isForbidden());
        assertThat(repository.count()).isEqualTo(2);
    }

    @Test
    void renameFolderOnlyChangesCarpeta() throws Exception {
        patchEnlace(pinturas.getId(), "{\"carpeta\": \"Tiendas\"}", token("secretario"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.carpeta").value("Tiendas"));

        UsefulLink saved = stored(pinturas);
        assertThat(saved.getFolder()).isEqualTo("Tiendas");
        assertThat(saved.getTitle()).isEqualTo("Pinturas TOR");
        assertThat(saved.getUrl()).isEqualTo("https://torpinturas.com/");
        assertThat(saved.getIcon()).isEqualTo("🏛️");
    }

    @Test
    void patchEmptyTituloReturns400() throws Exception {
        patchEnlace(pinturas.getId(), "{\"titulo\": \"\"}", token("tesorero"))
                .andExpect(status().isBadRequest());
        assertThat(stored(pinturas).getTitle()).isEqualTo("Pinturas TOR");
    }

    @Test
    void memberWithoutCargoCannotPatch() throws Exception {
        patchEnlace(pinturas.getId(), "{\"titulo\": \"Hackeado\"}", token(null))
                .andExpect(status().isForbidden());
    }

    @Test
    void deleteRemovesIt() throws Exception {
        perform(delete(URL + "/{id}", pinturas.getId()), token("vicepresidente"))
                .andExpect(status().isNoContent());
        assertThat(repository.existsById(pinturas.getId())).isFalse();
    }

    @Test
    void memberWithoutCargoCannotDelete() throws Exception {
        perform(delete(URL + "/{id}", pinturas.getId()), token(null))
                .andExpect(status().isForbidden());
        assertThat(repository.existsById(pinturas.getId())).isTrue();
    }

    // --- PATCH genérico (PatchApplier) ---

    @Test
    void patchNullUrlReturnsAnnotationMessage() throws Exception {
        patchEnlace(pinturas.getId(), "{\"url\": null}", token("vocal"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message").value("La URL no puede estar vacía"));
        assertThat(stored(pinturas).getUrl()).isEqualTo("https://torpinturas.com/");
    }

    @Test
    void patchWithOneInvalidFieldChangesNothing() throws Exception {
        patchEnlace(pinturas.getId(), "{\"carpeta\": \"Otra\", \"titulo\": \"\"}", token("vocal"))
                .andExpect(status().isBadRequest());
        assertThat(stored(pinturas).getFolder()).isEqualTo("Compras y tiendas");
    }

    @Test
    void patchClearsOptionalFieldWithNull() throws Exception {
        patchEnlace(pinturas.getId(), "{\"descripcion\": null}", token("vocal"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.descripcion").doesNotExist());
        assertThat(stored(pinturas).getDescription()).isNull();
    }

    @Test
    void patchIgnoresSystemFields() throws Exception {
        patchEnlace(pinturas.getId(), """
                {"id": "otro-id", "created_date": "2020-01-01T00:00:00Z", "created_by_id": "x", "titulo": "Nuevo"}
                """, token("vocal"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.id").value(pinturas.getId()))
                .andExpect(jsonPath("$.titulo").value("Nuevo"));
        assertThat(stored(pinturas).getCreatedById()).isNotEqualTo("x");
    }

    @Test
    void patchBodyMustBeAnObject() throws Exception {
        patchEnlace(pinturas.getId(), "[]", token("vocal"))
                .andExpect(status().isBadRequest());
    }

    @Test
    void entityAnnotationsAreCheckedAgainWhenSaving() {
        // Aunque alguien se salte el Request, Hibernate valida @NotBlank antes del INSERT
        assertThatThrownBy(() -> repository.saveAndFlush(new UsefulLink("", "https://x.example/", null, null, null)))
                .isInstanceOf(jakarta.validation.ConstraintViolationException.class);
    }
}
