package com.penaelchole.backend.finance;

import java.time.LocalDate;
import java.time.YearMonth;

/** Periodo de un informe: de `from` a `to`, los dos días incluidos. */
public record ReportPeriod(LocalDate from, LocalDate to) {

    public ReportPeriod {
        if (from == null || to == null || from.isAfter(to)) {
            throw new IllegalArgumentException("El periodo no es válido: la fecha de inicio va después de la de fin");
        }
    }

    /** false si la fecha es null. */
    public boolean contains(LocalDate date) {
        return date != null && !date.isBefore(from) && !date.isAfter(to);
    }

    public boolean contains(YearMonth month) {
        return !month.isBefore(YearMonth.from(from)) && !month.isAfter(YearMonth.from(to));
    }
}
