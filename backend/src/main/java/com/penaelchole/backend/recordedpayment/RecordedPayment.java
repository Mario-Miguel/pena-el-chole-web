package com.penaelchole.backend.recordedpayment;

import java.math.BigDecimal;

import com.penaelchole.backend.common.ApiName;
import com.penaelchole.backend.common.BaseEntity;
import com.penaelchole.backend.common.ReadOnly;
import com.penaelchole.backend.finance.FinanceChangeListener;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EntityListeners;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;

/**
 * Pago que hace una persona para saldar lo que debe de las compras.
 *
 * person es el nombre con el que el frontend cuadra las cuentas (el
 * comprador_nombre de ItemCompra). memberId lo enlaza con el integrante; es
 * null si paga alguien de fuera de la peña o si se borra el integrante (ON
 * DELETE SET NULL). recordedById es quien lo apuntó (null para __admin__).
 *
 * Quién paga y quién lo apuntó se fijan al crear (@ReadOnly); solo se puede
 * corregir el importe.
 */
@Entity
@EntityListeners(FinanceChangeListener.class)
public class RecordedPayment extends BaseEntity {

    @Column(nullable = false)
    @ApiName("importe")
    @NotNull(message = "El importe tiene que ser mayor que 0")
    @Positive(message = "El importe tiene que ser mayor que 0")
    private BigDecimal amount;

    @Column(nullable = false)
    @ApiName("persona")
    @ReadOnly
    @NotBlank(message = "La persona no puede estar vacía")
    private String person;

    @ApiName("integrante_id")
    @ReadOnly
    private String memberId;

    @ApiName("registrado_por")
    @ReadOnly
    private String recordedBy;

    @ApiName("registrado_por_id")
    @ReadOnly
    private String recordedById;

    protected RecordedPayment() {
    }

    public RecordedPayment(BigDecimal amount, String person, String memberId, String recordedBy,
            String recordedById) {
        this.amount = amount;
        this.person = person == null ? null : person.strip();
        this.memberId = memberId;
        this.recordedBy = recordedBy;
        this.recordedById = recordedById;
    }

    public BigDecimal getAmount() {
        return amount;
    }

    public void setAmount(BigDecimal amount) {
        this.amount = amount;
    }

    public String getPerson() {
        return person;
    }

    public String getMemberId() {
        return memberId;
    }

    public String getRecordedBy() {
        return recordedBy;
    }

    public String getRecordedById() {
        return recordedById;
    }
}
