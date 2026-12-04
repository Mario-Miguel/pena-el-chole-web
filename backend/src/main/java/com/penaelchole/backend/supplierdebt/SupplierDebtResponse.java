package com.penaelchole.backend.supplierdebt;

import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;

import com.fasterxml.jackson.annotation.JsonProperty;

import tools.jackson.databind.PropertyNamingStrategies;
import tools.jackson.databind.annotation.JsonNaming;

// Solo el id del proveedor: el frontend saca el nombre del catálogo
@JsonNaming(PropertyNamingStrategies.SnakeCaseStrategy.class)
public record SupplierDebtResponse(
        String id,
        @JsonProperty("proveedor_id") String supplierId,
        @JsonProperty("concepto") String concept,
        @JsonProperty("importe") BigDecimal amount,
        @JsonProperty("pagado") boolean paid,
        @JsonProperty("fecha_vencimiento") LocalDate dueDate,
        @JsonProperty("notas") String notes,
        @JsonProperty("fecha_pago") LocalDate paymentDate,
        Instant createdDate,
        Instant updatedDate,
        String createdById) {

    public static SupplierDebtResponse from(SupplierDebt d) {
        return new SupplierDebtResponse(
                d.getId(),
                d.getSupplierId(),
                d.getConcept(),
                d.getAmount(),
                d.isPaid(),
                d.getDueDate(),
                d.getNotes(),
                d.getPaymentDate(),
                d.getCreatedDate(),
                d.getUpdatedDate(),
                d.getCreatedById());
    }
}
