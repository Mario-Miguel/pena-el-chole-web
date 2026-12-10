package com.penaelchole.backend.auth.google;

import java.util.List;

import com.fasterxml.jackson.annotation.JsonProperty;

public record NotLinkedAccountResponse(
        @JsonProperty("vinculada") boolean linked,
        String email,
        @JsonProperty("nombre") String name,
        @JsonProperty("solicitud") GoogleAuthApplicationResponse application,
        @JsonProperty("miembros") List<MemberBasicData> members) implements GoogleLoginResult {
}