package com.penaelchole.backend.auth;

import org.springframework.security.access.AccessDeniedException;

public class AccountDisabledException extends AccessDeniedException {
    public AccountDisabledException() {
        super("Tu cuenta está desactivada");
    }
}