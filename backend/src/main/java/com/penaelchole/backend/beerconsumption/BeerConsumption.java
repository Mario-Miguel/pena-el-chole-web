package com.penaelchole.backend.beerconsumption;

import com.penaelchole.backend.common.ApiName;
import com.penaelchole.backend.common.BaseEntity;
import com.penaelchole.backend.finance.FinanceChangeListener;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EntityListeners;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;

/**
 * Una o varias cervezas apuntadas a un integrante. Las cervezas de alguien son
 * la suma de "quantity" de sus consumos sin archivar.
 *
 * La cantidad se valida con anotaciones (PatchApplier en los PATCH, Hibernate
 * antes de guardar). La regla de integrante_id (null sí, "" no) sigue en el
 * setter.
 */
@Entity
@EntityListeners(FinanceChangeListener.class)
public class BeerConsumption extends BaseEntity {

    @ApiName("cantidad")
    @Column(nullable = false)
    // @NotNull solo sirve para el mensaje cuando un PATCH manda "cantidad": null
    @NotNull(message = "La cantidad no puede estar vacía")
    @Positive(message = "La cantidad tiene que ser mayor que 0")
    private int quantity;

    /** id del Integrante (tabla member). null = invitados. */
    @ApiName("integrante_id")
    private String memberId;

    @ApiName("tipo")
    private String type;

    @ApiName("archivado")
    @Column(nullable = false)
    private boolean archived;

    @ApiName("anio_archivo")
    private Integer archiveYear;

    protected BeerConsumption() {
    }

    public BeerConsumption(int quantity, String memberId, String type) {
        this.quantity = quantity;
        this.memberId = checkMemberId(memberId);
        this.type = type;
    }

    public int getQuantity() {
        return quantity;
    }

    public void setQuantity(int quantity) {
        this.quantity = quantity;
    }

    public String getMemberId() {
        return memberId;
    }

    public void setMemberId(String memberId) {
        this.memberId = checkMemberId(memberId);
    }

    public String getType() {
        return type;
    }

    public void setType(String type) {
        this.type = type;
    }

    public boolean isArchived() {
        return archived;
    }

    public void setArchived(boolean archived) {
        this.archived = archived;
    }

    public Integer getArchiveYear() {
        return archiveYear;
    }

    public void setArchiveYear(Integer archiveYear) {
        this.archiveYear = archiveYear;
    }

    // null está permitido (invitados), pero "" no: sería un error del cliente
    private static String checkMemberId(String memberId) {
        if (memberId != null && memberId.isBlank()) {
            throw new IllegalArgumentException("El integrante no puede estar vacío");
        }
        return memberId;
    }
}
