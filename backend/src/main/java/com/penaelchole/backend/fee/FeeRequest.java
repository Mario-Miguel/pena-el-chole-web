package com.penaelchole.backend.fee;

import java.math.BigDecimal;

import com.fasterxml.jackson.annotation.JsonProperty;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.PositiveOrZero;

// fecha_pago es String porque llega como "2026-03-01", con hora o como "";
// la convierte Dates.parseDay en el servicio.
public record FeeRequest(
        @JsonProperty("integrante_id") @NotBlank(message = "El integrante no puede estar vacío") String memberId,
        @JsonProperty("integrante_nombre") @NotBlank(message = "El nombre del integrante no puede estar vacío") String memberName,
        @JsonProperty("concepto") @NotBlank(message = "El concepto no puede estar vacío") String concept,
        @JsonProperty("importe") @NotNull(message = "El importe no puede estar vacío ni ser negativo") @PositiveOrZero(message = "El importe no puede estar vacío ni ser negativo") BigDecimal amount,
        @JsonProperty("pagada") Boolean paid,
        @JsonProperty("fecha_pago") String paymentDate,
        @JsonProperty("mes") String month) {
}
