package com.penaelchole.backend.common;

/**
 * La petición choca con el estado de otros datos (p. ej. borrar algo que
 * todavía se usa). GlobalExceptionHandler la devuelve como 409 con su mensaje.
 */
public class ConflictException extends RuntimeException {

    public ConflictException(String message) {
        super(message);
    }
}
