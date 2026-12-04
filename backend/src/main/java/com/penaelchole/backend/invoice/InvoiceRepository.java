package com.penaelchole.backend.invoice;

import java.time.LocalDate;
import java.util.List;

import com.penaelchole.backend.common.BaseRepository;

public interface InvoiceRepository extends BaseRepository<Invoice> {
    public List<Invoice> findByDateBetween(LocalDate from, LocalDate to);
}
