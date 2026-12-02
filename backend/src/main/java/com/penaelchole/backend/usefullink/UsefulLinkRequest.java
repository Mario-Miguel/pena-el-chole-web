package com.penaelchole.backend.usefullink;

import com.fasterxml.jackson.annotation.JsonProperty;

import jakarta.validation.constraints.NotBlank;

public record UsefulLinkRequest(
        @JsonProperty("titulo") @NotBlank(message = "El título no puede estar vacío") String title,
        @JsonProperty("url") @NotBlank(message = "La URL no puede estar vacía") String url,
        @JsonProperty("descripcion") String description,
        @JsonProperty("carpeta") String folder,
        @JsonProperty("icono") String icon) {
}
