package com.penaelchole.backend.usefullink;

import java.time.Instant;

import com.fasterxml.jackson.annotation.JsonProperty;

import tools.jackson.databind.PropertyNamingStrategies;
import tools.jackson.databind.annotation.JsonNaming;

@JsonNaming(PropertyNamingStrategies.SnakeCaseStrategy.class)
public record UsefulLinkResponse(
        String id,
        @JsonProperty("titulo") String title,
        @JsonProperty("url") String url,
        @JsonProperty("descripcion") String description,
        @JsonProperty("carpeta") String folder,
        @JsonProperty("icono") String icon,
        Instant createdDate,
        Instant updatedDate,
        String createdById) {
    public static UsefulLinkResponse from(UsefulLink l) {
        return new UsefulLinkResponse(
                l.getId(),
                l.getTitle(),
                l.getUrl(),
                l.getDescription(),
                l.getFolder(),
                l.getIcon(),
                l.getCreatedDate(),
                l.getUpdatedDate(),
                l.getCreatedById());
    }
}
