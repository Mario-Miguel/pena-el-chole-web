package com.penaelchole.backend.auth.google;

import com.fasterxml.jackson.annotation.JsonUnwrapped;
import com.penaelchole.backend.auth.LoginResponse;

public record LinkedAccountResponse(@JsonUnwrapped LoginResponse login) implements GoogleLoginResult {

}
