package com.penaelchole.backend.auth.google;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.hamcrest.Matchers.contains;
import static org.hamcrest.Matchers.containsString;
import static org.hamcrest.Matchers.not;
import static org.hamcrest.Matchers.notNullValue;
import static org.hamcrest.Matchers.nullValue;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.context.annotation.Import;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.MediaType;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;

import com.penaelchole.backend.TestcontainersConfiguration;
import com.penaelchole.backend.account.UserAccount;
import com.penaelchole.backend.account.UserAccountRepository;
import com.penaelchole.backend.auth.InvalidCredentialsException;
import com.penaelchole.backend.auth.TokenService;
import com.penaelchole.backend.auth.UserSession;
import com.penaelchole.backend.member.Member;
import com.penaelchole.backend.member.MemberRepository;

/**
 * /api/auth/google (login, solicitudes, vínculo) contra un PostgreSQL real
 * (Testcontainers). Contrato en backend/API.md, sección "Google sign-in".
 *
 * GoogleTokenVerifier es un mock: así no hace falta un ID token real firmado
 * por Google. Cada test dice qué identidad devuelve cada "credential".
 */
@SpringBootTest
@AutoConfigureMockMvc
@Import(TestcontainersConfiguration.class)
class GoogleAuthControllerTest {

    private static final String BASE = "/api/auth/google";

    @Autowired
    MockMvc mockMvc;

    @Autowired
    UserAccountRepository accounts;

    @Autowired
    MemberRepository members;

    @Autowired
    GoogleAuthApplicationRepository applications;

    @Autowired
    PasswordEncoder passwordEncoder;

    @Autowired
    TokenService tokenService;

    @MockitoBean
    GoogleTokenVerifier verifier;

    Member pepe;
    Member ana;

    static final GoogleIdentity PEPE_GOOGLE = new GoogleIdentity("sub-pepe", "pepe@gmail.com", "Pepe G");
    static final GoogleIdentity OTHER_GOOGLE = new GoogleIdentity("sub-otro", "otro@gmail.com", "Otro");

    @BeforeEach
    void setUp() {
        cleanDatabase();
        pepe = members.save(new Member("Pepe Pérez", "cargos", "tesorero"));
        ana = members.save(new Member("Ana García", "socios", null));

        when(verifier.verify("cred-pepe")).thenReturn(PEPE_GOOGLE);
        when(verifier.verify("cred-otro")).thenReturn(OTHER_GOOGLE);
        when(verifier.verify("cred-mala"))
                .thenThrow(new InvalidCredentialsException("No se pudo verificar la cuenta de Google"));
    }

    // Las solicitudes apuntan a member: si se quedaran filas, el
    // members.deleteAll() de otras clases de test fallaría por la FK.
    @AfterEach
    void cleanDatabase() {
        applications.deleteAll();
        accounts.deleteAll();
        members.deleteAll();
    }

    // --- Helpers ---

    private UserAccount account(Member member, String username) {
        return accounts.saveAndFlush(
                new UserAccount(member.getId(), username, passwordEncoder.encode("secreto"), null));
    }

    private UserAccount linkedAccount(Member member, String username, GoogleIdentity google) {
        UserAccount account = new UserAccount(member.getId(), username, passwordEncoder.encode("secreto"), null);
        account.setGoogleSub(google.sub());
        account.setGoogleEmail(google.email());
        return accounts.saveAndFlush(account);
    }

    private GoogleAuthApplication application(Member member, GoogleIdentity google) {
        return applications.saveAndFlush(new GoogleAuthApplication(
                member.getId(), member.getName(), google.email(), google.sub(), google.name()));
    }

    private String tokenFor(Member member) {
        return tokenService.createToken(
                new UserSession(member.getId(), member.getName(), member.getRole(), null, false, null));
    }

    private String adminToken() {
        return tokenService.createToken(
                new UserSession(UserAccount.ADMIN_USERNAME, "Admin", null, null, true, null));
    }

    private static MockHttpServletRequestBuilder auth(MockHttpServletRequestBuilder request, String token) {
        return request.header("Authorization", "Bearer " + token);
    }

    private static MockHttpServletRequestBuilder json(MockHttpServletRequestBuilder request, String body) {
        return request.contentType(MediaType.APPLICATION_JSON).content(body);
    }

    private ResultActions googleLogin(String credential) throws Exception {
        return mockMvc.perform(json(post(BASE), """
                {"credential": "%s"}
                """.formatted(credential)));
    }

    private ResultActions apply(String credential, String memberId) throws Exception {
        String id = memberId == null ? "null" : "\"" + memberId + "\"";
        return mockMvc.perform(json(post(BASE + "/solicitudes"), """
                {"credential": "%s", "integranteId": %s}
                """.formatted(credential, id)));
    }

    // =====================================================================
    // POST /api/auth/google (login)
    // =====================================================================

    @Test
    void loginWithLinkedAccountReturnsTokenAndSession() throws Exception {
        linkedAccount(pepe, "pepe", PEPE_GOOGLE);

        googleLogin("cred-pepe")
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.token").value(notNullValue()))
                .andExpect(jsonPath("$.sesion.integranteId").value(pepe.getId()))
                .andExpect(jsonPath("$.sesion.nombre").value("Pepe Pérez"))
                .andExpect(jsonPath("$.sesion.googleEmail").value("pepe@gmail.com"));
    }

    @Test
    void loginRefreshesGoogleEmail() throws Exception {
        UserAccount account = linkedAccount(pepe, "pepe", PEPE_GOOGLE);
        account.setGoogleEmail("viejo@gmail.com");
        accounts.saveAndFlush(account);

        googleLogin("cred-pepe")
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.sesion.googleEmail").value("pepe@gmail.com"));

        assertThat(accounts.findByMemberId(pepe.getId()).orElseThrow().getGoogleEmail())
                .isEqualTo("pepe@gmail.com");
    }

    @Test
    void loginWithDisabledLinkedAccountReturns403() throws Exception {
        UserAccount account = linkedAccount(pepe, "pepe", PEPE_GOOGLE);
        account.setDisabled(true);
        accounts.saveAndFlush(account);

        googleLogin("cred-pepe")
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.message").value("Tu cuenta está desactivada"));
    }

    @Test
    void loginWithUnlinkedAccountReturnsAvailableMembers() throws Exception {
        // pepe tiene cuenta sin Google, ana no tiene cuenta: los dos salen
        account(pepe, "pepe");
        Member luis = members.save(new Member("Luis", "socios", null));
        linkedAccount(luis, "luis", OTHER_GOOGLE);
        members.save(new Member("Toby", "patitas", null));

        googleLogin("cred-pepe")
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.vinculada").value(false))
                .andExpect(jsonPath("$.email").value("pepe@gmail.com"))
                .andExpect(jsonPath("$.nombre").value("Pepe G"))
                .andExpect(jsonPath("$.solicitud").value(nullValue()))
                .andExpect(jsonPath("$.miembros[*].nombre").value(contains("Ana García", "Pepe Pérez")));
    }

    @Test
    void loginWithUnlinkedAccountReturnsItsApplication() throws Exception {
        application(ana, PEPE_GOOGLE);

        googleLogin("cred-pepe")
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.solicitud.integranteId").value(ana.getId()))
                .andExpect(jsonPath("$.solicitud.estado").value("pendiente"));
    }

    @Test
    void loginWithInvalidCredentialReturns401() throws Exception {
        googleLogin("cred-mala")
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.message").value("No se pudo verificar la cuenta de Google"));
    }

    @Test
    void loginNeverReturnsGoogleSub() throws Exception {
        linkedAccount(pepe, "pepe", PEPE_GOOGLE);

        googleLogin("cred-pepe")
                .andExpect(content().string(not(containsString("sub-pepe"))));
    }

    // =====================================================================
    // POST /api/auth/google/solicitudes
    // =====================================================================

    @Test
    void applyCreatesPendingApplication() throws Exception {
        apply("cred-pepe", pepe.getId())
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.id").value(notNullValue()))
                .andExpect(jsonPath("$.integranteId").value(pepe.getId()))
                .andExpect(jsonPath("$.integranteNombre").value("Pepe Pérez"))
                .andExpect(jsonPath("$.email").value("pepe@gmail.com"))
                .andExpect(jsonPath("$.nombreGoogle").value("Pepe G"))
                .andExpect(jsonPath("$.estado").value("pendiente"))
                .andExpect(jsonPath("$.created_date").value(notNullValue()))
                .andExpect(content().string(not(containsString("sub-pepe"))));

        assertThat(applications.findByGoogleSub("sub-pepe")).isPresent();
    }

    @Test
    void applyWorksForMemberWithoutAccount() throws Exception {
        // ana no tiene SesionUsuario: se le crea al aprobar
        apply("cred-pepe", ana.getId())
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.integranteId").value(ana.getId()));
    }

    @Test
    void applyWorksForMemberWithAccountWithoutGoogle() throws Exception {
        account(pepe, "pepe");

        apply("cred-pepe", pepe.getId()).andExpect(status().isCreated());
    }

    @Test
    void applyAgainReplacesPreviousApplicationWithNewMember() throws Exception {
        apply("cred-pepe", pepe.getId()).andExpect(status().isCreated());

        // Se equivocó de integrante y vuelve a pedirlo
        apply("cred-pepe", ana.getId())
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.integranteId").value(ana.getId()))
                .andExpect(jsonPath("$.integranteNombre").value("Ana García"));

        assertThat(applications.findAll()).hasSize(1);
        assertThat(applications.findByGoogleSub("sub-pepe").orElseThrow().getMemberId()).isEqualTo(ana.getId());
    }

    @Test
    void applyAgainAfterDenialIsPendingAgain() throws Exception {
        GoogleAuthApplication denied = application(pepe, PEPE_GOOGLE);
        denied.setState(GoogleAuthApplicationState.DENIED);
        applications.saveAndFlush(denied);

        apply("cred-pepe", pepe.getId())
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.estado").value("pendiente"));

        assertThat(applications.findAll()).hasSize(1);
    }

    @Test
    void applyWithAlreadyLinkedGoogleReturns409() throws Exception {
        linkedAccount(ana, "ana", PEPE_GOOGLE);

        apply("cred-pepe", pepe.getId())
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.message").value("Esa cuenta de Google ya está vinculada a otro miembro"));
    }

    @Test
    void applyForMemberWhoAlreadyHasGoogleReturns409() throws Exception {
        linkedAccount(pepe, "pepe", OTHER_GOOGLE);

        apply("cred-pepe", pepe.getId())
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.message").value("Ese miembro ya tiene una cuenta de Google vinculada"));
    }

    @Test
    void applyForUnknownMemberReturns400() throws Exception {
        apply("cred-pepe", "no-existe").andExpect(status().isBadRequest());
    }

    @Test
    void applyWithoutMemberReturns400() throws Exception {
        apply("cred-pepe", null).andExpect(status().isBadRequest());
    }

    @Test
    void applyForPatitasReturns400() throws Exception {
        Member toby = members.save(new Member("Toby", "patitas", null));

        apply("cred-pepe", toby.getId()).andExpect(status().isBadRequest());
    }

    @Test
    void applyWithInvalidCredentialReturns401() throws Exception {
        apply("cred-mala", pepe.getId()).andExpect(status().isUnauthorized());

        assertThat(applications.findAll()).isEmpty();
    }

    // =====================================================================
    // GET /api/auth/google/solicitudes (admins)
    // =====================================================================

    @Test
    void listReturnsPendingApplicationsOldestFirst() throws Exception {
        application(pepe, PEPE_GOOGLE);
        application(ana, OTHER_GOOGLE);
        Member luis = members.save(new Member("Luis", "socios", null));
        GoogleAuthApplication denied = application(luis,
                new GoogleIdentity("sub-luis", "luis@gmail.com", "Luis"));
        denied.setState(GoogleAuthApplicationState.DENIED);
        applications.saveAndFlush(denied);

        mockMvc.perform(auth(get(BASE + "/solicitudes"), adminToken()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[*].integranteNombre").value(contains("Pepe Pérez", "Ana García")));
    }

    @Test
    void listIsAllowedForPresidente() throws Exception {
        Member presi = members.save(new Member("Presi", "cargos", "presidente"));

        mockMvc.perform(auth(get(BASE + "/solicitudes"), tokenFor(presi)))
                .andExpect(status().isOk());
    }

    @Test
    void listForNonAdminReturns403() throws Exception {
        mockMvc.perform(auth(get(BASE + "/solicitudes"), tokenFor(pepe)))
                .andExpect(status().isForbidden());
    }

    @Test
    void listWithoutTokenReturns401() throws Exception {
        mockMvc.perform(get(BASE + "/solicitudes"))
                .andExpect(status().isUnauthorized());
    }

    // =====================================================================
    // POST /api/auth/google/solicitudes/{id}/aprobar (admins)
    // =====================================================================

    private ResultActions approve(String id, String token) throws Exception {
        return mockMvc.perform(auth(post(BASE + "/solicitudes/" + id + "/aprobar"), token));
    }

    @Test
    void approveLinksExistingAccountAndDeletesApplication() throws Exception {
        account(pepe, "pepe");
        GoogleAuthApplication app = application(pepe, PEPE_GOOGLE);

        approve(app.getId(), adminToken()).andExpect(status().isNoContent());

        UserAccount account = accounts.findByMemberId(pepe.getId()).orElseThrow();
        assertThat(account.getGoogleSub()).isEqualTo("sub-pepe");
        assertThat(account.getGoogleEmail()).isEqualTo("pepe@gmail.com");
        assertThat(account.getUsername()).isEqualTo("pepe");
        assertThat(applications.findAll()).isEmpty();
    }

    @Test
    void approveCreatesAccountWithoutPasswordWhenMemberHasNone() throws Exception {
        GoogleAuthApplication app = application(ana, PEPE_GOOGLE);

        approve(app.getId(), adminToken()).andExpect(status().isNoContent());

        UserAccount account = accounts.findByMemberId(ana.getId()).orElseThrow();
        assertThat(account.getUsername()).isEqualTo("pepe@gmail.com");
        assertThat(account.getPasswordHash()).isNull();
        assertThat(account.getGoogleSub()).isEqualTo("sub-pepe");
    }

    @Test
    void approvedMemberCanLoginWithGoogle() throws Exception {
        GoogleAuthApplication app = application(ana, PEPE_GOOGLE);
        approve(app.getId(), adminToken()).andExpect(status().isNoContent());

        googleLogin("cred-pepe")
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.sesion.integranteId").value(ana.getId()));
    }

    @Test
    void approveWhenGoogleWasLinkedMeanwhileReturns409() throws Exception {
        GoogleAuthApplication app = application(pepe, PEPE_GOOGLE);
        linkedAccount(ana, "ana", PEPE_GOOGLE);

        approve(app.getId(), adminToken()).andExpect(status().isConflict());

        assertThat(applications.findById(app.getId())).isPresent();
    }

    @Test
    void approveWhenMemberGotGoogleMeanwhileReturns409() throws Exception {
        GoogleAuthApplication app = application(pepe, PEPE_GOOGLE);
        linkedAccount(pepe, "pepe", OTHER_GOOGLE);

        approve(app.getId(), adminToken()).andExpect(status().isConflict());

        assertThat(accounts.findByMemberId(pepe.getId()).orElseThrow().getGoogleSub()).isEqualTo("sub-otro");
    }

    @Test
    void approveWhenUsernameIsTakenReturns409() throws Exception {
        // ana no tiene cuenta y su email ya es el usuario de otra cuenta
        account(pepe, "PEPE@gmail.com");
        GoogleAuthApplication app = application(ana, PEPE_GOOGLE);

        approve(app.getId(), adminToken()).andExpect(status().isConflict());

        assertThat(accounts.findByMemberId(ana.getId())).isEmpty();
    }

    @Test
    void approveDeniedApplicationReturns409() throws Exception {
        GoogleAuthApplication app = application(pepe, PEPE_GOOGLE);
        app.setState(GoogleAuthApplicationState.DENIED);
        applications.saveAndFlush(app);

        approve(app.getId(), adminToken()).andExpect(status().isConflict());
    }

    @Test
    void approveUnknownApplicationReturns404() throws Exception {
        approve("no-existe", adminToken()).andExpect(status().isNotFound());
    }

    @Test
    void approveForNonAdminReturns403() throws Exception {
        GoogleAuthApplication app = application(ana, PEPE_GOOGLE);

        approve(app.getId(), tokenFor(pepe)).andExpect(status().isForbidden());

        assertThat(accounts.findByMemberId(ana.getId())).isEmpty();
    }

    // =====================================================================
    // POST /api/auth/google/solicitudes/{id}/rechazar (admins)
    // =====================================================================

    private ResultActions deny(String id, String token) throws Exception {
        return mockMvc.perform(auth(post(BASE + "/solicitudes/" + id + "/rechazar"), token));
    }

    @Test
    void denyMarksApplicationAsDenied() throws Exception {
        GoogleAuthApplication app = application(pepe, PEPE_GOOGLE);

        deny(app.getId(), adminToken()).andExpect(status().isNoContent());

        assertThat(applications.findById(app.getId()).orElseThrow().getState())
                .isEqualTo(GoogleAuthApplicationState.DENIED);
    }

    @Test
    void deniedApplicationIsShownAsRechazada() throws Exception {
        GoogleAuthApplication app = application(pepe, PEPE_GOOGLE);
        deny(app.getId(), adminToken()).andExpect(status().isNoContent());

        googleLogin("cred-pepe")
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.solicitud.estado").value("rechazada"));
    }

    @Test
    void denyUnknownApplicationReturns404() throws Exception {
        deny("no-existe", adminToken()).andExpect(status().isNotFound());
    }

    @Test
    void denyForNonAdminReturns403() throws Exception {
        GoogleAuthApplication app = application(pepe, PEPE_GOOGLE);

        deny(app.getId(), tokenFor(pepe)).andExpect(status().isForbidden());

        assertThat(applications.findById(app.getId()).orElseThrow().getState())
                .isEqualTo(GoogleAuthApplicationState.PENDING);
    }

    // =====================================================================
    // POST /api/auth/google/vinculo
    // =====================================================================

    private ResultActions link(String credential, String token) throws Exception {
        return mockMvc.perform(auth(json(post(BASE + "/vinculo"), """
                {"credential": "%s"}
                """.formatted(credential)), token));
    }

    @Test
    void linkReturnsUpdatedSession() throws Exception {
        account(pepe, "pepe");

        link("cred-pepe", tokenFor(pepe))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.integranteId").value(pepe.getId()))
                .andExpect(jsonPath("$.googleEmail").value("pepe@gmail.com"))
                .andExpect(content().string(not(containsString("sub-pepe"))));

        assertThat(accounts.findByMemberId(pepe.getId()).orElseThrow().getGoogleSub()).isEqualTo("sub-pepe");
    }

    @Test
    void linkDeletesPendingApplicationOfThatGoogle() throws Exception {
        account(pepe, "pepe");
        application(ana, PEPE_GOOGLE);

        link("cred-pepe", tokenFor(pepe)).andExpect(status().isOk());

        assertThat(applications.findAll()).isEmpty();
    }

    @Test
    void linkSameGoogleTwiceIsOk() throws Exception {
        linkedAccount(pepe, "pepe", PEPE_GOOGLE);

        link("cred-pepe", tokenFor(pepe))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.googleEmail").value("pepe@gmail.com"));
    }

    @Test
    void linkGoogleOfAnotherMemberReturns409() throws Exception {
        account(pepe, "pepe");
        linkedAccount(ana, "ana", PEPE_GOOGLE);

        link("cred-pepe", tokenFor(pepe))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.message").value("Esa cuenta de Google ya está vinculada a otro miembro"));
    }

    @Test
    void linkAsAdminReturns400() throws Exception {
        link("cred-pepe", adminToken()).andExpect(status().isBadRequest());
    }

    @Test
    void linkWithInvalidCredentialReturns401() throws Exception {
        account(pepe, "pepe");

        link("cred-mala", tokenFor(pepe)).andExpect(status().isUnauthorized());
    }

    @Test
    void linkWithoutTokenReturns401() throws Exception {
        mockMvc.perform(json(post(BASE + "/vinculo"), """
                {"credential": "cred-pepe"}
                """))
                .andExpect(status().isUnauthorized());
    }

    // =====================================================================
    // DELETE /api/auth/google/vinculo
    // =====================================================================

    @Test
    void unlinkOwnGoogleReturnsSessionWithoutGoogle() throws Exception {
        linkedAccount(pepe, "pepe", PEPE_GOOGLE);

        mockMvc.perform(auth(delete(BASE + "/vinculo"), tokenFor(pepe)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.integranteId").value(pepe.getId()))
                .andExpect(jsonPath("$.googleEmail").value(nullValue()));

        UserAccount account = accounts.findByMemberId(pepe.getId()).orElseThrow();
        assertThat(account.getGoogleSub()).isNull();
        assertThat(account.getGoogleEmail()).isNull();
    }

    @Test
    void unlinkOwnGoogleWithoutPasswordReturns409() throws Exception {
        // Cuenta creada al aprobar una solicitud: sin Google no podría entrar
        UserAccount account = new UserAccount(pepe.getId(), "pepe@gmail.com", null);
        account.setGoogleSub(PEPE_GOOGLE.sub());
        account.setGoogleEmail(PEPE_GOOGLE.email());
        accounts.saveAndFlush(account);

        mockMvc.perform(auth(delete(BASE + "/vinculo"), tokenFor(pepe)))
                .andExpect(status().isConflict());

        assertThat(accounts.findByMemberId(pepe.getId()).orElseThrow().getGoogleSub()).isEqualTo("sub-pepe");
    }

    @Test
    void unlinkAsAdminReturns400() throws Exception {
        mockMvc.perform(auth(delete(BASE + "/vinculo"), adminToken()))
                .andExpect(status().isBadRequest());
    }

    @Test
    void unlinkWithoutTokenReturns401() throws Exception {
        mockMvc.perform(delete(BASE + "/vinculo"))
                .andExpect(status().isUnauthorized());
    }

    // =====================================================================
    // DELETE /api/auth/google/vinculo/{integranteId} (admins)
    // =====================================================================

    @Test
    void adminUnlinksMemberGoogle() throws Exception {
        linkedAccount(pepe, "pepe", PEPE_GOOGLE);

        mockMvc.perform(auth(delete(BASE + "/vinculo/" + pepe.getId()), adminToken()))
                .andExpect(status().isNoContent());

        UserAccount account = accounts.findByMemberId(pepe.getId()).orElseThrow();
        assertThat(account.getGoogleSub()).isNull();
        assertThat(account.getGoogleEmail()).isNull();
    }

    @Test
    void adminUnlinkMemberWithoutGoogleReturns404() throws Exception {
        account(pepe, "pepe");

        mockMvc.perform(auth(delete(BASE + "/vinculo/" + pepe.getId()), adminToken()))
                .andExpect(status().isNotFound());
    }

    @Test
    void adminUnlinkMemberWithoutAccountReturns404() throws Exception {
        mockMvc.perform(auth(delete(BASE + "/vinculo/" + ana.getId()), adminToken()))
                .andExpect(status().isNotFound());
    }

    @Test
    void unlinkOtherMemberAsNonAdminReturns403() throws Exception {
        linkedAccount(ana, "ana", PEPE_GOOGLE);

        mockMvc.perform(auth(delete(BASE + "/vinculo/" + ana.getId()), tokenFor(pepe)))
                .andExpect(status().isForbidden());

        assertThat(accounts.findByMemberId(ana.getId()).orElseThrow().getGoogleSub()).isEqualTo("sub-pepe");
    }

    // =====================================================================
    // Base de datos
    // =====================================================================

    @Test
    void googleSubIsUniqueAcrossAccounts() {
        linkedAccount(pepe, "pepe", PEPE_GOOGLE);

        assertThatThrownBy(() -> linkedAccount(ana, "ana", PEPE_GOOGLE))
                .isInstanceOf(DataIntegrityViolationException.class);
    }

    @Test
    void applicationsListHasOneEntryPerGoogleAccount() throws Exception {
        apply("cred-pepe", pepe.getId()).andExpect(status().isCreated());
        apply("cred-otro", ana.getId()).andExpect(status().isCreated());

        assertThat(applications.findAll()).extracting(GoogleAuthApplication::getGoogleSub)
                .containsExactlyInAnyOrder("sub-pepe", "sub-otro");
        assertThat(applications.findAll()).hasSize(2);
    }
}
