package com.penaelchole.backend.budget;

import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Objects;

import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;

import com.penaelchole.backend.common.ApiName;
import com.penaelchole.backend.common.BaseEntity;
import com.penaelchole.backend.common.NotFilterable;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;

/**
 * Presupuesto de un año: partidas de gasto e ingresos previstos.
 *
 * partidas e ingresos son listas de objetos guardadas en jsonb tal como las
 * manda el frontend, porque dos pantallas usan formas distintas para las
 * partidas (ver V23__create_budget.sql). null -> lista vacía, y los elementos
 * null se descartan. Solo puede haber un presupuesto por año (budget_year_key).
 */
@Entity
public class Budget extends BaseEntity {

    @Column(nullable = false)
    @ApiName("anio")
    @NotNull(message = "El año debe estar entre 2000 y 2100")
    @Min(value = 2000, message = "El año debe estar entre 2000 y 2100")
    @Max(value = 2100, message = "El año debe estar entre 2000 y 2100")
    private Integer year;

    // Finanzas: {concepto, categoria, importe_estimado, importe_real}
    // Panel de cargos: {concepto, importe, apartado: inicial|deducciones|resto}
    @ApiName("partidas")
    @NotFilterable
    @JdbcTypeCode(SqlTypes.JSON)
    @Column(nullable = false, columnDefinition = "jsonb")
    private List<Map<String, Object>> expenseItems;

    // {concepto, importe_estimado, importe_real}
    @ApiName("ingresos")
    @NotFilterable
    @JdbcTypeCode(SqlTypes.JSON)
    @Column(nullable = false, columnDefinition = "jsonb")
    private List<Map<String, Object>> incomes;

    protected Budget() {
    }

    public Budget(Integer year, List<Map<String, Object>> expenseItems, List<Map<String, Object>> incomes) {
        this.year = year;
        this.expenseItems = copy(expenseItems);
        this.incomes = copy(incomes);
    }

    // Copia para que nadie de fuera cambie las listas de la entidad
    private static List<Map<String, Object>> copy(List<Map<String, Object>> list) {
        List<Map<String, Object>> result = new ArrayList<>();
        if (list != null) {
            list.stream().filter(Objects::nonNull).forEach(item -> result.add(new LinkedHashMap<>(item)));
        }
        return result;
    }

    public Integer getYear() {
        return year;
    }

    public void setYear(Integer year) {
        this.year = year;
    }

    public List<Map<String, Object>> getExpenseItems() {
        return copy(expenseItems);
    }

    public void setExpenseItems(List<Map<String, Object>> expenseItems) {
        this.expenseItems = copy(expenseItems);
    }

    public List<Map<String, Object>> getIncomes() {
        return copy(incomes);
    }

    public void setIncomes(List<Map<String, Object>> incomes) {
        this.incomes = copy(incomes);
    }
}
