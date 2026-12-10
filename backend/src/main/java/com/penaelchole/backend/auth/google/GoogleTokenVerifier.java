package com.penaelchole.backend.auth.google;

import java.io.IOException;
import java.security.GeneralSecurityException;
import java.util.List;

import org.springframework.stereotype.Component;

import com.google.api.client.googleapis.auth.oauth2.GoogleIdToken;
import com.google.api.client.googleapis.auth.oauth2.GoogleIdTokenVerifier;
import com.google.api.client.http.javanet.NetHttpTransport;
import com.google.api.client.json.gson.GsonFactory;
import com.penaelchole.backend.auth.InvalidCredentialsException;

@Component
public class GoogleTokenVerifier {
    private static final String INVALID = "No se pudo verificar la cuenta de Google";

    private final GoogleIdTokenVerifier verifier;

    public GoogleTokenVerifier(GoogleAuthProperties props) {
        this.verifier = props.clientId()
                .filter(id -> !id.isBlank())
                .map(id -> new GoogleIdTokenVerifier.Builder(new NetHttpTransport(), GsonFactory.getDefaultInstance())
                        .setAudience(List.of(id)).build())
                .orElse(null);
    }

    public GoogleIdentity verify(String credential) {
        if (verifier == null)
            throw new IllegalStateException("El acceso con Google no está configurado");
        if (credential == null || credential.isBlank())
            throw new InvalidCredentialsException(INVALID);

        GoogleIdToken token;
        try {
            token = verifier.verify(credential);
        } catch (IllegalArgumentException e) {
            throw new InvalidCredentialsException(INVALID);
        } catch (GeneralSecurityException | IOException e) {
            throw new IllegalStateException("No se pudo contactar con Google", e);
        }
        if (token == null)
            throw new InvalidCredentialsException(INVALID);

        GoogleIdToken.Payload payload = token.getPayload();
        if (!Boolean.TRUE.equals(payload.getEmailVerified()))
            throw new InvalidCredentialsException(INVALID);

        return new GoogleIdentity(payload.getSubject(), payload.getEmail(), (String) payload.get("name"));
    }
}
