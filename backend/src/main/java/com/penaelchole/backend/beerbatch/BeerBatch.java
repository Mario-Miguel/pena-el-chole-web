package com.penaelchole.backend.beerbatch;

import java.math.BigDecimal;
import java.time.LocalDate;

import com.penaelchole.backend.common.ApiName;
import com.penaelchole.backend.common.BaseEntity;
import com.penaelchole.backend.finance.FinanceChangeListener;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EntityListeners;
import jakarta.validation.constraints.NotNull;

/**
 * Lote de cervezas comprado. Cantidad, coste y fecha son obligatorios (@NotNull):
 * PatchApplier lo comprueba en los PATCH y Hibernate antes de guardar.
 */
@Entity
@EntityListeners(FinanceChangeListener.class)
public class BeerBatch extends BaseEntity {

    @ApiName("cantidad")
    @Column(nullable = false)
    @NotNull(message = "La cantidad no puede estar vacía")
    private Integer quantity;

    @ApiName("consumido_ajuste")
    private Integer consumedAdjustment;

    @ApiName("coste")
    @Column(nullable = false)
    @NotNull(message = "El coste no puede estar vacío")
    private BigDecimal cost;

    @ApiName("fecha")
    @Column(nullable = false)
    @NotNull(message = "La fecha no puede estar vacía")
    private LocalDate date;

    @ApiName("notas")
    private String notes;

    @ApiName("stock_minimo")
    private Integer minimumStock;

    @ApiName("tipo")
    private String type;

    protected BeerBatch() {
    }

    public BeerBatch(
            Integer quantity,
            Integer consumedAdjustment,
            BigDecimal cost,
            LocalDate date,
            String notes,
            Integer minimumStock,
            String type) {
        this.quantity = quantity;
        this.consumedAdjustment = consumedAdjustment;
        this.cost = cost;
        this.date = date;
        this.notes = notes;
        this.minimumStock = minimumStock;
        this.type = type;
    }

    public Integer getQuantity() {
        return quantity;
    }

    public void setQuantity(Integer quantity) {
        this.quantity = quantity;
    }

    public Integer getConsumedAdjustment() {
        return consumedAdjustment;
    }

    public void setConsumedAdjustment(Integer consumedAdjustment) {
        this.consumedAdjustment = consumedAdjustment;
    }

    public BigDecimal getCost() {
        return cost;
    }

    public void setCost(BigDecimal cost) {
        this.cost = cost;
    }

    public LocalDate getDate() {
        return date;
    }

    public void setDate(LocalDate date) {
        this.date = date;
    }

    public String getNotes() {
        return notes;
    }

    public void setNotes(String notes) {
        this.notes = notes;
    }

    public Integer getMinimumStock() {
        return minimumStock;
    }

    public void setMinimumStock(Integer minimumStock) {
        this.minimumStock = minimumStock;
    }

    public String getType() {
        return type;
    }

    public void setType(String type) {
        this.type = type;
    }
}
