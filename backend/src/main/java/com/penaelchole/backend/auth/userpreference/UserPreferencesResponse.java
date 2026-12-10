package com.penaelchole.backend.auth.userpreference;

import java.time.Instant;
import java.util.Map;

import com.fasterxml.jackson.annotation.JsonProperty;

public record UserPreferencesResponse(
        @JsonProperty("integranteId") String memberId,
        @JsonProperty("data") Map<String, Object> data,
        Instant updatedDate) {
    public static UserPreferencesResponse from(UserPreference userPreference) {
        return new UserPreferencesResponse(
                userPreference.getMemberId(),
                userPreference.getData(),
                userPreference.getUpdatedDate());
    }

}
