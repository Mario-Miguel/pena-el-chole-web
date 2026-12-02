package com.penaelchole.backend.cashmovement;

import java.math.BigDecimal;

import com.fasterxml.jackson.annotation.JsonProperty;

// Las reglas están en CashMovement (las comprueba Hibernate al guardar).
// fecha es String para aceptar "" y fechas con hora (Dates.parseDay).
public record CashMovementRequest(
        @JsonProperty("cantidad") BigDecimal quantity,
        @JsonProperty("tipo") String type,
        @JsonProperty("concepto") String concept,
        @JsonProperty("categoria") String category,
        @JsonProperty("fecha") String date,
        @JsonProperty("fuente") String source,
        @JsonProperty("notas") String notes,
        @JsonProperty("usuario") String userName) {
}
