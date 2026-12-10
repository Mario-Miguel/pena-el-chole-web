package com.penaelchole.backend.recordedpayment;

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
import com.penaelchole.backend.member.Member;
import com.penaelchole.backend.member.MemberRepository;

/**
 * /api/entities/PagoRegistrado. CuentasPanelFixed.jsx y
 * CuentasExternasPanel.jsx crean { persona, importe, registrado_por }, donde
 * persona es el nombre del comprador: un integrante o alguien de fuera de la
 * peña. Se lee con list() y list("-created_date", 500) y se borra de uno en uno.
 * Gestionar: admin/presidente/vicepresidente y tesorero.
 */
@SpringBootTest
@AutoConfigureMockMvc
@Import(TestcontainersConfiguration.class)
class RecordedPaymentControllerTest {

    private static final String URL = "/api/entities/PagoRegistrado";

    @Autowired
    MockMvc mockMvc;

    @Autowired
    RecordedPaymentRepository repository;

    @Autowired
    MemberRepository memberRepository;

    @Autowired
    TokenService tokenService;

    Member mario;
    Member tesorera;
    RecordedPayment pagoMario;
    RecordedPayment pagoExterno;

    @BeforeEach
    void setUp() {
        repository.deleteAll();
        mario = memberRepository.saveAndFlush(new Member("Mario Pagador", "socios", null));
        tesorera = memberRepository.saveAndFlush(new Member("Lucía Tesorera", "cargos", "tesorero"));
        pagoMario = repository.saveAndFlush(new RecordedPayment(new BigDecimal("20.00"), "Mario Pagador",
                mario.getId(), "Lucía Tesorera", tesorera.getId()));
        pagoExterno = repository.saveAndFlush(new RecordedPayment(new BigDecimal("7.50"), "Bar Manolo",
                null, "Lucía Tesorera", tesorera.getId()));
    }

    @AfterEach
    void cleanUp() {
        repository.deleteAll();
        memberRepository.deleteById(mario.getId());
        memberRepository.deleteById(tesorera.getId());
    }

    private String token(String memberId, String cargo, boolean admin) {
        return tokenService.createToken(new UserSession(memberId, "Alguien", cargo, null, admin, null));
    }

    private String treasurerToken() {
        return token(tesorera.getId(), "tesorero", false);
    }

    private String adminToken() {
        return token("__admin__", null, true);
    }

    private String userToken() {
        return token(mario.getId(), null, false);
    }

    private ResultActions perform(MockHttpServletRequestBuilder request, String token) throws Exception {
        return mockMvc.perform(request.header("Authorization", "Bearer " + token));
    }

    private ResultActions postJson(String url, String json, String token) throws Exception {
        return perform(post(url).contentType(MediaType.APPLICATION_JSON).content(json), token);
    }

    private ResultActions patchPago(String id, String json, String token) throws Exception {
        return perform(patch(URL + "/{id}", id).contentType(MediaType.APPLICATION_JSON).content(json), token);
    }

    private RecordedPayment stored(RecordedPayment p) {
        return repository.findById(p.getId()).orElseThrow();
    }

    @Test
    void withoutTokenReturns401() throws Exception {
        mockMvc.perform(get(URL)).andExpect(status().isUnauthorized());
    }

    @Test
    void getReturnsSpanishKeys() throws Exception {
        perform(get(URL + "/{id}", pagoMario.getId()), userToken())
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.importe").value(20.0))
                .andExpect(jsonPath("$.persona").value("Mario Pagador"))
                .andExpect(jsonPath("$.integrante_id").value(mario.getId()))
                .andExpect(jsonPath("$.registrado_por").value("Lucía Tesorera"))
                .andExpect(jsonPath("$.registrado_por_id").value(tesorera.getId()))
                .andExpect(jsonPath("$.created_date").value(notNullValue()))
                .andExpect(jsonPath("$.recordedBy").doesNotExist());
    }

    @Test
    void getMissingReturns404() throws Exception {
        perform(get(URL + "/{id}", "no-existe"), userToken()).andExpect(status().isNotFound());
    }

    @Test
    void listSortedByCreatedDateDesc() throws Exception {
        perform(get(URL).param("sort", "-created_date").param("limit", "500"), userToken())
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[*].id").value(contains(pagoExterno.getId(), pagoMario.getId())));
    }

    @Test
    void createForMemberLinksByName() throws Exception {
        postJson(URL, """
                {"persona": "mario pagador", "importe": 15, "registrado_por": "Alguien"}
                """, treasurerToken())
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.id").value(notNullValue()))
                .andExpect(jsonPath("$.persona").value("mario pagador"))
                .andExpect(jsonPath("$.integrante_id").value(mario.getId()))
                // quien lo apunta sale del token, no de registrado_por
                .andExpect(jsonPath("$.registrado_por").value("Lucía Tesorera"))
                .andExpect(jsonPath("$.registrado_por_id").value(tesorera.getId()));
        assertThat(repository.count()).isEqualTo(3);
    }

    @Test
    void createForExternalHasNoMember() throws Exception {
        postJson(URL, """
                {"persona": "Ferretería López", "importe": 12.40, "registrado_por": "Lucía Tesorera"}
                """, treasurerToken())
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.persona").value("Ferretería López"))
                .andExpect(jsonPath("$.integrante_id").doesNotExist());
    }

    @Test
    void createWithMemberIdFillsTheName() throws Exception {
        postJson(URL, "{\"integrante_id\": \"%s\", \"importe\": 5}".formatted(mario.getId()), treasurerToken())
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.persona").value("Mario Pagador"))
                .andExpect(jsonPath("$.integrante_id").value(mario.getId()));
    }

    @Test
    void createWithUnknownMemberIdReturns409() throws Exception {
        postJson(URL, "{\"integrante_id\": \"no-existe\", \"persona\": \"Nadie\", \"importe\": 5}", treasurerToken())
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.message").value("Ese integrante no existe"));
        assertThat(repository.count()).isEqualTo(2);
    }

    @Test
    void repeatedNameIsNotLinked() throws Exception {
        Member otroMario = memberRepository.saveAndFlush(new Member("Mario Pagador", "socios", null));
        try {
            postJson(URL, "{\"persona\": \"Mario Pagador\", \"importe\": 5}", treasurerToken())
                    .andExpect(status().isCreated())
                    .andExpect(jsonPath("$.integrante_id").doesNotExist());
        } finally {
            repository.deleteAll();
            memberRepository.deleteById(otroMario.getId());
        }
    }

    @Test
    void adminRecordsWithoutRecorderMember() throws Exception {
        postJson(URL, "{\"persona\": \"Mario Pagador\", \"importe\": 5, \"registrado_por\": \"Admin\"}", adminToken())
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.registrado_por").value("Admin"))
                .andExpect(jsonPath("$.registrado_por_id").doesNotExist());
    }

    @Test
    void createWithoutPersonReturns400() throws Exception {
        postJson(URL, "{\"persona\": \" \", \"importe\": 5}", treasurerToken())
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message").value("La persona no puede estar vacía"));
        assertThat(repository.count()).isEqualTo(2);
    }

    @Test
    void createWithZeroAmountReturns400() throws Exception {
        postJson(URL, "{\"persona\": \"Mario Pagador\", \"importe\": 0}", treasurerToken())
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message").value("El importe tiene que ser mayor que 0"));
    }

    @Test
    void regularUserCannotCreate() throws Exception {
        postJson(URL, "{\"persona\": \"Mario Pagador\", \"importe\": 5}", userToken())
                .andExpect(status().isForbidden());
        assertThat(repository.count()).isEqualTo(2);
    }

    @Test
    void treasurerCorrectsTheAmount() throws Exception {
        patchPago(pagoMario.getId(), "{\"importe\": 25}", treasurerToken())
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.importe").value(25));

        RecordedPayment saved = stored(pagoMario);
        assertThat(saved.getAmount()).isEqualByComparingTo("25");
        assertThat(saved.getMemberId()).isEqualTo(mario.getId());
    }

    @Test
    void personCannotChange() throws Exception {
        patchPago(pagoMario.getId(), "{\"persona\": \"Otro\"}", treasurerToken())
                .andExpect(status().isBadRequest());
        assertThat(stored(pagoMario).getPerson()).isEqualTo("Mario Pagador");
    }

    @Test
    void recorderCannotChange() throws Exception {
        patchPago(pagoMario.getId(), "{\"registrado_por_id\": \"%s\"}".formatted(mario.getId()), treasurerToken())
                .andExpect(status().isBadRequest());
        assertThat(stored(pagoMario).getRecordedById()).isEqualTo(tesorera.getId());
    }

    @Test
    void treasurerDeletesIt() throws Exception {
        perform(delete(URL + "/{id}", pagoExterno.getId()), treasurerToken())
                .andExpect(status().isNoContent());
        assertThat(repository.existsById(pagoExterno.getId())).isFalse();
    }

    @Test
    void regularUserCannotDelete() throws Exception {
        perform(delete(URL + "/{id}", pagoExterno.getId()), userToken())
                .andExpect(status().isForbidden());
        assertThat(repository.existsById(pagoExterno.getId())).isTrue();
    }

    @Test
    void treasurerCannotDeleteMany() throws Exception {
        postJson(URL + "/delete-many", "{\"ids\": [\"%s\"]}".formatted(pagoExterno.getId()), treasurerToken())
                .andExpect(status().isForbidden());
        assertThat(repository.existsById(pagoExterno.getId())).isTrue();
    }

    @Test
    void deletingTheMemberKeepsThePayment() throws Exception {
        perform(delete("/api/entities/Integrante/{id}", mario.getId()), token("socio-1", "presidente", false))
                .andExpect(status().isNoContent());

        RecordedPayment saved = stored(pagoMario);
        assertThat(saved.getMemberId()).isNull();
        assertThat(saved.getPerson()).isEqualTo("Mario Pagador");
        assertThat(saved.getAmount()).isEqualByComparingTo("20.00");
    }

    @Test
    void deletingTheRecorderKeepsThePayment() throws Exception {
        perform(delete("/api/entities/Integrante/{id}", tesorera.getId()), token("socio-1", "presidente", false))
                .andExpect(status().isNoContent());

        RecordedPayment saved = stored(pagoMario);
        assertThat(saved.getRecordedById()).isNull();
        assertThat(saved.getRecordedBy()).isEqualTo("Lucía Tesorera");
    }
}
