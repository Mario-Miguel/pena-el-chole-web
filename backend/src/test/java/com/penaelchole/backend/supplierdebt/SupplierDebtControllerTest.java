package com.penaelchole.backend.supplierdebt;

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
import com.penaelchole.backend.supplier.Supplier;
import com.penaelchole.backend.supplier.SupplierRepository;

/**
 * /api/entities/DeudaProveedor. DeudasPanel.jsx crea { proveedor_id,
 * concepto, importe, fecha_vencimiento, notas } eligiendo el proveedor del
 * catálogo, marca pagada con PATCH { pagado } y borra de una en una. Lee con
 * list("-created_date") (DeudasPanel y Contabilidad).
 */
@SpringBootTest
@AutoConfigureMockMvc
@Import(TestcontainersConfiguration.class)
class SupplierDebtControllerTest {

    private static final String URL = "/api/entities/DeudaProveedor";

    @Autowired
    MockMvc mockMvc;

    @Autowired
    SupplierDebtRepository repository;

    @Autowired
    SupplierRepository supplierRepository;

    @Autowired
    TokenService tokenService;

    Supplier mercadona;
    Supplier imprenta;
    SupplierDebt bebida;
    SupplierDebt carteles;

    @BeforeEach
    void setUp() {
        repository.deleteAll();
        supplierRepository.deleteAll();
        mercadona = supplierRepository.saveAndFlush(new Supplier("Mercadona", "supermercado"));
        imprenta = supplierRepository.saveAndFlush(new Supplier("Gráficas Sur", "imprenta"));
        bebida = repository.saveAndFlush(new SupplierDebt(mercadona.getId(), "Bebida fiestas",
                new BigDecimal("120.00"), false, LocalDate.of(2026, 8, 31), null, null));
        carteles = repository.saveAndFlush(new SupplierDebt(imprenta.getId(), "Carteles",
                new BigDecimal("45.00"), true, null, "Pagado en mano", LocalDate.of(2026, 7, 15)));
    }

    @AfterEach
    void cleanUp() {
        repository.deleteAll();
        supplierRepository.deleteAll();
    }

    private String token(String cargo, boolean admin) {
        return tokenService.createToken(new UserSession("socio-1", "Alguien", cargo, null, admin, null));
    }

    private String userToken() {
        return token("vocal", false);
    }

    private ResultActions perform(MockHttpServletRequestBuilder request, String token) throws Exception {
        return mockMvc.perform(request.header("Authorization", "Bearer " + token));
    }

    private ResultActions postJson(String url, String json, String token) throws Exception {
        return perform(post(url).contentType(MediaType.APPLICATION_JSON).content(json), token);
    }

    private ResultActions patchDeuda(String id, String json) throws Exception {
        return perform(patch(URL + "/{id}", id).contentType(MediaType.APPLICATION_JSON).content(json), userToken());
    }

    private SupplierDebt stored(SupplierDebt d) {
        return repository.findById(d.getId()).orElseThrow();
    }

    @Test
    void withoutTokenReturns401() throws Exception {
        mockMvc.perform(get(URL)).andExpect(status().isUnauthorized());
    }

    @Test
    void getReturnsSpanishKeysAndOnlyTheSupplierId() throws Exception {
        perform(get(URL + "/{id}", bebida.getId()), userToken())
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.proveedor_id").value(mercadona.getId()))
                .andExpect(jsonPath("$.concepto").value("Bebida fiestas"))
                .andExpect(jsonPath("$.importe").value(120.0))
                .andExpect(jsonPath("$.pagado").value(false))
                .andExpect(jsonPath("$.fecha_vencimiento").value("2026-08-31"))
                .andExpect(jsonPath("$.created_date").value(notNullValue()))
                .andExpect(jsonPath("$.proveedor").doesNotExist());
    }

    @Test
    void getMissingReturns404() throws Exception {
        perform(get(URL + "/{id}", "no-existe"), userToken()).andExpect(status().isNotFound());
    }

    @Test
    void listSortedByCreatedDateDesc() throws Exception {
        perform(get(URL).param("sort", "-created_date"), userToken())
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[*].id").value(contains(carteles.getId(), bebida.getId())));
    }

    @Test
    void createLikeDeudasPanel() throws Exception {
        postJson(URL, """
                {"proveedor_id": "%s", "concepto": "Hielo", "importe": 35.5,
                 "fecha_vencimiento": "", "notas": ""}
                """.formatted(mercadona.getId()), userToken())
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.id").value(notNullValue()))
                .andExpect(jsonPath("$.proveedor_id").value(mercadona.getId()))
                .andExpect(jsonPath("$.importe").value(35.5))
                .andExpect(jsonPath("$.pagado").value(false))
                .andExpect(jsonPath("$.fecha_vencimiento").doesNotExist())
                .andExpect(jsonPath("$.notas").doesNotExist());
        assertThat(repository.count()).isEqualTo(3);
    }

    @Test
    void createWithoutSupplierReturns400() throws Exception {
        postJson(URL, "{\"concepto\": \"Hielo\", \"importe\": 10}", userToken())
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message").value("Elige un proveedor"));
        assertThat(repository.count()).isEqualTo(2);
    }

    @Test
    void createWithUnknownSupplierReturns409() throws Exception {
        postJson(URL, "{\"proveedor_id\": \"no-existe\", \"importe\": 10}", userToken())
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.message").value("Ese proveedor no existe"));
        assertThat(repository.count()).isEqualTo(2);
    }

    @Test
    void supplierNameIsNotAccepted() throws Exception {
        // Ya no se puede escribir el proveedor a mano: el nombre se ignora y
        // sin proveedor_id no se puede crear
        postJson(URL, "{\"proveedor\": \"Mercadona\", \"importe\": 10}", userToken())
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message").value("Elige un proveedor"));
    }

    @Test
    void createWithZeroAmountReturns400() throws Exception {
        postJson(URL, "{\"proveedor_id\": \"%s\", \"importe\": 0}".formatted(mercadona.getId()), userToken())
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message").value("El importe tiene que ser mayor que 0"));
    }

    @Test
    void markAsPaidLikeTogglePagado() throws Exception {
        patchDeuda(bebida.getId(), "{\"pagado\": true}")
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.pagado").value(true));

        SupplierDebt saved = stored(bebida);
        assertThat(saved.isPaid()).isTrue();
        // no venían en el JSON: no cambian
        assertThat(saved.getAmount()).isEqualByComparingTo("120.00");
        assertThat(saved.getSupplierId()).isEqualTo(mercadona.getId());
    }

    @Test
    void markAsPaidWithPaymentDate() throws Exception {
        patchDeuda(bebida.getId(), "{\"pagado\": true, \"fecha_pago\": \"2026-12-03\"}")
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.pagado").value(true))
                .andExpect(jsonPath("$.fecha_pago").value("2026-12-03"));
        assertThat(stored(bebida).getPaymentDate()).isEqualTo(LocalDate.of(2026, 12, 3));

        // Desmarcar la borra
        patchDeuda(bebida.getId(), "{\"pagado\": false, \"fecha_pago\": null}")
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.fecha_pago").doesNotExist());
        assertThat(stored(bebida).getPaymentDate()).isNull();
    }

    @Test
    void createPaidWithPaymentDate() throws Exception {
        postJson(URL, """
                {"proveedor_id": "%s", "importe": 20, "pagado": true, "fecha_pago": "2026-11-30"}
                """.formatted(mercadona.getId()), userToken())
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.fecha_pago").value("2026-11-30"));
    }

    @Test
    void patchToAnotherSupplier() throws Exception {
        patchDeuda(bebida.getId(), "{\"proveedor_id\": \"%s\"}".formatted(imprenta.getId()))
                .andExpect(status().isOk());
        assertThat(stored(bebida).getSupplierId()).isEqualTo(imprenta.getId());
    }

    @Test
    void patchToUnknownSupplierReturns409() throws Exception {
        patchDeuda(bebida.getId(), "{\"proveedor_id\": \"no-existe\"}")
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.message").value("Ese proveedor no existe"));
        assertThat(stored(bebida).getSupplierId()).isEqualTo(mercadona.getId());
    }

    @Test
    void patchNullPaidReturns400() throws Exception {
        patchDeuda(bebida.getId(), "{\"pagado\": null}")
                .andExpect(status().isBadRequest());
        assertThat(stored(bebida).isPaid()).isFalse();
    }

    @Test
    void deleteIt() throws Exception {
        perform(delete(URL + "/{id}", carteles.getId()), userToken())
                .andExpect(status().isNoContent());
        assertThat(repository.existsById(carteles.getId())).isFalse();
        // el proveedor sigue en el catálogo
        assertThat(supplierRepository.existsById(imprenta.getId())).isTrue();
    }

    @Test
    void userWithoutAdminCannotDeleteMany() throws Exception {
        postJson(URL + "/delete-many", "{\"ids\": [\"%s\"]}".formatted(carteles.getId()), userToken())
                .andExpect(status().isForbidden());
        assertThat(repository.existsById(carteles.getId())).isTrue();
    }
}
