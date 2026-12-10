package com.penaelchole.backend.lotterybookdelivery;

import static org.assertj.core.api.Assertions.assertThat;
import static org.hamcrest.Matchers.contains;
import static org.hamcrest.Matchers.notNullValue;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.time.Instant;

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
import com.penaelchole.backend.lottery.Lottery;
import com.penaelchole.backend.lottery.LotteryRepository;
import com.penaelchole.backend.lotterybook.LotteryBook;
import com.penaelchole.backend.lotterybook.LotteryBookRepository;
import com.penaelchole.backend.member.Member;
import com.penaelchole.backend.member.MemberRepository;

/**
 * /api/entities/EntregaTalonario. Loteria.jsx, al marcar un talonario como
 * entregado, crea { loteria_id, loteria_nombre, talonario_id, integrante_id,
 * integrante_nombre, numeros_inicio, numeros_fin, cantidad_vendida,
 * cantidad_asignada, fecha_entrega } (números como número y la fecha con
 * new Date().toISOString()), y lee con list("-fecha_entrega", 200).
 * Crear: admin/presidente/vicepresidente, secretario, tesorero y vocal.
 * PATCH (solo notas), borrar y delete-many: solo admin.
 */
@SpringBootTest
@AutoConfigureMockMvc
@Import(TestcontainersConfiguration.class)
class LotteryBookDeliveryControllerTest {

    private static final String URL = "/api/entities/EntregaTalonario";

    @Autowired
    MockMvc mockMvc;

    @Autowired
    LotteryBookDeliveryRepository repository;

    @Autowired
    LotteryBookRepository bookRepository;

    @Autowired
    MemberRepository memberRepository;

    @Autowired
    LotteryRepository lotteryRepository;

    @Autowired
    TokenService tokenService;

    Lottery loteria;
    Member mario;
    LotteryBook talonario;
    LotteryBookDelivery antigua;
    LotteryBookDelivery reciente;

    @BeforeEach
    void setUp() {
        repository.deleteAll();
        bookRepository.deleteAll();
        mario = memberRepository.saveAndFlush(new Member("Mario Entrega", "socios", null));
        loteria = lotteryRepository.saveAndFlush(new Lottery("Navidad 2026", null, null, null, null, null, null, null, null));
        talonario = bookRepository.saveAndFlush(new LotteryBook(loteria.getId(), mario.getId(), "Mario Entrega",
                "701", "720", 20, 20, 0, true, false));
        // Creadas en orden contrario a su fecha de entrega, para que el orden no salga por casualidad
        reciente = repository.saveAndFlush(new LotteryBookDelivery(loteria.getId(), "Navidad 2026",
                talonario.getId(), mario.getId(), "Mario Entrega", "701", "720", 20, 20,
                Instant.parse("2026-12-10T18:30:00Z"), null));
        antigua = repository.saveAndFlush(new LotteryBookDelivery(loteria.getId(), "Navidad 2026",
                talonario.getId(), mario.getId(), "Mario Entrega", "701", "720", 20, 15,
                Instant.parse("2026-11-01T10:00:00Z"), null));
    }

    @AfterEach
    void cleanUp() {
        repository.deleteAll();
        bookRepository.deleteAll();
        memberRepository.deleteById(mario.getId());
        lotteryRepository.deleteById(loteria.getId());
    }

    private String token(String cargo, boolean admin) {
        return tokenService.createToken(new UserSession("socio-1", "Alguien", cargo, null, admin, null));
    }

    private String managerToken() {
        return token("tesorero", false);
    }

    private String adminToken() {
        return token(null, true);
    }

    private String userToken() {
        return token(null, false);
    }

    private ResultActions perform(MockHttpServletRequestBuilder request, String token) throws Exception {
        return mockMvc.perform(request.header("Authorization", "Bearer " + token));
    }

    // Los JSON de los tests usan "loteria-1" como id de la lotería del setUp
    private ResultActions postJson(String url, String json, String token) throws Exception {
        String body = json.replace("loteria-1", loteria.getId());
        return perform(post(url).contentType(MediaType.APPLICATION_JSON).content(body), token);
    }

    private LotteryBookDelivery stored(LotteryBookDelivery d) {
        return repository.findById(d.getId()).orElseThrow();
    }

    @Test
    void withoutTokenReturns401() throws Exception {
        mockMvc.perform(get(URL)).andExpect(status().isUnauthorized());
    }

    @Test
    void getReturnsSpanishKeys() throws Exception {
        perform(get(URL + "/{id}", reciente.getId()), userToken())
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.loteria_id").value(loteria.getId()))
                .andExpect(jsonPath("$.loteria_nombre").value("Navidad 2026"))
                .andExpect(jsonPath("$.talonario_id").value(talonario.getId()))
                .andExpect(jsonPath("$.integrante_id").value(mario.getId()))
                .andExpect(jsonPath("$.integrante_nombre").value("Mario Entrega"))
                .andExpect(jsonPath("$.numeros_inicio").value("701"))
                .andExpect(jsonPath("$.numeros_fin").value("720"))
                .andExpect(jsonPath("$.cantidad_asignada").value(20))
                .andExpect(jsonPath("$.cantidad_vendida").value(20))
                .andExpect(jsonPath("$.fecha_entrega").value("2026-12-10T18:30:00Z"))
                .andExpect(jsonPath("$.created_date").value(notNullValue()))
                .andExpect(jsonPath("$.deliveryDate").doesNotExist());
    }

    @Test
    void getMissingReturns404() throws Exception {
        perform(get(URL + "/{id}", "no-existe"), userToken()).andExpect(status().isNotFound());
    }

    @Test
    void listSortedByFechaEntregaDesc() throws Exception {
        perform(get(URL).param("sort", "-fecha_entrega").param("limit", "200"), userToken())
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[*].id").value(contains(reciente.getId(), antigua.getId())));
    }

    @Test
    void createLikeTalonarioRow() throws Exception {
        postJson(URL, """
                {"loteria_id": "loteria-1", "loteria_nombre": "Navidad 2026", "talonario_id": "%s",
                 "integrante_id": "%s", "integrante_nombre": "Mario Entrega",
                 "numeros_inicio": 701, "numeros_fin": 720, "cantidad_vendida": 18, "cantidad_asignada": 20,
                 "fecha_entrega": "2026-12-12T09:15:00.000Z"}
                """.formatted(talonario.getId(), mario.getId()), managerToken())
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.id").value(notNullValue()))
                .andExpect(jsonPath("$.numeros_inicio").value("701"))
                .andExpect(jsonPath("$.numeros_fin").value("720"))
                .andExpect(jsonPath("$.cantidad_vendida").value(18))
                .andExpect(jsonPath("$.fecha_entrega").value("2026-12-12T09:15:00Z"));
        assertThat(repository.count()).isEqualTo(3);
    }

    @Test
    void createWithoutFechaUsesNow() throws Exception {
        Instant before = Instant.now();
        postJson(URL, "{\"loteria_id\": \"loteria-1\", \"notas\": \"Entregado en mano\"}", managerToken())
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.fecha_entrega").value(notNullValue()))
                .andExpect(jsonPath("$.notas").value("Entregado en mano"));
        assertThat(repository.findAll()).anySatisfy(d -> {
            assertThat(d.getNotes()).isEqualTo("Entregado en mano");
            assertThat(d.getDeliveryDate()).isAfterOrEqualTo(before.minusSeconds(1));
        });
    }

    @Test
    void createWithUnknownLotteryReturns409() throws Exception {
        postJson(URL, "{\"loteria_id\": \"no-existe\"}", managerToken())
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.message").value("Esa lotería no existe"));
    }

    @Test
    void createWithUnknownTalonarioReturns409() throws Exception {
        postJson(URL, "{\"loteria_id\": \"loteria-1\", \"talonario_id\": \"no-existe\"}", managerToken())
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.message").value("Ese talonario no existe"));
    }

    @Test
    void regularUserCannotCreate() throws Exception {
        postJson(URL, "{\"loteria_id\": \"loteria-1\"}", userToken())
                .andExpect(status().isForbidden());
        assertThat(repository.count()).isEqualTo(2);
    }

    @Test
    void adminEditsNotesOnly() throws Exception {
        perform(patch(URL + "/{id}", antigua.getId()).contentType(MediaType.APPLICATION_JSON)
                .content("{\"notas\": \"Faltaban 5\"}"), adminToken())
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.notas").value("Faltaban 5"));
        assertThat(stored(antigua).getNotes()).isEqualTo("Faltaban 5");
    }

    @Test
    void historyFieldsCannotBeChanged() throws Exception {
        perform(patch(URL + "/{id}", antigua.getId()).contentType(MediaType.APPLICATION_JSON)
                .content("{\"cantidad_vendida\": 20}"), adminToken())
                .andExpect(status().isBadRequest());
        assertThat(stored(antigua).getSoldQuantity()).isEqualTo(15);
    }

    @Test
    void managerCannotPatch() throws Exception {
        perform(patch(URL + "/{id}", antigua.getId()).contentType(MediaType.APPLICATION_JSON)
                .content("{\"notas\": \"x\"}"), managerToken())
                .andExpect(status().isForbidden());
    }

    @Test
    void adminDeletesIt() throws Exception {
        perform(delete(URL + "/{id}", antigua.getId()), adminToken())
                .andExpect(status().isNoContent());
        assertThat(repository.existsById(antigua.getId())).isFalse();
    }

    @Test
    void managerCannotDelete() throws Exception {
        perform(delete(URL + "/{id}", antigua.getId()), managerToken())
                .andExpect(status().isForbidden());
        assertThat(repository.existsById(antigua.getId())).isTrue();
    }

    @Test
    void managerCannotDeleteMany() throws Exception {
        postJson(URL + "/delete-many", "{\"ids\": [\"%s\"]}".formatted(antigua.getId()), managerToken())
                .andExpect(status().isForbidden());
        assertThat(repository.existsById(antigua.getId())).isTrue();
    }

    @Test
    void deletingTheBookKeepsTheHistory() throws Exception {
        perform(delete("/api/entities/TalonarioLoteria/{id}", talonario.getId()), managerToken())
                .andExpect(status().isNoContent());

        LotteryBookDelivery saved = stored(reciente);
        assertThat(saved.getBookId()).isNull();
        assertThat(saved.getFirstNumber()).isEqualTo("701");
    }

    @Test
    void deletingTheMemberKeepsTheHistory() throws Exception {
        perform(delete("/api/entities/Integrante/{id}", mario.getId()), token("presidente", false))
                .andExpect(status().isNoContent());

        LotteryBookDelivery saved = stored(reciente);
        assertThat(saved.getMemberId()).isNull();
        assertThat(saved.getMemberName()).isEqualTo("Mario Entrega");
    }

    @Test
    void deletingTheLotteryKeepsTheDeliveries() throws Exception {
        perform(delete("/api/entities/Loteria/{id}", loteria.getId()), managerToken())
                .andExpect(status().isNoContent());

        LotteryBookDelivery saved = stored(reciente);
        assertThat(saved.getLotteryId()).isNull();
        assertThat(saved.getLotteryName()).isEqualTo("Navidad 2026");
        // el talonario se borra con la lotería, la entrega se queda
        assertThat(saved.getBookId()).isNull();
    }
}
