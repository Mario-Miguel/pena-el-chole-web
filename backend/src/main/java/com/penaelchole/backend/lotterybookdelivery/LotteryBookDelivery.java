package com.penaelchole.backend.lotterybookdelivery;

import java.time.Instant;

import com.penaelchole.backend.common.ApiName;
import com.penaelchole.backend.common.BaseEntity;
import com.penaelchole.backend.common.ReadOnly;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;

/**
 * Entrega de un talonario: una foto de cómo estaba al entregarlo. Es un
 * historial, así que lo que pasó no se cambia (@ReadOnly); con PATCH solo se
 * pueden editar las notas. Los ids pueden acabar en null si se borra el
 * talonario o el integrante (ON DELETE SET NULL); los nombres se conservan.
 */
@Entity
public class LotteryBookDelivery extends BaseEntity {

    // Clave foránea a lottery: si no existe -> 409; al borrar la lotería pasa a
    // null y se conserva loteria_nombre
    @ApiName("loteria_id")
    @ReadOnly
    private String lotteryId;

    @ApiName("loteria_nombre")
    @ReadOnly
    private String lotteryName;

    @ApiName("talonario_id")
    @ReadOnly
    private String bookId;

    @ApiName("integrante_id")
    @ReadOnly
    private String memberId;

    @ApiName("integrante_nombre")
    @ReadOnly
    private String memberName;

    @ApiName("numeros_inicio")
    @ReadOnly
    private String firstNumber;

    @ApiName("numeros_fin")
    @ReadOnly
    private String lastNumber;

    @ApiName("cantidad_asignada")
    @ReadOnly
    private Integer assignedQuantity;

    @ApiName("cantidad_vendida")
    @ReadOnly
    private Integer soldQuantity;

    @Column(nullable = false)
    @ApiName("fecha_entrega")
    @ReadOnly
    private Instant deliveryDate;

    @ApiName("notas")
    private String notes;

    protected LotteryBookDelivery() {
    }

    // Sin fecha_entrega se usa el momento actual
    public LotteryBookDelivery(String lotteryId, String lotteryName, String bookId, String memberId,
            String memberName, String firstNumber, String lastNumber, Integer assignedQuantity,
            Integer soldQuantity, Instant deliveryDate, String notes) {
        this.lotteryId = lotteryId;
        this.lotteryName = lotteryName;
        this.bookId = bookId;
        this.memberId = memberId;
        this.memberName = memberName;
        this.firstNumber = firstNumber;
        this.lastNumber = lastNumber;
        this.assignedQuantity = assignedQuantity;
        this.soldQuantity = soldQuantity;
        this.deliveryDate = deliveryDate == null ? Instant.now() : deliveryDate;
        this.notes = notes;
    }

    public String getLotteryId() {
        return lotteryId;
    }

    public String getLotteryName() {
        return lotteryName;
    }

    public String getBookId() {
        return bookId;
    }

    public String getMemberId() {
        return memberId;
    }

    public String getMemberName() {
        return memberName;
    }

    public String getFirstNumber() {
        return firstNumber;
    }

    public String getLastNumber() {
        return lastNumber;
    }

    public Integer getAssignedQuantity() {
        return assignedQuantity;
    }

    public Integer getSoldQuantity() {
        return soldQuantity;
    }

    public Instant getDeliveryDate() {
        return deliveryDate;
    }

    public String getNotes() {
        return notes;
    }

    public void setNotes(String notes) {
        this.notes = notes;
    }
}
