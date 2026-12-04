package com.penaelchole.backend.finance;

import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneId;
import java.util.Arrays;
import java.util.Map;

/** Utilidades comunes de las hojas del informe (fechas, importes, etiquetas). */
public final class ReportValues {

    public static final ZoneId ZONE = ZoneId.of("Europe/Madrid");
    public static final String INCOME = "Ingreso";
    public static final String EXPENSE = "Gasto";
    /** Cuenta de cerveza de los consumos sin integrante. */
    public static final String GUESTS = "Invitados";

    // Mismas etiquetas que CATEGORIAS_FINANZAS del frontend
    private static final Map<String, String> CATEGORIES = Map.of(
            "cuota", "Cuotas", "cerveza", "Cerveza", "loteria", "Lotería", "donacion", "Donaciones",
            "subvencion", "Subvenciones", "evento", "Eventos", "ticket", "Tickets y facturas",
            "compra", "Compras", "deuda", "Pagos a proveedores", "otros", "Otros");

    private ReportValues() {
    }

    /** Día (hora de Madrid) de un instante; null si es null. */
    public static LocalDate day(Instant instant) {
        return instant == null ? null : instant.atZone(ZONE).toLocalDate();
    }

    public static LocalDate dayOr(LocalDate date, Instant fallback) {
        return date != null ? date : day(fallback);
    }

    public static boolean positive(BigDecimal amount) {
        return amount != null && amount.signum() > 0;
    }

    /** Etiqueta de una categoría de movimiento ("deuda" → "Pagos a proveedores"). */
    public static String category(String key) {
        if (key == null || key.isBlank()) {
            return CATEGORIES.get("otros");
        }
        return CATEGORIES.getOrDefault(key, key);
    }

    public static String firstNonBlank(String... values) {
        return Arrays.stream(values).filter(v -> v != null && !v.isBlank()).findFirst().orElse("");
    }

    public static String capitalize(String s) {
        return s == null || s.isEmpty() ? s : Character.toUpperCase(s.charAt(0)) + s.substring(1);
    }

    /** Número guardado como texto ("1,5"); `fallback` si no se puede leer. */
    public static BigDecimal parseDecimal(String value, BigDecimal fallback) {
        try {
            return new BigDecimal(value.trim().replace(',', '.'));
        } catch (RuntimeException e) {
            return fallback;
        }
    }

    /** Para ordenar números guardados como texto ("00701"); los que no lo son, al final. */
    public static long sortableNumber(String value) {
        try {
            return Long.parseLong(value.trim());
        } catch (RuntimeException e) {
            return Long.MAX_VALUE;
        }
    }
}
