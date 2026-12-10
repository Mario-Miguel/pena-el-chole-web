package com.penaelchole.backend.auth.userpreference;

import java.util.Map;

import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/auth/preferencias")
public class UserPreferenceController {
    private final UserPreferenceService service;

    public UserPreferenceController(UserPreferenceService service) {
        this.service = service;
    }

    @GetMapping
    public UserPreferencesResponse getPreferences(@AuthenticationPrincipal Jwt jwt) {
        return service.getPreferences(jwt.getSubject());
    }

    @PutMapping
    public UserPreferencesResponse updatePreferences(
            @AuthenticationPrincipal Jwt jwt,
            @RequestBody Map<String, Object> body) {
        return service.updatePreferences(jwt.getSubject(), body);
    }
}
