package com.penaelchole.backend.auth.google;

import java.util.Optional;

import org.springframework.boot.context.properties.ConfigurationProperties;

@ConfigurationProperties(prefix = "app.google-auth")
public record GoogleAuthProperties(
        Optional<String> clientId) {

}
