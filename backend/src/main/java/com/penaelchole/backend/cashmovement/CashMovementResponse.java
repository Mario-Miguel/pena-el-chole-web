package com.penaelchole.backend.cashmovement;

import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;

import com.fasterxml.jackson.annotation.JsonProperty;

import tools.jackson.databind.PropertyNamingStrategies;
import tools.jackson.databind.annotation.JsonNaming;

@JsonNaming(PropertyNamingStrategies.SnakeCaseStrategy.class)
public record CashMovementResponse(
        String id,
        @JsonProperty("cantidad") BigDecimal quantity,
        @JsonProperty("tipo") String type,
        @JsonProperty("concepto") String concept,
        @JsonProperty("categoria") String category,
        @JsonProperty("fecha") LocalDate date,
        @JsonProperty("fuente") String source,
        @JsonProperty("notas") String notes,
        @JsonProperty("usuario") String userName,
        Instant createdDate,
        Instant updatedDate,
        String createdById) {

    public static CashMovementResponse from(CashMovement cm) {
        return new CashMovementResponse(
                cm.getId(),
                cm.getQuantity(),
                cm.getType(),
                cm.getConcept(),
                cm.getCategory(),
                cm.getDate(),
                cm.getSource(),
                cm.getNotes(),
                cm.getUserName(),
                cm.getCreatedDate(),
                cm.getUpdatedDate(),
                cm.getCreatedById());
    }

}
