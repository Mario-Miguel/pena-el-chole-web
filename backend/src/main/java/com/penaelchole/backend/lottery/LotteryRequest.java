package com.penaelchole.backend.lottery;

import java.math.BigDecimal;

import com.fasterxml.jackson.annotation.JsonProperty;

// fecha_limite es String porque el formulario manda "" cuando no hay fecha
// (se convierte con Dates.parseDay). El resto de reglas están en Lottery.
public record LotteryRequest(
        @JsonProperty("nombre") String name,
        @JsonProperty("descripcion") String description,
        @JsonProperty("estado") String status,
        @JsonProperty("fecha_limite") String dueDate,
        @JsonProperty("numero_que_se_juega") String lotteryNumber,
        @JsonProperty("precio_carroza") BigDecimal floatPrice,
        @JsonProperty("precio_participacion") BigDecimal sharePrice,
        @JsonProperty("total_papeletas") Integer totalTickets,
        @JsonProperty("imagen_papeleta_url") String ticketImageUrl) {
}
