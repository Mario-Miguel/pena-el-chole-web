package com.penaelchole.backend.invoice;

import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;
import java.util.List;
import java.util.Map;

import com.fasterxml.jackson.annotation.JsonProperty;

import tools.jackson.databind.PropertyNamingStrategies;
import tools.jackson.databind.annotation.JsonNaming;

@JsonNaming(PropertyNamingStrategies.SnakeCaseStrategy.class)
public record InvoiceResponse(
        String id,
        @JsonProperty("tipo") String type,
        @JsonProperty("nombre") String name,
        @JsonProperty("proveedor") String supplier,
        @JsonProperty("fecha") LocalDate date,
        @JsonProperty("importe") BigDecimal amount,
        @JsonProperty("integrante_id") String memberId,
        @JsonProperty("integrante_nombre") String memberName,
        @JsonProperty("carpeta") String folder,
        @JsonProperty("items") List<Map<String, Object>> items,
        @JsonProperty("fotos") List<String> photos,
        @JsonProperty("notas") String notes,
        @JsonProperty("pagado") boolean paid,
        @JsonProperty("fecha_pago") LocalDate paymentDate,
        Instant createdDate,
        Instant updatedDate,
        String createdById) {
    public static InvoiceResponse from(Invoice i) {
        return new InvoiceResponse(
                i.getId(),
                i.getType(),
                i.getName(),
                i.getSupplier(),
                i.getDate(),
                i.getAmount(),
                i.getMemberId(),
                i.getMemberName(),
                i.getFolder(),
                i.getItems(),
                i.getPhotos(),
                i.getNotes(),
                i.isPaid(),
                i.getPaymentDate(),
                i.getCreatedDate(),
                i.getUpdatedDate(),
                i.getCreatedById());
    }
}
