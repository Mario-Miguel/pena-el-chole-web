package com.penaelchole.backend.auth.google;

public sealed interface GoogleLoginResult permits LinkedAccountResponse, NotLinkedAccountResponse {

}
