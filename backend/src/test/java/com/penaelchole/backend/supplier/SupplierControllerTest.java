package com.penaelchole.backend.supplier;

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
import com.penaelchole.backend.supplierdebt.SupplierDebt;
import com.penaelchole.backend.supplierdebt.SupplierDebtRepository;

/**
 * /api/entities/Proveedor. Tickets.jsx crea { nombre, categoria } desde
 * "Tiendas / Proveedores" (y { nombre } desde el modal del ticket), lee con
 * list("nombre") y borra de uno en uno. Crea y modifica cualquiera
 * identificado; borrar y las operaciones masivas, solo ROLE_ADMIN.
 */
@SpringBootTest
@AutoConfigureMockMvc
@Import(TestcontainersConfiguration.class)
class SupplierControllerTest {

    private static final String URL = "/api/entities/Proveedor";

    @Autowired
    MockMvc mockMvc;

    @Autowired
    SupplierRepository repository;

    @Autowired
    SupplierDebtRepository debtRepository;

    @Autowired
    TokenService tokenService;

    Supplier mercadona;
    Supplier ferreteria;

    @BeforeEach
    void setUp() {
        debtRepository.deleteAll();
        repository.deleteAll();
        mercadona = repository.saveAndFlush(new Supplier("Mercadona", "supermercado"));
        ferreteria = repository.saveAndFlush(new Supplier("Ferretería López", "ferreteria"));
    }

    @AfterEach
    void cleanUp() {
        debtRepository.deleteAll();
        repository.deleteAll();
    }

    private String token(String cargo, boolean admin) {
        return tokenService.createToken(new UserSession("socio-1", "Alguien", cargo, null, admin, null));
    }

    private String userToken() {
        return token("secretario", false);
    }

    private String adminToken() {
        return token(null, true);
    }

    private ResultActions perform(MockHttpServletRequestBuilder request, String token) throws Exception {
        return mockMvc.perform(request.header("Authorization", "Bearer " + token));
    }

    private ResultActions postJson(String url, String json, String token) throws Exception {
        return perform(post(url).contentType(MediaType.APPLICATION_JSON).content(json), token);
    }

    private ResultActions patchProveedor(String id, String json) throws Exception {
        return perform(patch(URL + "/{id}", id).contentType(MediaType.APPLICATION_JSON).content(json), userToken());
    }

    private Supplier stored(Supplier s) {
        return repository.findById(s.getId()).orElseThrow();
    }

    @Test
    void withoutTokenReturns401() throws Exception {
        mockMvc.perform(get(URL)).andExpect(status().isUnauthorized());
    }

    @Test
    void getReturnsSpanishKeys() throws Exception {
        perform(get(URL + "/{id}", mercadona.getId()), userToken())
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.nombre").value("Mercadona"))
                .andExpect(jsonPath("$.categoria").value("supermercado"))
                .andExpect(jsonPath("$.created_date").value(notNullValue()))
                .andExpect(jsonPath("$.name").doesNotExist());
    }

    @Test
    void getMissingReturns404() throws Exception {
        perform(get(URL + "/{id}", "no-existe"), userToken()).andExpect(status().isNotFound());
    }

    @Test
    void listSortedByName() throws Exception {
        perform(get(URL).param("sort", "nombre"), userToken())
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[*].nombre").value(contains("Ferretería López", "Mercadona")));
    }

    @Test
    void createFromCatalog() throws Exception {
        postJson(URL, "{\"nombre\": \"  Imprenta Gráficas Sur \", \"categoria\": \"imprenta\"}", userToken())
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.id").value(notNullValue()))
                .andExpect(jsonPath("$.nombre").value("Imprenta Gráficas Sur"))
                .andExpect(jsonPath("$.categoria").value("imprenta"));
        assertThat(repository.count()).isEqualTo(3);
    }

    @Test
    void createWithOnlyNameDefaultsToOtro() throws Exception {
        postJson(URL, "{\"nombre\": \"Bodegas Paco\"}", userToken())
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.categoria").value("otro"));
    }

    @Test
    void createWithoutNameReturns400() throws Exception {
        postJson(URL, "{\"nombre\": \" \"}", userToken())
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message").value("El nombre del proveedor no puede estar vacío"));
        assertThat(repository.count()).isEqualTo(2);
    }

    @Test
    void createWithUnknownCategoryReturns400() throws Exception {
        postJson(URL, "{\"nombre\": \"Bodegas Paco\", \"categoria\": \"joyeria\"}", userToken())
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message").value("Categoría de proveedor no válida"));
    }

    @Test
    void repeatedNameReturns409() throws Exception {
        postJson(URL, "{\"nombre\": \"mercadona \"}", userToken())
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.message").value("Ya existe un proveedor con ese nombre"));
        assertThat(repository.count()).isEqualTo(2);
    }

    @Test
    void patchRenamesAndKeepsCategory() throws Exception {
        patchProveedor(ferreteria.getId(), "{\"nombre\": \"Ferretería López e Hijos\"}")
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.nombre").value("Ferretería López e Hijos"));

        Supplier saved = stored(ferreteria);
        assertThat(saved.getName()).isEqualTo("Ferretería López e Hijos");
        assertThat(saved.getCategory()).isEqualTo("ferreteria");
    }

    @Test
    void patchToRepeatedNameReturns409() throws Exception {
        patchProveedor(ferreteria.getId(), "{\"nombre\": \"Mercadona\"}")
                .andExpect(status().isConflict());
        assertThat(stored(ferreteria).getName()).isEqualTo("Ferretería López");
    }

    @Test
    void adminDeletesSupplierWithoutDebts() throws Exception {
        perform(delete(URL + "/{id}", ferreteria.getId()), adminToken())
                .andExpect(status().isNoContent());
        assertThat(repository.existsById(ferreteria.getId())).isFalse();
    }

    @Test
    void userWithoutAdminCannotDelete() throws Exception {
        perform(delete(URL + "/{id}", ferreteria.getId()), userToken())
                .andExpect(status().isForbidden());
        assertThat(repository.existsById(ferreteria.getId())).isTrue();
    }

    @Test
    void cannotDeleteSupplierWithDebts() throws Exception {
        debtRepository.saveAndFlush(new SupplierDebt(mercadona.getId(), "Bebida fiestas",
                new BigDecimal("120.00"), false, null, null, null));

        perform(delete(URL + "/{id}", mercadona.getId()), adminToken())
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.message").value("Ese proveedor tiene deudas apuntadas: bórralas antes"));
        assertThat(repository.existsById(mercadona.getId())).isTrue();
    }

    @Test
    void adminCannotDeleteManyIfOneHasDebts() throws Exception {
        debtRepository.saveAndFlush(new SupplierDebt(mercadona.getId(), null,
                new BigDecimal("10.00"), false, null, null, null));

        postJson(URL + "/delete-many", "{\"ids\": [\"%s\", \"%s\"]}".formatted(mercadona.getId(), ferreteria.getId()),
                adminToken())
                .andExpect(status().isConflict());
        assertThat(repository.count()).isEqualTo(2);
    }

    @Test
    void userWithoutAdminCannotDeleteMany() throws Exception {
        postJson(URL + "/delete-many", "{\"ids\": [\"%s\"]}".formatted(ferreteria.getId()), userToken())
                .andExpect(status().isForbidden());
        assertThat(repository.existsById(ferreteria.getId())).isTrue();
    }
}
