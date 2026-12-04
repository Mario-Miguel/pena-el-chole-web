package com.penaelchole.backend.fee;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.regex.Pattern;

import com.penaelchole.backend.common.ApiName;
import com.penaelchole.backend.common.BaseEntity;
import com.penaelchole.backend.finance.FinanceChangeListener;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EntityListeners;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.PositiveOrZero;

/**
 * Cuota que tiene que pagar un integrante (p. ej. "Cuota Mayo 2026").
 *
 * Las reglas simples están en las anotaciones (las usan PatchApplier en los
 * PATCH y Hibernate antes de guardar). El mes se comprueba en el setter porque
 * antes hay que normalizarlo ("" = null).
 */
@Entity
@EntityListeners(FinanceChangeListener.class)
public class Fee extends BaseEntity {

    @Column(nullable = false)
    @ApiName("concepto")
    @NotBlank(message = "El concepto no puede estar vacío")
    private String concept;

    // null mientras no está pagada
    @ApiName("fecha_pago")
    private LocalDate paymentDate;

    @Column(nullable = false)
    @ApiName("importe")
    @NotNull(message = "El importe no puede estar vacío ni ser negativo")
    @PositiveOrZero(message = "El importe no puede estar vacío ni ser negativo")
    private BigDecimal amount;

    @Column(nullable = false)
    @ApiName("integrante_id")
    @NotBlank(message = "El integrante no puede estar vacío")
    private String memberId;

    @Column(nullable = false)
    @ApiName("integrante_nombre")
    @NotBlank(message = "El nombre del integrante no puede estar vacío")
    private String memberName;

    @Column(nullable = false)
    @ApiName("pagada")
    private boolean paid;

    @ApiName("mes")
    private String month;

    private static final Pattern MONTH = Pattern.compile("\\d{4}-(0[1-9]|1[0-2])");

    protected Fee() {
    }

    public Fee(String memberId, String memberName, String concept, BigDecimal amount, boolean paid,
            LocalDate paymentDate, String month) {
        this.memberId = memberId;
        this.memberName = memberName;
        this.concept = concept;
        this.amount = amount;
        this.paid = paid;
        this.paymentDate = paymentDate;
        this.month = checkMonth(month);
    }

    public String getConcept() {
        return concept;
    }

    public void setConcept(String concept) {
        this.concept = concept;
    }

    public LocalDate getPaymentDate() {
        return paymentDate;
    }

    public void setPaymentDate(LocalDate paymentDate) {
        this.paymentDate = paymentDate;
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
        this.memberId = memberId;
    }

    public String getMemberName() {
        return memberName;
    }

    public void setMemberName(String memberName) {
        this.memberName = memberName;
    }

    public boolean isPaid() {
        return paid;
    }

    public void setPaid(boolean paid) {
        this.paid = paid;
    }

    public String getMonth() {
        return month;
    }

    public void setMonth(String month) {
        this.month = checkMonth(month);
    }

    // "" se trata como null (cuota que no es de un mes)
    private static String checkMonth(String month) {
        if (month == null || month.isBlank()) {
            return null;
        }
        if (!MONTH.matcher(month).matches()) {
            throw new IllegalArgumentException("El mes debe tener el formato AAAA-MM");
        }
        return month;
    }
}
