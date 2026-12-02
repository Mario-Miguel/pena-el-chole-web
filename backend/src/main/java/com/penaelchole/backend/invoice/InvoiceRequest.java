package com.penaelchole.backend.invoice;

import java.math.BigDecimal;
import java.util.List;
import java.util.Map;

import com.fasterxml.jackson.annotation.JsonProperty;

import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.PositiveOrZero;

// fecha y fecha_pago son String porque el formulario manda "" si están vacías;
// las convierte Dates.parseDay en el servicio.
public record InvoiceRequest(
        @JsonProperty("tipo") String type,
        @JsonProperty("nombre") String name,
        @JsonProperty("proveedor") String supplier,
        @JsonProperty("fecha") String date,
        @JsonProperty("importe") @NotNull(message = "El importe no puede estar vacío ni ser negativo") @PositiveOrZero(message = "El importe no puede estar vacío ni ser negativo") BigDecimal amount,
        @JsonProperty("integrante_id") String memberId,
        @JsonProperty("integrante_nombre") String memberName,
        @JsonProperty("carpeta") String folder,
        @JsonProperty("items") List<Map<String, Object>> items,
        @JsonProperty("fotos") List<String> photos,
        @JsonProperty("notas") String notes,
        @JsonProperty("pagado") Boolean paid,
        @JsonProperty("fecha_pago") String paymentDate) {
}
