package com.penaelchole.backend.auth.userpreference;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.hamcrest.Matchers.aMapWithSize;
import static org.hamcrest.Matchers.contains;
import static org.hamcrest.Matchers.containsString;
import static org.hamcrest.Matchers.notNullValue;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.time.Instant;
import java.util.Map;

import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.context.annotation.Import;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;

import com.penaelchole.backend.TestcontainersConfiguration;
import com.penaelchole.backend.account.UserAccount;
import com.penaelchole.backend.auth.TokenService;
import com.penaelchole.backend.auth.UserSession;
import com.penaelchole.backend.member.Member;
import com.penaelchole.backend.member.MemberRepository;

/**
 * /api/auth/preferencias contra un PostgreSQL real (Testcontainers).
 * Contrato en backend/API.md, sección "User preferences".
 */
@SpringBootTest
@AutoConfigureMockMvc
@Import(TestcontainersConfiguration.class)
class UserPreferenceControllerTest {

    private static final String URL = "/api/auth/preferencias";

    @Autowired
    MockMvc mockMvc;

    @Autowired
    UserPreferenceRepository preferences;

    @Autowired
    MemberRepository members;

    @Autowired
    TokenService tokenService;

    Member pepe;
    Member ana;

    @BeforeEach
    void setUp() {
        cleanDatabase();
        pepe = members.save(new Member("Pepe Pérez", "cargos", "tesorero"));
        ana = members.save(new Member("Ana García", "socios", null));
    }

    // user_preference apunta a member: si se quedaran filas, el
    // members.deleteAll() de otras clases de test fallaría por la FK.
    @AfterEach
    void cleanDatabase() {
        preferences.deleteAll();
        members.deleteAll();
    }

    // --- Helpers ---

    private String tokenFor(Member member) {
        return tokenService.createToken(
                new UserSession(member.getId(), member.getName(), member.getRole(), null, false, null));
    }

    private String adminToken() {
        return tokenService.createToken(
                new UserSession(UserAccount.ADMIN_USERNAME, "Admin", null, null, true, null));
    }

    private ResultActions getPrefs(String token) throws Exception {
        return mockMvc.perform(get(URL).header("Authorization", "Bearer " + token));
    }

    private ResultActions putPrefs(String token, String json) throws Exception {
        return mockMvc.perform(put(URL)
                .header("Authorization", "Bearer " + token)
                .contentType(MediaType.APPLICATION_JSON)
                .content(json));
    }

    /** JSON {"grande": "xxxx..."} de unos `bytes` bytes. */
    private static String jsonOfSize(int bytes) {
        return "{\"grande\": \"" + "x".repeat(bytes - 13) + "\"}";
    }

    // --- GET ---

    @Test
    void getWithoutSavedPreferencesReturns404() throws Exception {
        getPrefs(tokenFor(pepe)).andExpect(status().isNotFound());
    }

    @Test
    void getReturnsSavedPreferences() throws Exception {
        putPrefs(tokenFor(pepe), """
                {"pena_bottom_nav": ["Inicio", "Chat"], "pena_show_search": true}
                """).andExpect(status().isOk());

        getPrefs(tokenFor(pepe))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.integranteId").value(pepe.getId()))
                .andExpect(jsonPath("$.data.pena_bottom_nav").value(contains("Inicio", "Chat")))
                .andExpect(jsonPath("$.data.pena_show_search").value(true))
                .andExpect(jsonPath("$.updatedDate").value(notNullValue()));
    }

    @Test
    void getWithoutTokenReturns401() throws Exception {
        mockMvc.perform(get(URL)).andExpect(status().isUnauthorized());
    }

    // --- PUT ---

    @Test
    void firstPutCreatesPreferencesAndReturnsThem() throws Exception {
        putPrefs(tokenFor(pepe), """
                {"pena_cuenta_fijada": "abc-123"}
                """)
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.integranteId").value(pepe.getId()))
                .andExpect(jsonPath("$.data.pena_cuenta_fijada").value("abc-123"))
                // Con un @Id asignado, save() hace merge: la respuesta tiene que
                // salir de la entidad guardada, no de la que se creó con new
                .andExpect(jsonPath("$.updatedDate").value(notNullValue()));

        assertThat(preferences.findById(pepe.getId())).isPresent();
    }

    @Test
    void putKeepsJsonTypes() throws Exception {
        putPrefs(tokenFor(pepe), """
                {"texto": "hola", "numero": 42, "decimal": 1.5, "booleano": false,
                 "lista": ["a", "b"], "objeto": {"anidado": [1, 2]}, "nulo": null}
                """).andExpect(status().isOk());

        getPrefs(tokenFor(pepe))
                .andExpect(jsonPath("$.data.texto").value("hola"))
                .andExpect(jsonPath("$.data.numero").value(42))
                .andExpect(jsonPath("$.data.decimal").value(1.5))
                .andExpect(jsonPath("$.data.booleano").value(false))
                .andExpect(jsonPath("$.data.lista").value(contains("a", "b")))
                .andExpect(jsonPath("$.data.objeto.anidado").value(contains(1, 2)))
                .andExpect(jsonPath("$.data", aMapWithSize(7)));
    }

    @Test
    void putReplacesWholeDocument() throws Exception {
        putPrefs(tokenFor(pepe), """
                {"pena_show_search": true, "pena_bottom_nav": ["Inicio"]}
                """).andExpect(status().isOk());

        putPrefs(tokenFor(pepe), """
                {"pena_show_search": false}
                """).andExpect(status().isOk());

        getPrefs(tokenFor(pepe))
                .andExpect(jsonPath("$.data.pena_show_search").value(false))
                .andExpect(jsonPath("$.data", aMapWithSize(1)));
        assertThat(preferences.count()).isEqualTo(1);
    }

    @Test
    void putUpdatesUpdatedDateButNotCreatedDate() throws Exception {
        putPrefs(tokenFor(pepe), "{\"a\": 1}").andExpect(status().isOk());
        UserPreference first = preferences.findById(pepe.getId()).orElseThrow();

        putPrefs(tokenFor(pepe), "{\"a\": 2}").andExpect(status().isOk());
        UserPreference second = preferences.findById(pepe.getId()).orElseThrow();

        assertThat(second.getCreatedDate()).isEqualTo(first.getCreatedDate());
        assertThat(second.getUpdatedDate()).isAfterOrEqualTo(first.getUpdatedDate());
        assertThat(second.getUpdatedDate()).isBetween(Instant.now().minusSeconds(60), Instant.now());
    }

    @Test
    void putEmptyObjectIsAllowed() throws Exception {
        putPrefs(tokenFor(pepe), "{}")
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data", aMapWithSize(0)));
    }

    @Test
    void putWithArrayBodyReturns400() throws Exception {
        putPrefs(tokenFor(pepe), "[1, 2]").andExpect(status().isBadRequest());

        assertThat(preferences.count()).isZero();
    }

    @Test
    void putWithoutBodyReturns400() throws Exception {
        mockMvc.perform(put(URL).header("Authorization", "Bearer " + tokenFor(pepe))
                .contentType(MediaType.APPLICATION_JSON))
                .andExpect(status().isBadRequest());
    }

    @Test
    void putWithoutTokenReturns401() throws Exception {
        mockMvc.perform(put(URL).contentType(MediaType.APPLICATION_JSON).content("{}"))
                .andExpect(status().isUnauthorized());

        assertThat(preferences.count()).isZero();
    }

    // --- Cada usuario, las suyas ---

    @Test
    void eachMemberOnlySeesTheirOwnPreferences() throws Exception {
        putPrefs(tokenFor(pepe), "{\"de\": \"pepe\"}").andExpect(status().isOk());
        putPrefs(tokenFor(ana), "{\"de\": \"ana\"}").andExpect(status().isOk());

        getPrefs(tokenFor(pepe))
                .andExpect(jsonPath("$.integranteId").value(pepe.getId()))
                .andExpect(jsonPath("$.data.de").value("pepe"));
        getPrefs(tokenFor(ana))
                .andExpect(jsonPath("$.integranteId").value(ana.getId()))
                .andExpect(jsonPath("$.data.de").value("ana"));
    }

    @Test
    void putDoesNotTouchOtherMembers() throws Exception {
        putPrefs(tokenFor(ana), "{\"de\": \"ana\"}").andExpect(status().isOk());

        putPrefs(tokenFor(pepe), "{\"de\": \"pepe\"}").andExpect(status().isOk());

        assertThat(preferences.findById(ana.getId()).orElseThrow().getData()).isEqualTo(Map.of("de", "ana"));
    }

    // --- __admin__: sus preferencias se quedan en el navegador ---

    @Test
    void adminPutReturns400() throws Exception {
        putPrefs(adminToken(), "{\"a\": 1}").andExpect(status().isBadRequest());

        assertThat(preferences.count()).isZero();
    }

    @Test
    void adminGetReturns400() throws Exception {
        getPrefs(adminToken()).andExpect(status().isBadRequest());
    }

    // --- Límite de tamaño ---

    @Test
    void putJustUnderLimitIsAllowed() throws Exception {
        putPrefs(tokenFor(pepe), jsonOfSize(32 * 1024 - 100)).andExpect(status().isOk());
    }

    @Test
    void putOverLimitReturns400AndSavesNothing() throws Exception {
        putPrefs(tokenFor(pepe), jsonOfSize(33 * 1024))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message").value(containsString("demasiado")));

        assertThat(preferences.count()).isZero();
    }

    @Test
    void putOverLimitKeepsPreviousPreferences() throws Exception {
        putPrefs(tokenFor(pepe), "{\"a\": 1}").andExpect(status().isOk());

        putPrefs(tokenFor(pepe), jsonOfSize(33 * 1024)).andExpect(status().isBadRequest());

        assertThat(preferences.findById(pepe.getId()).orElseThrow().getData()).isEqualTo(Map.of("a", 1));
    }

    // --- Base de datos ---

    @Test
    void databaseRejectsDocumentsOver64Kb() {
        // Red de seguridad de V27 por si algo se salta la comprobación del servicio
        UserPreference huge = new UserPreference(pepe.getId());
        huge.setData(Map.of("grande", "x".repeat(70 * 1024)));

        assertThatThrownBy(() -> preferences.saveAndFlush(huge))
                .isInstanceOf(DataIntegrityViolationException.class);
    }

    @Test
    void preferencesRequireAnExistingMember() {
        UserPreference orphan = new UserPreference("no-existe");
        orphan.setData(Map.of());

        assertThatThrownBy(() -> preferences.saveAndFlush(orphan))
                .isInstanceOf(DataIntegrityViolationException.class);
    }
}
