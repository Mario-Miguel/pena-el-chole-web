package com.penaelchole.backend.supplier;

import com.fasterxml.jackson.annotation.JsonProperty;

// Tickets.jsx manda { nombre, categoria } (o solo { nombre }). Las reglas
// están en Supplier.
public record SupplierRequest(
        @JsonProperty("nombre") String name,
        @JsonProperty("categoria") String category) {
}
