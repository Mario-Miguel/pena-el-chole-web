package com.penaelchole.backend.lotterybookdelivery;

import java.time.Instant;

import com.fasterxml.jackson.annotation.JsonProperty;

import tools.jackson.databind.PropertyNamingStrategies;
import tools.jackson.databind.annotation.JsonNaming;

@JsonNaming(PropertyNamingStrategies.SnakeCaseStrategy.class)
public record LotteryBookDeliveryResponse(
        String id,
        @JsonProperty("loteria_id") String lotteryId,
        @JsonProperty("loteria_nombre") String lotteryName,
        @JsonProperty("talonario_id") String bookId,
        @JsonProperty("integrante_id") String memberId,
        @JsonProperty("integrante_nombre") String memberName,
        @JsonProperty("numeros_inicio") String firstNumber,
        @JsonProperty("numeros_fin") String lastNumber,
        @JsonProperty("cantidad_asignada") Integer assignedQuantity,
        @JsonProperty("cantidad_vendida") Integer soldQuantity,
        @JsonProperty("fecha_entrega") Instant deliveryDate,
        @JsonProperty("notas") String notes,
        Instant createdDate,
        Instant updatedDate,
        String createdById) {
    public static LotteryBookDeliveryResponse from(LotteryBookDelivery d) {
        return new LotteryBookDeliveryResponse(
                d.getId(),
                d.getLotteryId(),
                d.getLotteryName(),
                d.getBookId(),
                d.getMemberId(),
                d.getMemberName(),
                d.getFirstNumber(),
                d.getLastNumber(),
                d.getAssignedQuantity(),
                d.getSoldQuantity(),
                d.getDeliveryDate(),
                d.getNotes(),
                d.getCreatedDate(),
                d.getUpdatedDate(),
                d.getCreatedById());
    }
}
