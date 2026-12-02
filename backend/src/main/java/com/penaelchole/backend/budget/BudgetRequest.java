package com.penaelchole.backend.budget;

import java.util.List;
import java.util.Map;

import com.fasterxml.jackson.annotation.JsonProperty;

// Finanzas crea { anio, partidas: [], ingresos: [] } y el Panel de cargos
// { anio, partidas: [] }. Las reglas están en Budget.
public record BudgetRequest(
        @JsonProperty("anio") Integer year,
        @JsonProperty("partidas") List<Map<String, Object>> expenseItems,
        @JsonProperty("ingresos") List<Map<String, Object>> incomes) {
}
