package com.penaelchole.backend.recordedpayment;

import java.math.BigDecimal;
import java.time.Instant;

import com.fasterxml.jackson.annotation.JsonProperty;

import tools.jackson.databind.PropertyNamingStrategies;
import tools.jackson.databind.annotation.JsonNaming;

@JsonNaming(PropertyNamingStrategies.SnakeCaseStrategy.class)
public record RecordedPaymentResponse(
        String id,
        @JsonProperty("importe") BigDecimal amount,
        @JsonProperty("persona") String person,
        @JsonProperty("integrante_id") String memberId,
        @JsonProperty("registrado_por") String recordedBy,
        @JsonProperty("registrado_por_id") String recordedById,
        Instant createdDate,
        Instant updatedDate,
        String createdById) {

    public static RecordedPaymentResponse from(RecordedPayment p) {
        return new RecordedPaymentResponse(
                p.getId(),
                p.getAmount(),
                p.getPerson(),
                p.getMemberId(),
                p.getRecordedBy(),
                p.getRecordedById(),
                p.getCreatedDate(),
                p.getUpdatedDate(),
                p.getCreatedById());
    }
}
