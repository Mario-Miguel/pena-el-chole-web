package com.penaelchole.backend.lottery;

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
import jakarta.validation.constraints.PositiveOrZero;

/**
 * Campaña de lotería que vende la peña (Loteria.jsx).
 *
 * Las reglas simples están en las anotaciones: las usan PatchApplier en los
 * PATCH y Hibernate antes de guardar (también al crear). Las que normalizan
 * valores ("" -> null) están en los setters.
 */
@Entity
@EntityListeners(FinanceChangeListener.class)
public class Lottery extends BaseEntity {

    public static final String ACTIVE = "activa";

    @Column(nullable = false)
    @ApiName("nombre")
    @NotBlank(message = "El nombre no puede estar vacío")
    private String name;

    @ApiName("descripcion")
    private String description;

    @Column(nullable = false)
    @ApiName("estado")
    @NotNull(message = "El estado debe ser activa o cerrada")
    @Pattern(regexp = "activa|cerrada", message = "El estado debe ser activa o cerrada")
    private String status;

    @ApiName("fecha_limite")
    private LocalDate dueDate;

    // Texto: un número de lotería puede empezar por 0 ("04512")
    @ApiName("numero_que_se_juega")
    private String lotteryNumber;

    @Column(nullable = false)
    @ApiName("precio_carroza")
    @NotNull(message = "El precio de la carroza no puede estar vacío ni ser negativo")
    @PositiveOrZero(message = "El precio de la carroza no puede estar vacío ni ser negativo")
    private BigDecimal floatPrice;

    @Column(nullable = false)
    @ApiName("precio_participacion")
    @NotNull(message = "El precio de la participación no puede estar vacío ni ser negativo")
    @PositiveOrZero(message = "El precio de la participación no puede estar vacío ni ser negativo")
    private BigDecimal sharePrice;

    @Column(nullable = false)
    @ApiName("total_papeletas")
    @NotNull(message = "El total de papeletas no puede estar vacío ni ser negativo")
    @PositiveOrZero(message = "El total de papeletas no puede estar vacío ni ser negativo")
    private Integer totalTickets;

    @ApiName("imagen_papeleta_url")
    private String ticketImageUrl;

    protected Lottery() {
    }

    // Lo que no viene (null) toma el valor por defecto del frontend: estado
    // "activa", precios y papeletas a 0, salvo precio_participacion, que el
    // frontend lee con "|| 1".
    public Lottery(
            String name,
            String description,
            String status,
            LocalDate dueDate,
            String lotteryNumber,
            BigDecimal floatPrice,
            BigDecimal sharePrice,
            Integer totalTickets,
            String ticketImageUrl) {
        this.name = name;
        this.description = description;
        this.status = status == null ? ACTIVE : status;
        this.dueDate = dueDate;
        this.lotteryNumber = emptyToNull(lotteryNumber);
        this.floatPrice = floatPrice == null ? BigDecimal.ZERO : floatPrice;
        this.sharePrice = sharePrice == null ? BigDecimal.ONE : sharePrice;
        this.totalTickets = totalTickets == null ? 0 : totalTickets;
        this.ticketImageUrl = emptyToNull(ticketImageUrl);
    }

    private static String emptyToNull(String value) {
        return value == null || value.isBlank() ? null : value;
    }

    public String getName() {
        return name;
    }

    public void setName(String name) {
        this.name = name;
    }

    public String getDescription() {
        return description;
    }

    public void setDescription(String description) {
        this.description = description;
    }

    public String getStatus() {
        return status;
    }

    public void setStatus(String status) {
        this.status = status;
    }

    public LocalDate getDueDate() {
        return dueDate;
    }

    public void setDueDate(LocalDate dueDate) {
        this.dueDate = dueDate;
    }

    public String getLotteryNumber() {
        return lotteryNumber;
    }

    // El formulario manda "" si no se ha puesto número
    public void setLotteryNumber(String lotteryNumber) {
        this.lotteryNumber = emptyToNull(lotteryNumber);
    }

    public BigDecimal getFloatPrice() {
        return floatPrice;
    }

    public void setFloatPrice(BigDecimal floatPrice) {
        this.floatPrice = floatPrice;
    }

    public BigDecimal getSharePrice() {
        return sharePrice;
    }

    public void setSharePrice(BigDecimal sharePrice) {
        this.sharePrice = sharePrice;
    }

    public Integer getTotalTickets() {
        return totalTickets;
    }

    public void setTotalTickets(Integer totalTickets) {
        this.totalTickets = totalTickets;
    }

    public String getTicketImageUrl() {
        return ticketImageUrl;
    }

    // "Eliminar" la imagen en el formulario la deja en ""
    public void setTicketImageUrl(String ticketImageUrl) {
        this.ticketImageUrl = emptyToNull(ticketImageUrl);
    }
}
