package com.penaelchole.backend.supplierdebt;

import java.math.BigDecimal;

import com.fasterxml.jackson.annotation.JsonProperty;

// El formulario de deudas (features/tickets) manda { proveedor_id, concepto,
// importe, fecha_vencimiento, notas }; fecha_pago llega con pagado. Las fechas
// son String porque el formulario manda "" si no hay fecha (Dates.parseDay).
// Las reglas están en SupplierDebt.
public record SupplierDebtRequest(
        @JsonProperty("proveedor_id") String supplierId,
        @JsonProperty("concepto") String concept,
        @JsonProperty("importe") BigDecimal amount,
        @JsonProperty("pagado") Boolean paid,
        @JsonProperty("fecha_vencimiento") String dueDate,
        @JsonProperty("notas") String notes,
        @JsonProperty("fecha_pago") String paymentDate) {
}
