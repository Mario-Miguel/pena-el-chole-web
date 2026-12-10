package com.penaelchole.backend.lotterybook;

import static org.assertj.core.api.Assertions.assertThat;
import static org.hamcrest.Matchers.contains;
import static org.hamcrest.Matchers.notNullValue;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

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
import com.penaelchole.backend.member.Member;
import com.penaelchole.backend.member.MemberRepository;

/**
 * /api/entities/TalonarioLoteria. Loteria.jsx crea
 * { loteria_id, integrante_id, integrante_nombre, numeros_inicio, numeros_fin,
 *   cantidad_asignada, cantidad_vendida } con los números como número (701),
 * hace PATCH de cantidad_vendida, entregado, numeros_*, cantidad_devuelta y
 * devuelto, y borra de uno en uno. Lee con list() y list("-created_date").
 * Gestionar: admin/presidente/vicepresidente, secretario, tesorero y vocal.
 * Cada integrante puede cambiar cantidad_vendida de sus propios talonarios.
 */
@SpringBootTest
@AutoConfigureMockMvc
@Import(TestcontainersConfiguration.class)
class LotteryBookControllerTest {

    private static final String URL = "/api/entities/TalonarioLoteria";

    @Autowired
    MockMvc mockMvc;

    @Autowired
    LotteryBookRepository repository;

    @Autowired
    MemberRepository memberRepository;

    @Autowired
    LotteryRepository lotteryRepository;

    @Autowired
    TokenService tokenService;

    Lottery loteria;
    Member mario;
    LotteryBook primero;
    LotteryBook segundo;

    @BeforeEach
    void setUp() {
        repository.deleteAll();
        mario = memberRepository.saveAndFlush(new Member("Mario Talonario", "socios", null));
        loteria = lotteryRepository.saveAndFlush(new Lottery("Navidad 2026", null, null, null, null, null, null, null, null));
        primero = repository.saveAndFlush(new LotteryBook(loteria.getId(), mario.getId(), "Mario Talonario",
                "701", "720", 20, 5, 0, false, false));
        segundo = repository.saveAndFlush(new LotteryBook(loteria.getId(), mario.getId(), "Mario Talonario",
                "721", "740", 20, null, null, false, false));
    }

    @AfterEach
    void cleanUp() {
        repository.deleteAll();
        memberRepository.deleteById(mario.getId());
        lotteryRepository.deleteById(loteria.getId());
    }

    private String token(String memberId, String cargo) {
        return tokenService.createToken(new UserSession(memberId, "Alguien", cargo, null, false, null));
    }

    private String managerToken() {
        return token("socio-1", "vocal");
    }

    private String userToken() {
        return token("socio-1", null);
    }

    private String ownerToken() {
        return token(mario.getId(), null);
    }

    private ResultActions perform(MockHttpServletRequestBuilder request, String token) throws Exception {
        return mockMvc.perform(request.header("Authorization", "Bearer " + token));
    }

    // Los JSON de los tests usan "loteria-1" como id de la lotería del setUp
    private ResultActions postJson(String url, String json, String token) throws Exception {
        String body = json.replace("loteria-1", loteria.getId());
        return perform(post(url).contentType(MediaType.APPLICATION_JSON).content(body), token);
    }

    private ResultActions patchTalonario(String id, String json, String token) throws Exception {
        return perform(patch(URL + "/{id}", id).contentType(MediaType.APPLICATION_JSON).content(json), token);
    }

    private LotteryBook stored(LotteryBook b) {
        return repository.findById(b.getId()).orElseThrow();
    }

    @Test
    void withoutTokenReturns401() throws Exception {
        mockMvc.perform(get(URL)).andExpect(status().isUnauthorized());
    }

    @Test
    void getReturnsSpanishKeys() throws Exception {
        perform(get(URL + "/{id}", primero.getId()), userToken())
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.loteria_id").value(loteria.getId()))
                .andExpect(jsonPath("$.integrante_id").value(mario.getId()))
                .andExpect(jsonPath("$.integrante_nombre").value("Mario Talonario"))
                .andExpect(jsonPath("$.numeros_inicio").value("701"))
                .andExpect(jsonPath("$.numeros_fin").value("720"))
                .andExpect(jsonPath("$.cantidad_asignada").value(20))
                .andExpect(jsonPath("$.cantidad_vendida").value(5))
                .andExpect(jsonPath("$.cantidad_devuelta").value(0))
                .andExpect(jsonPath("$.entregado").value(false))
                .andExpect(jsonPath("$.devuelto").value(false))
                .andExpect(jsonPath("$.created_date").value(notNullValue()))
                .andExpect(jsonPath("$.soldQuantity").doesNotExist());
    }

    @Test
    void missingQuantitiesStartAtZero() throws Exception {
        perform(get(URL + "/{id}", segundo.getId()), userToken())
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.cantidad_vendida").value(0))
                .andExpect(jsonPath("$.cantidad_devuelta").value(0));
    }

    @Test
    void getMissingReturns404() throws Exception {
        perform(get(URL + "/{id}", "no-existe"), userToken()).andExpect(status().isNotFound());
    }

    @Test
    void listSortedByCreatedDateDesc() throws Exception {
        perform(get(URL).param("sort", "-created_date").param("limit", "500"), userToken())
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[*].id").value(contains(segundo.getId(), primero.getId())));
    }

    @Test
    void createLikeConfigTalonariosWithNumbersAsJsonNumbers() throws Exception {
        postJson(URL, """
                {"loteria_id": "loteria-1", "integrante_id": "%s", "integrante_nombre": "Mario Talonario",
                 "numeros_inicio": 741, "numeros_fin": 760, "cantidad_asignada": 20, "cantidad_vendida": 0}
                """.formatted(mario.getId()), managerToken())
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.id").value(notNullValue()))
                .andExpect(jsonPath("$.numeros_inicio").value("741"))
                .andExpect(jsonPath("$.numeros_fin").value("760"))
                .andExpect(jsonPath("$.entregado").value(false));
        assertThat(repository.count()).isEqualTo(3);
    }

    @Test
    void createKeepsLeadingZerosWhenSentAsText() throws Exception {
        postJson(URL, """
                {"loteria_id": "loteria-1", "integrante_id": "%s", "numeros_inicio": "00701",
                 "numeros_fin": "00720", "cantidad_asignada": 20}
                """.formatted(mario.getId()), managerToken())
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.numeros_inicio").value("00701"))
                .andExpect(jsonPath("$.cantidad_vendida").value(0));
    }

    @Test
    void createWithoutLoteriaReturns400() throws Exception {
        postJson(URL, "{\"integrante_id\": \"%s\"}".formatted(mario.getId()), managerToken())
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message").value("La lotería no puede estar vacía"));
        assertThat(repository.count()).isEqualTo(2);
    }

    @Test
    void createWithUnknownLotteryReturns409() throws Exception {
        postJson(URL, "{\"loteria_id\": \"no-existe\", \"integrante_id\": \"%s\"}".formatted(mario.getId()),
                managerToken())
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.message").value("Esa lotería no existe"));
        assertThat(repository.count()).isEqualTo(2);
    }

    @Test
    void createWithUnknownIntegranteReturns409() throws Exception {
        postJson(URL, "{\"loteria_id\": \"loteria-1\", \"integrante_id\": \"no-existe\"}", managerToken())
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.message").value("Ese integrante no existe"));
    }

    @Test
    void regularUserCannotCreate() throws Exception {
        postJson(URL, "{\"loteria_id\": \"loteria-1\", \"integrante_id\": \"%s\"}".formatted(mario.getId()),
                userToken())
                .andExpect(status().isForbidden());
        assertThat(repository.count()).isEqualTo(2);
    }

    @Test
    void managerMarksAsDelivered() throws Exception {
        patchTalonario(primero.getId(), "{\"entregado\": true}", managerToken())
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.entregado").value(true));

        LotteryBook saved = stored(primero);
        assertThat(saved.isDelivered()).isTrue();
        // no venían en el JSON: no cambian
        assertThat(saved.getSoldQuantity()).isEqualTo(5);
        assertThat(saved.getFirstNumber()).isEqualTo("701");
    }

    @Test
    void managerChangesNumbersSentAsJsonNumbers() throws Exception {
        patchTalonario(primero.getId(), "{\"numeros_inicio\": 801, \"numeros_fin\": 830, \"cantidad_asignada\": 30}",
                managerToken())
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.numeros_inicio").value("801"));

        LotteryBook saved = stored(primero);
        assertThat(saved.getFirstNumber()).isEqualTo("801");
        assertThat(saved.getLastNumber()).isEqualTo("830");
        assertThat(saved.getAssignedQuantity()).isEqualTo(30);
    }

    @Test
    void managerRegistersReturn() throws Exception {
        patchTalonario(primero.getId(), "{\"cantidad_devuelta\": 3, \"devuelto\": true}", managerToken())
                .andExpect(status().isOk());

        LotteryBook saved = stored(primero);
        assertThat(saved.getReturnedQuantity()).isEqualTo(3);
        assertThat(saved.isReturned()).isTrue();
    }

    @Test
    void negativeQuantityReturns400() throws Exception {
        patchTalonario(primero.getId(), "{\"cantidad_vendida\": -1}", managerToken())
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message").value("La cantidad vendida no puede estar vacía ni ser negativa"));
        assertThat(stored(primero).getSoldQuantity()).isEqualTo(5);
    }

    @Test
    void changingTheLotteryReturns400() throws Exception {
        patchTalonario(primero.getId(), "{\"loteria_id\": \"otra\"}", managerToken())
                .andExpect(status().isBadRequest());
        assertThat(stored(primero).getLotteryId()).isEqualTo(loteria.getId());
    }

    @Test
    void ownerUpdatesSoldLikeMisTalonarios() throws Exception {
        patchTalonario(primero.getId(), "{\"cantidad_vendida\": 12}", ownerToken())
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.cantidad_vendida").value(12));
        assertThat(stored(primero).getSoldQuantity()).isEqualTo(12);
    }

    @Test
    void ownerCannotChangeOtherFields() throws Exception {
        patchTalonario(primero.getId(), "{\"cantidad_vendida\": 12, \"entregado\": true}", ownerToken())
                .andExpect(status().isForbidden());
        LotteryBook saved = stored(primero);
        assertThat(saved.getSoldQuantity()).isEqualTo(5);
        assertThat(saved.isDelivered()).isFalse();
    }

    @Test
    void otherUserCannotUpdateSold() throws Exception {
        patchTalonario(primero.getId(), "{\"cantidad_vendida\": 12}", userToken())
                .andExpect(status().isForbidden());
        assertThat(stored(primero).getSoldQuantity()).isEqualTo(5);
    }

    @Test
    void managerDeletesIt() throws Exception {
        perform(delete(URL + "/{id}", segundo.getId()), managerToken())
                .andExpect(status().isNoContent());
        assertThat(repository.existsById(segundo.getId())).isFalse();
    }

    @Test
    void regularUserCannotDelete() throws Exception {
        perform(delete(URL + "/{id}", segundo.getId()), ownerToken())
                .andExpect(status().isForbidden());
        assertThat(repository.existsById(segundo.getId())).isTrue();
    }

    @Test
    void managerWithoutAdminCannotDeleteMany() throws Exception {
        postJson(URL + "/delete-many", "{\"ids\": [\"%s\"]}".formatted(segundo.getId()), managerToken())
                .andExpect(status().isForbidden());
        assertThat(repository.existsById(segundo.getId())).isTrue();
    }

    @Test
    void deletingTheMemberKeepsTheBook() throws Exception {
        perform(delete("/api/entities/Integrante/{id}", mario.getId()), token("socio-1", "presidente"))
                .andExpect(status().isNoContent());

        LotteryBook saved = stored(primero);
        assertThat(saved.getMemberId()).isNull();
        assertThat(saved.getMemberName()).isEqualTo("Mario Talonario");
        assertThat(saved.getSoldQuantity()).isEqualTo(5);
    }

    @Test
    void deletingTheLotteryDeletesItsBooks() throws Exception {
        perform(delete("/api/entities/Loteria/{id}", loteria.getId()), managerToken())
                .andExpect(status().isNoContent());
        assertThat(repository.existsById(primero.getId())).isFalse();
        assertThat(repository.existsById(segundo.getId())).isFalse();
    }

    @Test
    void getMemberBookIsNotExternal() throws Exception {
        perform(get(URL + "/{id}", primero.getId()), userToken())
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.externo").value(false))
                .andExpect(jsonPath("$.contacto").doesNotExist());
    }

    @Test
    void managerAssignsBookToExternal() throws Exception {
        postJson(URL, """
                {"loteria_id": "loteria-1", "externo": true, "integrante_nombre": "Bar Manolo",
                 "contacto": "600 123 456", "numeros_inicio": 741, "numeros_fin": 760,
                 "cantidad_asignada": 20, "cantidad_vendida": 0}
                """, managerToken())
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.externo").value(true))
                .andExpect(jsonPath("$.integrante_id").doesNotExist())
                .andExpect(jsonPath("$.integrante_nombre").value("Bar Manolo"))
                .andExpect(jsonPath("$.contacto").value("600 123 456"));
        assertThat(repository.count()).isEqualTo(3);
    }

    @Test
    void externalWithoutNameReturns400() throws Exception {
        postJson(URL, "{\"loteria_id\": \"loteria-1\", \"externo\": true, \"integrante_nombre\": \" \"}",
                managerToken())
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message").value("El nombre del externo no puede estar vacío"));
        assertThat(repository.count()).isEqualTo(2);
    }

    @Test
    void externalWithMemberReturns400() throws Exception {
        postJson(URL, """
                {"loteria_id": "loteria-1", "externo": true, "integrante_id": "%s", "integrante_nombre": "Bar"}
                """.formatted(mario.getId()), managerToken())
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message").value("Un talonario externo no puede tener integrante"));
    }

    @Test
    void memberBookWithoutMemberReturns400() throws Exception {
        postJson(URL, "{\"loteria_id\": \"loteria-1\", \"integrante_nombre\": \"Bar\"}", managerToken())
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message").value("El integrante no puede estar vacío"));
    }

    @Test
    void managerUpdatesExternalNameAndContact() throws Exception {
        LotteryBook bar = repository.saveAndFlush(LotteryBook.forExternal(loteria.getId(), "Bar Manolo", null,
                "741", "760", 20, 0, 0, false, false));

        patchTalonario(bar.getId(), "{\"integrante_nombre\": \"Bar Manolo e Hijos\", \"contacto\": \"600\", \"cantidad_vendida\": 4}",
                managerToken())
                .andExpect(status().isOk());

        LotteryBook saved = stored(bar);
        assertThat(saved.getMemberName()).isEqualTo("Bar Manolo e Hijos");
        assertThat(saved.getContact()).isEqualTo("600");
        assertThat(saved.getSoldQuantity()).isEqualTo(4);
    }

    @Test
    void externalNameCannotBeEmptied() throws Exception {
        LotteryBook bar = repository.saveAndFlush(LotteryBook.forExternal(loteria.getId(), "Bar Manolo", null,
                "741", "760", 20, 0, 0, false, false));

        patchTalonario(bar.getId(), "{\"integrante_nombre\": \"\"}", managerToken())
                .andExpect(status().isBadRequest());
        assertThat(stored(bar).getMemberName()).isEqualTo("Bar Manolo");
    }

    @Test
    void externalFlagCannotChange() throws Exception {
        patchTalonario(primero.getId(), "{\"externo\": true}", managerToken())
                .andExpect(status().isBadRequest());
        assertThat(stored(primero).isExternal()).isFalse();
    }

    @Test
    void regularUserCannotUpdateExternalBook() throws Exception {
        LotteryBook bar = repository.saveAndFlush(LotteryBook.forExternal(loteria.getId(), "Bar Manolo", null,
                "741", "760", 20, 0, 0, false, false));

        patchTalonario(bar.getId(), "{\"cantidad_vendida\": 4}", userToken())
                .andExpect(status().isForbidden());
    }
}
