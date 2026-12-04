package com.penaelchole.backend.lotterybook;

import com.penaelchole.backend.common.ApiName;
import com.penaelchole.backend.common.BaseEntity;
import com.penaelchole.backend.common.ReadOnly;
import com.penaelchole.backend.finance.FinanceChangeListener;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EntityListeners;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.PositiveOrZero;

/**
 * Talonario de papeletas de una lotería asignado a un integrante.
 *
 * Las reglas simples están en las anotaciones (las usan PatchApplier en los
 * PATCH y Hibernate antes de guardar). La lotería y el integrante se fijan al
 * crear (@ReadOnly): el frontend nunca los cambia.
 *
 * memberId no lleva @NotBlank aunque al crear es obligatorio (lo comprueba
 * LotteryBookRequest): si se borra el integrante pasa a null (ON DELETE SET
 * NULL) y el talonario tiene que poder seguir guardándose.
 */
@Entity
@EntityListeners(FinanceChangeListener.class)
public class LotteryBook extends BaseEntity {

    // Clave foránea a lottery: si no existe -> 409; al borrar la lotería se borra el talonario
    @Column(nullable = false)
    @ApiName("loteria_id")
    @ReadOnly
    @NotBlank(message = "La lotería no puede estar vacía")
    private String lotteryId;

    @ApiName("integrante_id")
    @ReadOnly
    private String memberId;

    @ApiName("integrante_nombre")
    private String memberName;

    // Texto por si llevan ceros a la izquierda; el frontend los manda como número
    @ApiName("numeros_inicio")
    private String firstNumber;

    @ApiName("numeros_fin")
    private String lastNumber;

    @Column(nullable = false)
    @ApiName("cantidad_asignada")
    @NotNull(message = "La cantidad asignada no puede estar vacía ni ser negativa")
    @PositiveOrZero(message = "La cantidad asignada no puede estar vacía ni ser negativa")
    private Integer assignedQuantity;

    @Column(nullable = false)
    @ApiName("cantidad_vendida")
    @NotNull(message = "La cantidad vendida no puede estar vacía ni ser negativa")
    @PositiveOrZero(message = "La cantidad vendida no puede estar vacía ni ser negativa")
    private Integer soldQuantity;

    @Column(nullable = false)
    @ApiName("cantidad_devuelta")
    @NotNull(message = "La cantidad devuelta no puede estar vacía ni ser negativa")
    @PositiveOrZero(message = "La cantidad devuelta no puede estar vacía ni ser negativa")
    private Integer returnedQuantity;

    @Column(nullable = false)
    @ApiName("entregado")
    private boolean delivered;

    @Column(nullable = false)
    @ApiName("devuelto")
    private boolean returned;

    // Titular de fuera de la peña (comercio...): sin integrante, con nombre
    // obligatorio. Se decide al crear y no cambia.
    @Column(nullable = false)
    @ApiName("externo")
    @ReadOnly
    private boolean external;

    // Teléfono, dirección... del externo (opcional)
    @ApiName("contacto")
    private String contact;

    protected LotteryBook() {
    }

    // Las cantidades que no vienen (null) empiezan en 0, como hace el frontend con "|| 0"
    public LotteryBook(String lotteryId, String memberId, String memberName, String firstNumber,
            String lastNumber, Integer assignedQuantity, Integer soldQuantity, Integer returnedQuantity,
            boolean delivered, boolean returned) {
        this(lotteryId, memberId, memberName, false, null, firstNumber, lastNumber, assignedQuantity,
                soldQuantity, returnedQuantity, delivered, returned);
    }

    /** Talonario de alguien de fuera de la peña: sin integrante y con nombre. */
    public static LotteryBook forExternal(String lotteryId, String name, String contact, String firstNumber,
            String lastNumber, Integer assignedQuantity, Integer soldQuantity, Integer returnedQuantity,
            boolean delivered, boolean returned) {
        return new LotteryBook(lotteryId, null, name, true, contact, firstNumber, lastNumber, assignedQuantity,
                soldQuantity, returnedQuantity, delivered, returned);
    }

    private LotteryBook(String lotteryId, String memberId, String memberName, boolean external, String contact,
            String firstNumber, String lastNumber, Integer assignedQuantity, Integer soldQuantity,
            Integer returnedQuantity, boolean delivered, boolean returned) {
        this.lotteryId = lotteryId;
        this.memberId = memberId;
        this.external = external;
        checkExternalName(memberName);
        this.memberName = memberName;
        this.contact = emptyToNull(contact);
        this.firstNumber = firstNumber;
        this.lastNumber = lastNumber;
        this.assignedQuantity = zeroIfNull(assignedQuantity);
        this.soldQuantity = zeroIfNull(soldQuantity);
        this.returnedQuantity = zeroIfNull(returnedQuantity);
        this.delivered = delivered;
        this.returned = returned;
    }

    public String getLotteryId() {
        return lotteryId;
    }

    public String getMemberId() {
        return memberId;
    }

    public String getMemberName() {
        return memberName;
    }

    // Un externo solo se identifica por el nombre: no puede quedarse sin él
    public void setMemberName(String memberName) {
        checkExternalName(memberName);
        this.memberName = memberName;
    }

    private void checkExternalName(String name) {
        if (external && (name == null || name.isBlank())) {
            throw new IllegalArgumentException("El nombre del externo no puede estar vacío");
        }
    }

    private static String emptyToNull(String value) {
        return value == null || value.isBlank() ? null : value;
    }

    public boolean isExternal() {
        return external;
    }

    public String getContact() {
        return contact;
    }

    public void setContact(String contact) {
        this.contact = emptyToNull(contact);
    }

    public String getFirstNumber() {
        return firstNumber;
    }

    public void setFirstNumber(String firstNumber) {
        this.firstNumber = firstNumber;
    }

    public String getLastNumber() {
        return lastNumber;
    }

    public void setLastNumber(String lastNumber) {
        this.lastNumber = lastNumber;
    }

    public Integer getAssignedQuantity() {
        return assignedQuantity;
    }

    public void setAssignedQuantity(Integer assignedQuantity) {
        this.assignedQuantity = assignedQuantity;
    }

    public Integer getSoldQuantity() {
        return soldQuantity;
    }

    public void setSoldQuantity(Integer soldQuantity) {
        this.soldQuantity = soldQuantity;
    }

    public Integer getReturnedQuantity() {
        return returnedQuantity;
    }

    public void setReturnedQuantity(Integer returnedQuantity) {
        this.returnedQuantity = returnedQuantity;
    }

    public boolean isDelivered() {
        return delivered;
    }

    public void setDelivered(boolean delivered) {
        this.delivered = delivered;
    }

    public boolean isReturned() {
        return returned;
    }

    public void setReturned(boolean returned) {
        this.returned = returned;
    }

    private static Integer zeroIfNull(Integer value) {
        return value == null ? 0 : value;
    }
}
