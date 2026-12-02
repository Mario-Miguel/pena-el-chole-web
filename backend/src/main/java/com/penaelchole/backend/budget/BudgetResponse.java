package com.penaelchole.backend.budget;

import java.time.Instant;
import java.util.List;
import java.util.Map;

import com.fasterxml.jackson.annotation.JsonProperty;

import tools.jackson.databind.PropertyNamingStrategies;
import tools.jackson.databind.annotation.JsonNaming;

@JsonNaming(PropertyNamingStrategies.SnakeCaseStrategy.class)
public record BudgetResponse(
        String id,
        @JsonProperty("anio") Integer year,
        @JsonProperty("partidas") List<Map<String, Object>> expenseItems,
        @JsonProperty("ingresos") List<Map<String, Object>> incomes,
        Instant createdDate,
        Instant updatedDate,
        String createdById) {

    public static BudgetResponse from(Budget b) {
        return new BudgetResponse(
                b.getId(),
                b.getYear(),
                b.getExpenseItems(),
                b.getIncomes(),
                b.getCreatedDate(),
                b.getUpdatedDate(),
                b.getCreatedById());
    }
}
