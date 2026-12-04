package com.penaelchole.backend.invoice;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;

import com.penaelchole.backend.common.ApiName;
import com.penaelchole.backend.common.BaseEntity;
import com.penaelchole.backend.common.NotFilterable;
import com.penaelchole.backend.finance.FinanceChangeListener;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EntityListeners;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.PositiveOrZero;

/**
 * Ticket o factura de una compra. "amount" es el total que calcula el
 * frontend a partir de las líneas (items) o el que se escribe a mano si no
 * hay líneas.
 *
 * El importe se valida con anotaciones (PatchApplier en los PATCH, Hibernate
 * antes de guardar). En los setters quedan las normalizaciones: "" -> null en
 * integrante_id y null -> lista vacía (con copia) en items y fotos.
 */
@Entity
@EntityListeners(FinanceChangeListener.class)
public class Invoice extends BaseEntity {

    // "ticket" o "factura"
    @ApiName("tipo")
    private String type;

    @ApiName("nombre")
    private String name;

    @ApiName("proveedor")
    private String supplier;

    @ApiName("fecha")
    private LocalDate date;

    @Column(nullable = false)
    @ApiName("importe")
    @NotNull(message = "El importe no puede estar vacío ni ser negativo")
    @PositiveOrZero(message = "El importe no puede estar vacío ni ser negativo")
    private BigDecimal amount;

    /** Quién lo pagó (Integrante). Puede ser null. */
    @ApiName("integrante_id")
    private String memberId;

    @ApiName("integrante_nombre")
    private String memberName;

    @ApiName("carpeta")
    private String folder;

    // Cada línea: {nombre, precio, cantidad, iva, descuento, precio_incluye_iva}
    @ApiName("items")
    @NotFilterable
    @JdbcTypeCode(SqlTypes.JSON)
    @Column(nullable = false, columnDefinition = "jsonb")
    private List<Map<String, Object>> items;

    // URLs de las fotos del ticket
    @ApiName("fotos")
    @NotFilterable
    @JdbcTypeCode(SqlTypes.JSON)
    @Column(nullable = false, columnDefinition = "jsonb")
    private List<String> photos;

    @ApiName("notas")
    private String notes;

    @Column(nullable = false)
    @ApiName("pagado")
    private boolean paid;

    @ApiName("fecha_pago")
    private LocalDate paymentDate;

    protected Invoice() {
    }

    public Invoice(String type, String name, String supplier, LocalDate date, BigDecimal amount,
            String memberId, String memberName, String folder, List<Map<String, Object>> items,
            List<String> photos, String notes, boolean paid, LocalDate paymentDate) {
        this.type = type;
        this.name = name;
        this.supplier = supplier;
        this.date = date;
        this.amount = amount;
        this.memberId = blankToNull(memberId);
        this.memberName = memberName;
        this.folder = folder;
        setItems(items);
        setPhotos(photos);
        this.notes = notes;
        this.paid = paid;
        this.paymentDate = paymentDate;
    }

    public String getType() {
        return type;
    }

    public void setType(String type) {
        this.type = type;
    }

    public String getName() {
        return name;
    }

    public void setName(String name) {
        this.name = name;
    }

    public String getSupplier() {
        return supplier;
    }

    public void setSupplier(String supplier) {
        this.supplier = supplier;
    }

    public LocalDate getDate() {
        return date;
    }

    public void setDate(LocalDate date) {
        this.date = date;
    }

    public BigDecimal getAmount() {
        return amount;
    }

    public void setAmount(BigDecimal amount) {
        this.amount = amount;
    }

    public String getMemberId() {
        return memberId;
    }

    public void setMemberId(String memberId) {
        this.memberId = blankToNull(memberId);
    }

    public String getMemberName() {
        return memberName;
    }

    public void setMemberName(String memberName) {
        this.memberName = memberName;
    }

    public String getFolder() {
        return folder;
    }

    public void setFolder(String folder) {
        this.folder = folder;
    }

    public List<Map<String, Object>> getItems() {
        return items.stream().map(item -> (Map<String, Object>) new LinkedHashMap<>(item)).toList();
    }

    public void setItems(List<Map<String, Object>> items) {
        this.items = new ArrayList<>();
        if (items != null) {
            items.forEach(item -> this.items.add(new LinkedHashMap<>(item)));
        }
    }

    public List<String> getPhotos() {
        return List.copyOf(photos);
    }

    public void setPhotos(List<String> photos) {
        this.photos = photos == null ? new ArrayList<>() : new ArrayList<>(photos);
    }

    public String getNotes() {
        return notes;
    }

    public void setNotes(String notes) {
        this.notes = notes;
    }

    public boolean isPaid() {
        return paid;
    }

    public void setPaid(boolean paid) {
        this.paid = paid;
    }

    public LocalDate getPaymentDate() {
        return paymentDate;
    }

    public void setPaymentDate(LocalDate paymentDate) {
        this.paymentDate = paymentDate;
    }

    // El formulario manda integrante_id: "" cuando no se elige a nadie
    private static String blankToNull(String value) {
        return value == null || value.isBlank() ? null : value;
    }
}
