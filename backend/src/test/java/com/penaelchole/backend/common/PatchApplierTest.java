package com.penaelchole.backend.common;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

import jakarta.validation.Validation;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.PositiveOrZero;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.json.JsonMapper;

/** Test unitario (sin Spring ni base de datos) del PatchApplier. */
class PatchApplierTest {

    /** Entidad de prueba con un campo de cada tipo que usamos en las entidades reales. */
    static class Thing {
        @ApiName("nombre")
        @NotBlank(message = "El nombre no puede estar vacío")
        private String name;

        @ApiName("importe")
        @PositiveOrZero(message = "El importe no puede ser negativo")
        private BigDecimal amount;

        @ApiName("fecha")
        private LocalDate date;

        @ApiName("activo")
        private boolean active;

        @ApiName("cantidad")
        @jakarta.validation.constraints.NotNull(message = "La cantidad es obligatoria")
        private int quantity;

        public void setQuantity(int quantity) {
            this.quantity = quantity;
        }

        @ApiName("mes")
        @Pattern(regexp = "\\d{4}-\\d{2}", message = "El mes debe tener el formato AAAA-MM")
        private String month;

        @ApiName("etiquetas")
        private List<String> tags = new ArrayList<>();

        @ApiName("lineas")
        private List<Map<String, Object>> lines = new ArrayList<>();

        @ApiName("tipo")
        @ReadOnly
        private String type;

        @ApiName("codigo")
        private String code;

        // sin @ApiName: nunca se toca por PATCH
        private String internal = "interno";

        public void setName(String name) {
            this.name = name;
        }

        public void setAmount(BigDecimal amount) {
            this.amount = amount;
        }

        public void setDate(LocalDate date) {
            this.date = date;
        }

        public void setActive(boolean active) {
            this.active = active;
        }

        public void setMonth(String month) {
            this.month = month;
        }

        public void setTags(List<String> tags) {
            this.tags = tags == null ? new ArrayList<>() : new ArrayList<>(tags);
        }

        public void setLines(List<Map<String, Object>> lines) {
            this.lines = lines == null ? new ArrayList<>() : new ArrayList<>(lines);
        }

        // Regla propia del setter: no cabe en una anotación
        public void setCode(String code) {
            if (code != null && code.contains(" ")) {
                throw new IllegalArgumentException("El código no puede tener espacios");
            }
            this.code = code;
        }

        public void setInternal(String internal) {
            this.internal = internal;
        }
    }

    /** Campo editable sin setter: error de programación. */
    static class Broken {
        @ApiName("nombre")
        private String name;
    }

    private final JsonMapper mapper = JsonMapper.builder().build();
    private PatchApplier applier;
    private Thing thing;

    @BeforeEach
    void setUp() {
        applier = new PatchApplier(mapper, Validation.buildDefaultValidatorFactory().getValidator());
        thing = new Thing();
        thing.name = "Original";
        thing.amount = new BigDecimal("10.00");
        thing.type = "ticket";
        thing.active = true;
    }

    private JsonNode json(String s) {
        return mapper.readTree(s);
    }

    @Test
    void onlyFieldsPresentInJsonChange() {
        applier.apply(thing, json("{\"importe\": 12.5}"));

        assertThat(thing.amount).isEqualByComparingTo("12.5");
        assertThat(thing.name).isEqualTo("Original");
        assertThat(thing.active).isTrue();
    }

    @Test
    void convertsToFieldTypes() {
        applier.apply(thing, json("""
                {"fecha": "2026-03-01", "activo": false, "etiquetas": ["a", "b"],
                 "lineas": [{"nombre": "Tornillos", "precio": 1.5}]}
                """));

        assertThat(thing.date).isEqualTo(LocalDate.of(2026, 3, 1));
        assertThat(thing.active).isFalse();
        assertThat(thing.tags).containsExactly("a", "b");
        assertThat(thing.lines).hasSize(1);
        assertThat(thing.lines.get(0)).containsEntry("nombre", "Tornillos");
    }

    @Test
    void jsonNullClearsNullableField() {
        thing.date = LocalDate.of(2026, 1, 1);
        applier.apply(thing, json("{\"fecha\": null, \"etiquetas\": null}"));

        assertThat(thing.date).isNull();
        assertThat(thing.tags).isEmpty(); // el setter convierte null en lista vacía
    }

    @Test
    void nullOnPrimitiveIsRejected() {
        assertThatThrownBy(() -> applier.apply(thing, json("{\"activo\": null}")))
                .isInstanceOf(IllegalArgumentException.class)
                .hasMessage("El campo activo no puede ser null");
    }

    @Test
    void nullOnPrimitiveUsesNotNullMessage() {
        assertThatThrownBy(() -> applier.apply(thing, json("{\"cantidad\": null}")))
                .hasMessage("La cantidad es obligatoria");
    }

    @Test
    void localDateAcceptsDateTimeAndEmptyString() {
        applier.apply(thing, json("{\"fecha\": \"2026-03-01T10:15:00.000Z\"}"));
        assertThat(thing.date).isEqualTo(LocalDate.of(2026, 3, 1));

        applier.apply(thing, json("{\"fecha\": \"\"}"));
        assertThat(thing.date).isNull();
    }

    @Test
    void beanValidationAnnotationsAreChecked() {
        assertThatThrownBy(() -> applier.apply(thing, json("{\"nombre\": \"  \"}")))
                .isInstanceOf(IllegalArgumentException.class)
                .hasMessage("El nombre no puede estar vacío");
        assertThatThrownBy(() -> applier.apply(thing, json("{\"importe\": -1}")))
                .hasMessage("El importe no puede ser negativo");
        assertThatThrownBy(() -> applier.apply(thing, json("{\"mes\": \"mayo\"}")))
                .hasMessage("El mes debe tener el formato AAAA-MM");
    }

    @Test
    void invalidValueForTypeReturnsClearMessage() {
        assertThatThrownBy(() -> applier.apply(thing, json("{\"fecha\": \"ayer\"}")))
                .isInstanceOf(IllegalArgumentException.class)
                .hasMessage("Fecha no valida: ayer");
        assertThatThrownBy(() -> applier.apply(thing, json("{\"importe\": \"mucho\"}")))
                .hasMessage("Valor no válido para importe");
    }

    @Test
    void setterRulesStillApply() {
        assertThatThrownBy(() -> applier.apply(thing, json("{\"codigo\": \"A B\"}")))
                .isInstanceOf(IllegalArgumentException.class)
                .hasMessage("El código no puede tener espacios");
    }

    @Test
    void invalidFieldLeavesEntityUntouched() {
        // nombre es válido pero importe no: no se aplica ninguno
        assertThatThrownBy(() -> applier.apply(thing, json("{\"nombre\": \"Nuevo\", \"importe\": -1}")))
                .isInstanceOf(IllegalArgumentException.class);
        assertThat(thing.name).isEqualTo("Original");
        assertThat(thing.amount).isEqualByComparingTo("10.00");
    }

    @Test
    void readOnlyAcceptsSameValueButRejectsChanges() {
        applier.apply(thing, json("{\"tipo\": \"ticket\", \"nombre\": \"Nuevo\"}"));
        assertThat(thing.name).isEqualTo("Nuevo");

        assertThatThrownBy(() -> applier.apply(thing, json("{\"tipo\": \"factura\"}")))
                .isInstanceOf(IllegalArgumentException.class)
                .hasMessage("El campo tipo no se puede modificar");
        assertThat(thing.type).isEqualTo("ticket");
    }

    @Test
    void fieldsWithoutApiNameAndUnknownKeysAreIgnored() {
        applier.apply(thing, json("{\"internal\": \"hackeado\", \"id\": \"otro\", \"no_existe\": 1}"));
        assertThat(thing.internal).isEqualTo("interno");
    }

    @Test
    void bodyMustBeAnObject() {
        assertThatThrownBy(() -> applier.apply(thing, json("[1, 2]")))
                .isInstanceOf(IllegalArgumentException.class)
                .hasMessage("El cuerpo del PATCH debe ser un objeto JSON");
    }

    @Test
    void editableFieldWithoutSetterFailsFast() {
        assertThatThrownBy(() -> applier.apply(new Broken(), json("{}")))
                .isInstanceOf(IllegalStateException.class)
                .hasMessageContaining("Broken.name");
    }
}
