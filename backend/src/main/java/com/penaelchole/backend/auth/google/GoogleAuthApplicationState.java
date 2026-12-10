package com.penaelchole.backend.auth.google;

import com.fasterxml.jackson.annotation.JsonProperty;

public enum GoogleAuthApplicationState {
    @JsonProperty("pendiente")
    PENDING,
    @JsonProperty("rechazada")
    DENIED

}
