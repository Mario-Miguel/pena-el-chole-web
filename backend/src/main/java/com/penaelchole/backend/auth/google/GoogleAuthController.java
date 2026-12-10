package com.penaelchole.backend.auth.google;

import java.util.List;
import java.util.Optional;

import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import com.fasterxml.jackson.annotation.JsonProperty;
import com.penaelchole.backend.auth.UserSession;

@RestController
@RequestMapping("/api/auth/google")
public class GoogleAuthController {

    private final GoogleAuthProperties props;
    private final GoogleAuthService service;

    public GoogleAuthController(GoogleAuthProperties props, GoogleAuthService service) {
        this.props = props;
        this.service = service;
    }

    @GetMapping("/config")
    public GoogleConfigResponse googleConfig() {
        Optional<String> clientId = props.clientId().filter(id -> !id.isBlank());
        return new GoogleConfigResponse(clientId.orElse(null));
    }

    @PostMapping
    public GoogleLoginResult login(@RequestBody GoogleAuthLoginRequest request) {
        return service.login(request);
    }

    @PostMapping("/solicitudes")
    @ResponseStatus(HttpStatus.CREATED)
    public GoogleAuthApplicationResponse authApplications(@RequestBody GoogleAuthApplicationRequest request) {
        return service.insertAuthApplication(request);
    }

    @GetMapping("/solicitudes")
    public List<GoogleAuthApplicationResponse> getAuthApplications() {
        return service.getAuthApplications();
    }

    @PostMapping("/solicitudes/{id}/aprobar")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void approveAuthApplication(@PathVariable String id) {
        service.approveAuthApplication(id);
    }

    @PostMapping("/solicitudes/{id}/rechazar")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void denyAuthRequests(@PathVariable String id) {
        service.denyAuthApplication(id);
    }

    @PostMapping("/vinculo")
    public UserSession linkAccounts(@AuthenticationPrincipal Jwt jwt,
            @RequestBody GoogleAuthLoginRequest request) {

        return service.linkGoogleAccount(jwt.getSubject(), request);
    }

    @DeleteMapping("/vinculo")
    public UserSession selfDeleteLinkedAccount(@AuthenticationPrincipal Jwt jwt) {
        return service.selfDeleteLinkedAccount(jwt.getSubject());
    }

    @DeleteMapping("/vinculo/{memberId}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void deleteMemberLinkedAccount(@PathVariable String memberId) {
        service.deleteLinkedAccount(memberId);
    }

    public record GoogleConfigResponse(String clientId) {
    };

    public record GoogleAuthLoginRequest(String credential) {
    };

    public record GoogleAuthApplicationRequest(String credential, @JsonProperty("integranteId") String memberId) {
    };
}
