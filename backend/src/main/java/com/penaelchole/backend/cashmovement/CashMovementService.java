package com.penaelchole.backend.cashmovement;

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
 * Leer: cualquier usuario (Libro de caja, Contabilidad, el dashboard).
 * Gestionar: presidente, vicepresidente, admin (ROLE_ADMIN) y el tesorero,
 * como puedeEditar en LibroCajaContent.jsx. Las operaciones masivas (copia de
 * seguridad) son solo para ROLE_ADMIN.
 */
@Service
@PreAuthorize("hasAnyRole('ADMIN', 'TESORERO')")
public class CashMovementService implements BaseEntityService<CashMovementRequest, CashMovementResponse> {

    private final CashMovementRepository repository;
    private final PatchApplier patchApplier;

    public CashMovementService(CashMovementRepository repository, PatchApplier patchApplier) {
        this.repository = repository;
        this.patchApplier = patchApplier;
    }

    @Override
    @Transactional(readOnly = true)
    @PreAuthorize("isAuthenticated()")
    public List<CashMovementResponse> list(ListQuery query) {
        return repository
                .findAll(Filters.<CashMovement>byEquality(query.filters()), query.toPageable(CashMovement.class))
                .map(CashMovementResponse::from).toList();
    }

    @Override
    @Transactional(readOnly = true)
    @PreAuthorize("isAuthenticated()")
    public CashMovementResponse get(String id) {
        return CashMovementResponse.from(find(id));
    }

    @Override
    @Transactional
    public CashMovementResponse insert(CashMovementRequest request) {
        return CashMovementResponse.from(repository.saveAndFlush(toEntity(request)));
    }

    @Override
    @Transactional
    @PreAuthorize("hasRole('ADMIN')")
    public List<CashMovementResponse> bulkInsert(List<CashMovementRequest> request) {
        List<CashMovement> cashMovements = request.stream().map(CashMovementService::toEntity).toList();
        return repository.saveAllAndFlush(cashMovements).stream().map(CashMovementResponse::from).toList();
    }

    // El frontend no modifica movimientos, pero BaseEntityController exige el PATCH
    @Override
    @Transactional
    public CashMovementResponse update(String id, JsonNode changes) {
        CashMovement cashMovement = find(id);
        patchApplier.apply(cashMovement, changes);
        return CashMovementResponse.from(cashMovement);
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

    private CashMovement find(String id) {
        return repository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Movimiento no encontrado"));
    }

    private static CashMovement toEntity(CashMovementRequest request) {
        return new CashMovement(
                request.quantity(),
                request.type(),
                request.concept(),
                request.category(),
                Dates.parseDay(request.date()),
                request.source(),
                request.notes(),
                request.userName());
    }
}
