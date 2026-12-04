package com.penaelchole.backend.supplierdebt;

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
import jakarta.validation.constraints.Positive;

/**
 * Deuda de la peña con un proveedor del catálogo (Proveedor).
 *
 * Solo guarda el id del proveedor (clave foránea): el nombre se saca del
 * catálogo. Un id que no existe da 409 al guardar.
 */
@Entity
@EntityListeners(FinanceChangeListener.class)
public class SupplierDebt extends BaseEntity {

    @Column(nullable = false)
    @ApiName("proveedor_id")
    @NotBlank(message = "Elige un proveedor")
    private String supplierId;

    @ApiName("concepto")
    private String concept;

    @Column(nullable = false)
    @ApiName("importe")
    @NotNull(message = "El importe tiene que ser mayor que 0")
    @Positive(message = "El importe tiene que ser mayor que 0")
    private BigDecimal amount;

    @Column(nullable = false)
    @ApiName("pagado")
    private boolean paid;

    @ApiName("fecha_vencimiento")
    private LocalDate dueDate;

    @ApiName("notas")
    private String notes;

    // Cuándo se pagó. La pone el frontend al marcarla como pagada (como
    // TicketFactura.fecha_pago); el backend no la deduce de "pagado".
    @ApiName("fecha_pago")
    private LocalDate paymentDate;

    protected SupplierDebt() {
    }

    public SupplierDebt(String supplierId, String concept, BigDecimal amount, boolean paid, LocalDate dueDate,
            String notes, LocalDate paymentDate) {
        this.supplierId = supplierId;
        this.concept = emptyToNull(concept);
        this.amount = amount;
        this.paid = paid;
        this.dueDate = dueDate;
        this.notes = emptyToNull(notes);
        this.paymentDate = paymentDate;
    }

    private static String emptyToNull(String value) {
        return value == null || value.isBlank() ? null : value;
    }

    public String getSupplierId() {
        return supplierId;
    }

    // Se puede cambiar a otro proveedor del catálogo (la FK lo comprueba)
    public void setSupplierId(String supplierId) {
        this.supplierId = supplierId;
    }

    public String getConcept() {
        return concept;
    }

    public void setConcept(String concept) {
        this.concept = emptyToNull(concept);
    }

    public BigDecimal getAmount() {
        return amount;
    }

    public void setAmount(BigDecimal amount) {
        this.amount = amount;
    }

    public boolean isPaid() {
        return paid;
    }

    public void setPaid(boolean paid) {
        this.paid = paid;
    }

    public LocalDate getDueDate() {
        return dueDate;
    }

    public void setDueDate(LocalDate dueDate) {
        this.dueDate = dueDate;
    }

    public String getNotes() {
        return notes;
    }

    public void setNotes(String notes) {
        this.notes = emptyToNull(notes);
    }

    public LocalDate getPaymentDate() {
        return paymentDate;
    }

    public void setPaymentDate(LocalDate paymentDate) {
        this.paymentDate = paymentDate;
    }
}
