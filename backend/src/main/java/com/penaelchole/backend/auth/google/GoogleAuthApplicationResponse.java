package com.penaelchole.backend.auth.google;

import java.time.Instant;

import com.fasterxml.jackson.annotation.JsonProperty;

import tools.jackson.databind.PropertyNamingStrategies;
import tools.jackson.databind.annotation.JsonNaming;

@JsonNaming(PropertyNamingStrategies.SnakeCaseStrategy.class)
public record GoogleAuthApplicationResponse(
                String id,
                @JsonProperty("integranteId") String memberId,
                @JsonProperty("integranteNombre") String memberName,
                String email,
                @JsonProperty("nombreGoogle") String googleName,
                @JsonProperty("estado") GoogleAuthApplicationState state,
                Instant createdDate) {
        public static GoogleAuthApplicationResponse from(GoogleAuthApplication application) {
                return new GoogleAuthApplicationResponse(
                                application.getId(),
                                application.getMemberId(),
                                application.getMemberName(),
                                application.getEmail(),
                                application.getGoogleName(),
                                application.getState(),
                                application.getCreatedDate());
        }
}
