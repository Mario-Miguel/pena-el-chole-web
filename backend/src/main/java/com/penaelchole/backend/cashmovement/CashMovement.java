package com.penaelchole.backend.cashmovement;

import java.math.BigDecimal;
import java.time.LocalDate;

import com.penaelchole.backend.common.ApiName;
import com.penaelchole.backend.common.BaseEntity;
import com.penaelchole.backend.finance.FinanceChangeListener;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EntityListeners;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;

/**
 * Apunte del libro de caja.
 *
 * El frontend lo crea de dos formas:
 * - Libro de caja (Finanzas): sin "tipo", con el signo en "cantidad"
 * (-20 = gasto de 20).
 * - Contabilidad (NuevoMovimientoDialog): con "tipo" ("ingreso"/"gasto") y
 * "cantidad" siempre positiva.
 *
 * El Libro de caja suma "cantidad" con su signo y Contabilidad mira "tipo",
 * así que se guarda siempre de forma que los dos coincidan: cantidad > 0 con
 * tipo "ingreso" y cantidad < 0 con tipo "gasto". Si viene el tipo, manda el
 * tipo; si no, el signo.
 */
@Entity
@EntityListeners(FinanceChangeListener.class)
public class CashMovement extends BaseEntity {

    public static final String INCOME = "ingreso";
    public static final String EXPENSE = "gasto";

    @Column(nullable = false)
    @ApiName("cantidad")
    @NotNull(message = "El importe no puede estar vacío ni ser 0")
    private BigDecimal quantity;

    @Column(nullable = false)
    @ApiName("tipo")
    @NotNull(message = "El tipo debe ser ingreso o gasto")
    @Pattern(regexp = "ingreso|gasto", message = "El tipo debe ser ingreso o gasto")
    private String type;

    @Column(nullable = false)
    @ApiName("concepto")
    @NotBlank(message = "El concepto no puede estar vacío")
    private String concept;

    @Column(nullable = false)
    @ApiName("categoria")
    @NotBlank(message = "La categoría no puede estar vacía")
    private String category;

    @Column(nullable = false)
    @ApiName("fecha")
    @NotNull(message = "La fecha no puede estar vacía")
    private LocalDate date;

    @ApiName("fuente")
    private String source;

    @ApiName("notas")
    private String notes;

    @ApiName("usuario")
    private String userName;

    protected CashMovement() {
    }

    public CashMovement(
            BigDecimal quantity,
            String type,
            String concept,
            String category,
            LocalDate date,
            String source,
            String notes,
            String userName) {
        checkNotZero(quantity);
        boolean noType = type == null || type.isBlank();
        this.type = noType ? typeOf(quantity) : type;
        this.quantity = withSign(quantity, this.type);
        this.concept = concept;
        this.category = category == null || category.isBlank() ? "otros" : category;
        this.date = date;
        this.source = emptyToNull(source);
        this.notes = emptyToNull(notes);
        this.userName = emptyToNull(userName);
    }

    private static void checkNotZero(BigDecimal quantity) {
        if (quantity != null && quantity.signum() == 0) {
            throw new IllegalArgumentException("El importe no puede estar vacío ni ser 0");
        }
    }

    private static String typeOf(BigDecimal quantity) {
        return quantity != null && quantity.signum() < 0 ? EXPENSE : INCOME;
    }

    // Un tipo desconocido no toca el importe: lo rechaza @Pattern
    private static BigDecimal withSign(BigDecimal quantity, String type) {
        if (quantity == null) {
            return null;
        }
        if (INCOME.equals(type)) {
            return quantity.abs();
        }
        if (EXPENSE.equals(type)) {
            return quantity.abs().negate();
        }
        return quantity;
    }

    private static String emptyToNull(String value) {
        return value == null || value.isBlank() ? null : value;
    }

    public BigDecimal getQuantity() {
        return quantity;
    }

    // Solo cambia el importe: el signo decide si es ingreso o gasto
    public void setQuantity(BigDecimal quantity) {
        checkNotZero(quantity);
        this.quantity = quantity;
        this.type = typeOf(quantity);
    }

    public String getType() {
        return type;
    }

    // El tipo manda sobre el signo. PatchApplier llama a los setters en el
    // orden de los campos, así que con {cantidad, tipo} se aplica el tipo al final.
    public void setType(String type) {
        this.type = type;
        this.quantity = withSign(quantity, type);
    }

    public String getConcept() {
        return concept;
    }

    public void setConcept(String concept) {
        this.concept = concept;
    }

    public String getCategory() {
        return category;
    }

    public void setCategory(String category) {
        this.category = category;
    }

    public LocalDate getDate() {
        return date;
    }

    public void setDate(LocalDate date) {
        this.date = date;
    }

    public String getSource() {
        return source;
    }

    public void setSource(String source) {
        this.source = emptyToNull(source);
    }

    public String getNotes() {
        return notes;
    }

    public void setNotes(String notes) {
        this.notes = emptyToNull(notes);
    }

    public String getUserName() {
        return userName;
    }

    public void setUserName(String userName) {
        this.userName = emptyToNull(userName);
    }
}
