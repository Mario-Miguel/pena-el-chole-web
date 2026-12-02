package com.penaelchole.backend.supplier;

import java.time.Instant;

import com.fasterxml.jackson.annotation.JsonProperty;

import tools.jackson.databind.PropertyNamingStrategies;
import tools.jackson.databind.annotation.JsonNaming;

@JsonNaming(PropertyNamingStrategies.SnakeCaseStrategy.class)
public record SupplierResponse(
        String id,
        @JsonProperty("nombre") String name,
        @JsonProperty("categoria") String category,
        Instant createdDate,
        Instant updatedDate,
        String createdById) {

    public static SupplierResponse from(Supplier s) {
        return new SupplierResponse(
                s.getId(),
                s.getName(),
                s.getCategory(),
                s.getCreatedDate(),
                s.getUpdatedDate(),
                s.getCreatedById());
    }
}
