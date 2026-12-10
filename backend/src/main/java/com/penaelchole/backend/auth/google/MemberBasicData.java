package com.penaelchole.backend.auth.google;

import com.fasterxml.jackson.annotation.JsonProperty;

public record MemberBasicData(
        String id,
        @JsonProperty("nombre") String name) {

}
