package com.penaelchole.backend.invoice;

import java.util.List;

import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.penaelchole.backend.common.BaseEntityService;
import com.penaelchole.backend.common.Dates;
import com.penaelchole.backend.common.Filters;
import com.penaelchole.backend.common.ListQuery;
import com.penaelchole.backend.common.PatchApplier;
import com.penaelchole.backend.common.ResourceNotFoundException;

import tools.jackson.databind.JsonNode;

/**
 * En Tickets.jsx puede gestionar cualquiera con cargo, y los cargos no son
 * una lista cerrada, así que aquí basta con estar identificado. Las
 * operaciones masivas (copia de seguridad) son solo para ROLE_ADMIN.
 */
@Service
@PreAuthorize("isAuthenticated()")
public class InvoiceService implements BaseEntityService<InvoiceRequest, InvoiceResponse> {

    private final InvoiceRepository repository;
    private final PatchApplier patchApplier;

    public InvoiceService(InvoiceRepository repository, PatchApplier patchApplier) {
        this.repository = repository;
        this.patchApplier = patchApplier;
    }

    @Override
    @Transactional(readOnly = true)
    public List<InvoiceResponse> list(ListQuery query) {
        return repository
                .findAll(Filters.<Invoice>byEquality(query.filters()), query.toPageable(Invoice.class))
                .map(InvoiceResponse::from).toList();
    }

    @Override
    @Transactional(readOnly = true)
    public InvoiceResponse get(String id) {
        return InvoiceResponse.from(find(id));
    }

    @Override
    @Transactional
    public InvoiceResponse insert(InvoiceRequest request) {
        return InvoiceResponse.from(repository.saveAndFlush(toEntity(request)));
    }

    @Override
    @Transactional
    @PreAuthorize("hasRole('ADMIN')")
    public List<InvoiceResponse> bulkInsert(List<InvoiceRequest> request) {
        List<Invoice> invoices = request.stream().map(InvoiceService::toEntity).toList();
        return repository.saveAllAndFlush(invoices).stream().map(InvoiceResponse::from).toList();
    }

    @Override
    @Transactional
    public InvoiceResponse update(String id, JsonNode changes) {
        Invoice invoice = find(id);
        patchApplier.apply(invoice, changes);
        return InvoiceResponse.from(invoice);
    }

    @Override
    @Transactional
    public void delete(String id) {
        repository.deleteById(id);
    }

    @Override
    @Transactional
    @PreAuthorize("hasRole('ADMIN')")
    public void bulkDelete(List<String> ids) {
        repository.deleteAllById(ids);
    }

    private Invoice find(String id) {
        return repository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Ticket no encontrado"));
    }

    private static Invoice toEntity(InvoiceRequest request) {
        return new Invoice(
                request.type(),
                request.name(),
                request.supplier(),
                Dates.parseDay(request.date()),
                request.amount(),
                request.memberId(),
                request.memberName(),
                request.folder(),
                request.items(),
                request.photos(),
                request.notes(),
                Boolean.TRUE.equals(request.paid()),
                Dates.parseDay(request.paymentDate()));
    }
}
