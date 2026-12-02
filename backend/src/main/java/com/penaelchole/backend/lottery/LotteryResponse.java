package com.penaelchole.backend.lottery;

import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;

import com.fasterxml.jackson.annotation.JsonProperty;

import tools.jackson.databind.PropertyNamingStrategies;
import tools.jackson.databind.annotation.JsonNaming;

@JsonNaming(PropertyNamingStrategies.SnakeCaseStrategy.class)
public record LotteryResponse(
        String id,
        @JsonProperty("nombre") String name,
        @JsonProperty("descripcion") String description,
        @JsonProperty("estado") String status,
        @JsonProperty("fecha_limite") LocalDate dueDate,
        @JsonProperty("numero_que_se_juega") String lotteryNumber,
        @JsonProperty("precio_carroza") BigDecimal floatPrice,
        @JsonProperty("precio_participacion") BigDecimal sharePrice,
        @JsonProperty("total_papeletas") Integer totalTickets,
        @JsonProperty("imagen_papeleta_url") String ticketImageUrl,
        Instant createdDate,
        Instant updatedDate,
        String createdById) {

    public static LotteryResponse from(Lottery l) {
        return new LotteryResponse(
                l.getId(),
                l.getName(),
                l.getDescription(),
                l.getStatus(),
                l.getDueDate(),
                l.getLotteryNumber(),
                l.getFloatPrice(),
                l.getSharePrice(),
                l.getTotalTickets(),
                l.getTicketImageUrl(),
                l.getCreatedDate(),
                l.getUpdatedDate(),
                l.getCreatedById());
    }
}
