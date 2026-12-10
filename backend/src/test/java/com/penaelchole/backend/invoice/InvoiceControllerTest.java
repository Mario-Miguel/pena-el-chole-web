package com.penaelchole.backend.invoice;

import static org.assertj.core.api.Assertions.assertThat;
import static org.hamcrest.Matchers.contains;
import static org.hamcrest.Matchers.hasSize;
import static org.hamcrest.Matchers.notNullValue;
import static org.hamcrest.Matchers.nullValue;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.math.BigDecimal;
import java.time.LocalDate;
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
import com.penaelchole.backend.member.Member;
import com.penaelchole.backend.member.MemberRepository;

/**
 * /api/entities/TicketFactura. Tickets.jsx manda el formulario entero:
 * { nombre, tipo, proveedor, fecha, importe, integrante_id, integrante_nombre,
 *   carpeta, items, fotos, notas, pagado, fecha_pago }, con "" en los campos
 * vacíos. Al editar manda también id, created_date, etc. Lee con list("-created_date").
 */
@SpringBootTest
@AutoConfigureMockMvc
@Import(TestcontainersConfiguration.class)
class InvoiceControllerTest {

    private static final String URL = "/api/entities/TicketFactura";

    @Autowired
    MockMvc mockMvc;

    @Autowired
    InvoiceRepository repository;

    @Autowired
    MemberRepository memberRepository;

    @Autowired
    TokenService tokenService;

    Member mario;
    Invoice humberto;
    Invoice factura;

    @BeforeEach
    void setUp() {
        repository.deleteAll();
        mario = memberRepository.saveAndFlush(new Member("Mario Ticket", "cargos", null));
        Map<String, Object> linea = Map.of("nombre", "Caja tirafondos", "precio", 18.6, "cantidad", 1,
                "iva", 21, "descuento", 0, "precio_incluye_iva", true);
        humberto = repository.saveAndFlush(new Invoice("ticket", "Humberto 2", "Humberto",
                LocalDate.of(2026, 6, 26), new BigDecimal("18.60"), mario.getId(), "Mario Ticket", "2026",
                List.of(linea), List.of("https://fotos.example/1.jpg"), "", true, LocalDate.of(2026, 8, 22)));
        factura = repository.saveAndFlush(new Invoice("factura", "Luz", "Iberdrola", LocalDate.of(2026, 7, 1),
                new BigDecimal("55.00"), null, null, "2026", null, null, null, false, null));
    }

    @AfterEach
    void cleanUp() {
        repository.deleteAll();
        memberRepository.deleteById(mario.getId());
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

    private ResultActions patchTicket(String id, String json) throws Exception {
        return perform(patch(URL + "/{id}", id).contentType(MediaType.APPLICATION_JSON).content(json),
                userToken());
    }

    private Invoice stored(Invoice i) {
        return repository.findById(i.getId()).orElseThrow();
    }

    @Test
    void withoutTokenReturns401() throws Exception {
        mockMvc.perform(get(URL)).andExpect(status().isUnauthorized());
    }

    @Test
    void getReturnsSpanishKeysAndJsonbFields() throws Exception {
        perform(get(URL + "/{id}", humberto.getId()), userToken())
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.tipo").value("ticket"))
                .andExpect(jsonPath("$.nombre").value("Humberto 2"))
                .andExpect(jsonPath("$.proveedor").value("Humberto"))
                .andExpect(jsonPath("$.fecha").value("2026-06-26"))
                .andExpect(jsonPath("$.importe").value(18.6))
                .andExpect(jsonPath("$.integrante_id").value(mario.getId()))
                .andExpect(jsonPath("$.integrante_nombre").value("Mario Ticket"))
                .andExpect(jsonPath("$.carpeta").value("2026"))
                .andExpect(jsonPath("$.items", hasSize(1)))
                .andExpect(jsonPath("$.items[0].nombre").value("Caja tirafondos"))
                .andExpect(jsonPath("$.items[0].precio_incluye_iva").value(true))
                .andExpect(jsonPath("$.fotos[0]").value("https://fotos.example/1.jpg"))
                .andExpect(jsonPath("$.pagado").value(true))
                .andExpect(jsonPath("$.fecha_pago").value("2026-08-22"))
                .andExpect(jsonPath("$.created_date").value(notNullValue()))
                .andExpect(jsonPath("$.supplier").doesNotExist());
    }

    @Test
    void nullListsAreReturnedEmpty() throws Exception {
        perform(get(URL + "/{id}", factura.getId()), userToken())
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.items", hasSize(0)))
                .andExpect(jsonPath("$.fotos", hasSize(0)));
    }

    @Test
    void getMissingReturns404() throws Exception {
        perform(get(URL + "/{id}", "no-existe"), userToken()).andExpect(status().isNotFound());
    }

    @Test
    void listSortedByCreatedDateDesc() throws Exception {
        perform(get(URL).param("sort", "-created_date").param("limit", "200"), userToken())
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[*].id").value(contains(factura.getId(), humberto.getId())));
    }

    @Test
    void createLikeTicketModalWithEmptyFields() throws Exception {
        postJson(URL, """
                {"nombre": "Ferretería", "tipo": "ticket", "proveedor": "", "fecha": "", "importe": 12.1,
                 "integrante_id": "", "integrante_nombre": "", "carpeta": "",
                 "items": [{"nombre": "Tornillos", "precio": 10, "cantidad": 1, "iva": 21,
                            "descuento": 0, "precio_incluye_iva": false}],
                 "fotos": [], "notas": "", "pagado": false, "fecha_pago": ""}
                """, userToken())
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.id").value(notNullValue()))
                .andExpect(jsonPath("$.fecha").value(nullValue()))
                .andExpect(jsonPath("$.fecha_pago").value(nullValue()))
                .andExpect(jsonPath("$.integrante_id").value(nullValue()))
                .andExpect(jsonPath("$.importe").value(12.1))
                .andExpect(jsonPath("$.items[0].nombre").value("Tornillos"))
                .andExpect(jsonPath("$.items[0].iva").value(21));
        assertThat(repository.count()).isEqualTo(3);
    }

    @Test
    void createWithoutImporteReturns400() throws Exception {
        postJson(URL, "{\"nombre\": \"Sin importe\"}", userToken())
                .andExpect(status().isBadRequest());
        assertThat(repository.count()).isEqualTo(2);
    }

    @Test
    void createWithUnknownIntegranteReturns409() throws Exception {
        postJson(URL, "{\"importe\": 5, \"integrante_id\": \"no-existe\"}", userToken())
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.message").value("Ese integrante no existe"));
    }

    @Test
    void markAsPaidLikeTogglePagado() throws Exception {
        patchTicket(factura.getId(), "{\"pagado\": true, \"fecha_pago\": \"2026-07-05\"}")
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.pagado").value(true))
                .andExpect(jsonPath("$.fecha_pago").value("2026-07-05"));

        Invoice saved = stored(factura);
        assertThat(saved.isPaid()).isTrue();
        assertThat(saved.getSupplier()).isEqualTo("Iberdrola");
        assertThat(saved.getAmount()).isEqualByComparingTo("55.00");
    }

    @Test
    void editWithWholeFormIgnoresSystemFields() throws Exception {
        patchTicket(humberto.getId(), """
                {"id": "otro-id", "created_date": "2020-01-01T00:00:00Z", "nombre": "Humberto 2",
                 "importe": 20, "items": [], "fotos": ["https://fotos.example/2.jpg"],
                 "integrante_id": "", "pagado": false, "fecha_pago": ""}
                """)
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.id").value(humberto.getId()));

        Invoice saved = stored(humberto);
        assertThat(saved.getAmount()).isEqualByComparingTo("20");
        assertThat(saved.getItems()).isEmpty();
        assertThat(saved.getPhotos()).containsExactly("https://fotos.example/2.jpg");
        assertThat(saved.getMemberId()).isNull();
        assertThat(saved.getPaymentDate()).isNull();
        // no venía en el JSON: no cambia
        assertThat(saved.getSupplier()).isEqualTo("Humberto");
    }

    @Test
    void patchItemsWithNonObjectReturns400() throws Exception {
        patchTicket(humberto.getId(), "{\"items\": [1, 2]}")
                .andExpect(status().isBadRequest());
        assertThat(stored(humberto).getItems()).hasSize(1);
    }

    @Test
    void patchNullListsLeavesThemEmpty() throws Exception {
        patchTicket(humberto.getId(), "{\"items\": null, \"fotos\": null}")
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.items", hasSize(0)))
                .andExpect(jsonPath("$.fotos", hasSize(0)));
    }

    @Test
    void nullImporteReturns400WithMessage() throws Exception {
        patchTicket(humberto.getId(), "{\"importe\": null, \"nombre\": \"Otro\"}")
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message").value("El importe no puede estar vacío ni ser negativo"));
        Invoice saved = stored(humberto);
        assertThat(saved.getAmount()).isEqualByComparingTo("18.60");
        assertThat(saved.getName()).isEqualTo("Humberto 2");
    }

    @Test
    void negativeImporteReturns400() throws Exception {
        patchTicket(humberto.getId(), "{\"importe\": -1}")
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message").value("El importe no puede estar vacío ni ser negativo"));
    }

    @Test
    void patchFechaAcceptsDateTime() throws Exception {
        patchTicket(factura.getId(), "{\"fecha\": \"2026-07-02T09:00:00.000Z\"}")
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.fecha").value("2026-07-02"));
    }

    @Test
    void deleteRemovesIt() throws Exception {
        perform(delete(URL + "/{id}", factura.getId()), userToken())
                .andExpect(status().isNoContent());
        assertThat(repository.existsById(factura.getId())).isFalse();
    }

    @Test
    void regularUserCannotDeleteMany() throws Exception {
        postJson(URL + "/delete-many", "{\"ids\": [\"%s\"]}".formatted(factura.getId()), userToken())
                .andExpect(status().isForbidden());
        assertThat(repository.existsById(factura.getId())).isTrue();
    }

    @Test
    void deletingTheMemberKeepsTheTicket() throws Exception {
        perform(delete("/api/entities/Integrante/{id}", mario.getId()), token("presidente", false))
                .andExpect(status().isNoContent());

        Invoice saved = stored(humberto);
        assertThat(saved.getMemberId()).isNull();
        assertThat(saved.getMemberName()).isEqualTo("Mario Ticket");
    }
}
