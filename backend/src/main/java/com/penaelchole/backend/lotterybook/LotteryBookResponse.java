package com.penaelchole.backend.lotterybook;

import java.time.Instant;

import com.fasterxml.jackson.annotation.JsonProperty;

import tools.jackson.databind.PropertyNamingStrategies;
import tools.jackson.databind.annotation.JsonNaming;

@JsonNaming(PropertyNamingStrategies.SnakeCaseStrategy.class)
public record LotteryBookResponse(
        String id,
        @JsonProperty("loteria_id") String lotteryId,
        @JsonProperty("integrante_id") String memberId,
        @JsonProperty("integrante_nombre") String memberName,
        @JsonProperty("numeros_inicio") String firstNumber,
        @JsonProperty("numeros_fin") String lastNumber,
        @JsonProperty("cantidad_asignada") Integer assignedQuantity,
        @JsonProperty("cantidad_vendida") Integer soldQuantity,
        @JsonProperty("cantidad_devuelta") Integer returnedQuantity,
        @JsonProperty("entregado") boolean delivered,
        @JsonProperty("devuelto") boolean returned,
        @JsonProperty("externo") boolean external,
        @JsonProperty("contacto") String contact,
        Instant createdDate,
        Instant updatedDate,
        String createdById) {
    public static LotteryBookResponse from(LotteryBook b) {
        return new LotteryBookResponse(
                b.getId(),
                b.getLotteryId(),
                b.getMemberId(),
                b.getMemberName(),
                b.getFirstNumber(),
                b.getLastNumber(),
                b.getAssignedQuantity(),
                b.getSoldQuantity(),
                b.getReturnedQuantity(),
                b.isDelivered(),
                b.isReturned(),
                b.isExternal(),
                b.getContact(),
                b.getCreatedDate(),
                b.getUpdatedDate(),
                b.getCreatedById());
    }
}
