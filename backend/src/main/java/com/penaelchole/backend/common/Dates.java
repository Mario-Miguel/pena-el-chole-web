package com.penaelchole.backend.common;

import java.time.LocalDate;
import java.time.format.DateTimeParseException;

public final class Dates {

    private Dates() {
    }

    /**
     * Convierte lo que manda el frontend en un día. Unos componentes mandan
     * "2026-03-01", otros new Date().toISOString() ("2026-03-01T10:15:00.000Z")
     * y, si el campo no se ha rellenado, "". null y "" se convierten en null.
     */
    public static LocalDate parseDay(String value) {
        if (value == null || value.isBlank())
            return null;
        String day = value.strip();
        int t = day.indexOf('T');
        if (t >= 0)
            day = day.substring(0, t);
        try {
            return LocalDate.parse(day);
        } catch (DateTimeParseException e) {
            throw new IllegalArgumentException("Fecha no valida: " + value);
        }
    }
}
