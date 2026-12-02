package com.penaelchole.backend.lotterybookdelivery;

import java.time.Instant;

import com.fasterxml.jackson.annotation.JsonProperty;

// Loteria.jsx copia el talonario al marcarlo como entregado. numeros_inicio y
// numeros_fin llegan como número (701) y Jackson los convierte en "701".
// fecha_entrega es new Date().toISOString().
public record LotteryBookDeliveryRequest(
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
        @JsonProperty("notas") String notes) {
}
