package com.penaelchole.backend.lotterybook;

import com.fasterxml.jackson.annotation.JsonProperty;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.PositiveOrZero;

// numeros_inicio y numeros_fin son String aunque el frontend los manda como
// número (701): Jackson convierte el número en "701".
public record LotteryBookRequest(
        @JsonProperty("loteria_id") @NotBlank(message = "La lotería no puede estar vacía") String lotteryId,
        // Obligatorio salvo en los talonarios externos (lo comprueba LotteryBookService)
        @JsonProperty("integrante_id") String memberId,
        @JsonProperty("integrante_nombre") String memberName,
        @JsonProperty("numeros_inicio") String firstNumber,
        @JsonProperty("numeros_fin") String lastNumber,
        @JsonProperty("cantidad_asignada") @PositiveOrZero(message = "La cantidad asignada no puede estar vacía ni ser negativa") Integer assignedQuantity,
        @JsonProperty("cantidad_vendida") @PositiveOrZero(message = "La cantidad vendida no puede estar vacía ni ser negativa") Integer soldQuantity,
        @JsonProperty("cantidad_devuelta") @PositiveOrZero(message = "La cantidad devuelta no puede estar vacía ni ser negativa") Integer returnedQuantity,
        @JsonProperty("entregado") Boolean delivered,
        @JsonProperty("devuelto") Boolean returned,
        @JsonProperty("externo") Boolean external,
        @JsonProperty("contacto") String contact) {
}
