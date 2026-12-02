package com.penaelchole.backend.fee;

import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;

import com.fasterxml.jackson.annotation.JsonProperty;

import tools.jackson.databind.PropertyNamingStrategies;
import tools.jackson.databind.annotation.JsonNaming;

@JsonNaming(PropertyNamingStrategies.SnakeCaseStrategy.class)
public record FeeResponse(
        String id,
        @JsonProperty("integrante_id") String memberId,
        @JsonProperty("integrante_nombre") String memberName,
        @JsonProperty("concepto") String concept,
        @JsonProperty("importe") BigDecimal amount,
        @JsonProperty("pagada") boolean paid,
        @JsonProperty("fecha_pago") LocalDate paymentDate,
        @JsonProperty("mes") String month,
        Instant createdDate,
        Instant updatedDate,
        String createdById) {
    public static FeeResponse from(Fee f) {
        return new FeeResponse(
                f.getId(),
                f.getMemberId(),
                f.getMemberName(),
                f.getConcept(),
                f.getAmount(),
                f.isPaid(),
                f.getPaymentDate(),
                f.getMonth(),
                f.getCreatedDate(),
                f.getUpdatedDate(),
                f.getCreatedById());
    }
}
