package com.penaelchole.backend.supplierdebt;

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
 * En Tickets.jsx (DeudasPanel) gestiona cualquiera con cargo, y los cargos no
 * son una lista cerrada, así que basta con estar identificado (igual que
 * TicketFactura). Las operaciones masivas (copia de seguridad) son solo para
 * ROLE_ADMIN.
 *
 * proveedor_id tiene que ser un Proveedor que ya exista (409 si no).
 */
@Service
@PreAuthorize("isAuthenticated()")
public class SupplierDebtService implements BaseEntityService<SupplierDebtRequest, SupplierDebtResponse> {

    private final SupplierDebtRepository repository;
    private final PatchApplier patchApplier;

    public SupplierDebtService(SupplierDebtRepository repository, PatchApplier patchApplier) {
        this.repository = repository;
        this.patchApplier = patchApplier;
    }

    @Override
    @Transactional(readOnly = true)
    public List<SupplierDebtResponse> list(ListQuery query) {
        return repository
                .findAll(Filters.<SupplierDebt>byEquality(query.filters()), query.toPageable(SupplierDebt.class))
                .map(SupplierDebtResponse::from).toList();
    }

    @Override
    @Transactional(readOnly = true)
    public SupplierDebtResponse get(String id) {
        return SupplierDebtResponse.from(find(id));
    }

    @Override
    @Transactional
    public SupplierDebtResponse insert(SupplierDebtRequest request) {
        return SupplierDebtResponse.from(repository.saveAndFlush(toEntity(request)));
    }

    @Override
    @Transactional
    @PreAuthorize("hasRole('ADMIN')")
    public List<SupplierDebtResponse> bulkInsert(List<SupplierDebtRequest> request) {
        List<SupplierDebt> debts = request.stream().map(SupplierDebtService::toEntity).toList();
        return repository.saveAllAndFlush(debts).stream().map(SupplierDebtResponse::from).toList();
    }

    @Override
    @Transactional
    public SupplierDebtResponse update(String id, JsonNode changes) {
        SupplierDebt debt = find(id);
        patchApplier.apply(debt, changes);
        repository.flush(); // para que un proveedor que no existe dé 409 aquí
        return SupplierDebtResponse.from(debt);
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

    private SupplierDebt find(String id) {
        return repository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Deuda no encontrada"));
    }

    private static SupplierDebt toEntity(SupplierDebtRequest request) {
        return new SupplierDebt(
                request.supplierId(),
                request.concept(),
                request.amount(),
                Boolean.TRUE.equals(request.paid()),
                Dates.parseDay(request.dueDate()),
                request.notes(),
                Dates.parseDay(request.paymentDate()));
    }
}
