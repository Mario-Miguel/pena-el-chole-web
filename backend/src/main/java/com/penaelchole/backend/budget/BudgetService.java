package com.penaelchole.backend.budget;

import java.util.List;

import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.penaelchole.backend.common.BaseEntityService;
import com.penaelchole.backend.common.Filters;
import com.penaelchole.backend.common.ListQuery;
import com.penaelchole.backend.common.PatchApplier;
import com.penaelchole.backend.common.ResourceNotFoundException;

import tools.jackson.databind.JsonNode;

/**
 * Leer: cualquier usuario (Finanzas y Panel de cargos lo enseñan a todos).
 * Gestionar: presidente, vicepresidente y admin (ROLE_ADMIN) y el tesorero,
 * como CARGOS_FINANZAS en el frontend (PresupuestoContent.tsx y
 * PanelPresupuesto.jsx).
 */
@Service
@PreAuthorize("hasAnyRole('ADMIN', 'TESORERO')")
public class BudgetService implements BaseEntityService<BudgetRequest, BudgetResponse> {

    private final BudgetRepository repository;
    private final PatchApplier patchApplier;

    public BudgetService(BudgetRepository repository, PatchApplier patchApplier) {
        this.repository = repository;
        this.patchApplier = patchApplier;
    }

    @Override
    @Transactional(readOnly = true)
    @PreAuthorize("isAuthenticated()")
    public List<BudgetResponse> list(ListQuery query) {
        return repository
                .findAll(Filters.<Budget>byEquality(query.filters()), query.toPageable(Budget.class))
                .map(BudgetResponse::from).toList();
    }

    @Override
    @Transactional(readOnly = true)
    @PreAuthorize("isAuthenticated()")
    public BudgetResponse get(String id) {
        return BudgetResponse.from(find(id));
    }

    @Override
    @Transactional
    public BudgetResponse insert(BudgetRequest request) {
        return BudgetResponse.from(repository.saveAndFlush(toEntity(request)));
    }

    @Override
    @Transactional
    public List<BudgetResponse> bulkInsert(List<BudgetRequest> request) {
        List<Budget> budgets = request.stream().map(BudgetService::toEntity).toList();
        return repository.saveAllAndFlush(budgets).stream().map(BudgetResponse::from).toList();
    }

    @Override
    @Transactional
    public BudgetResponse update(String id, JsonNode changes) {
        Budget budget = find(id);
        patchApplier.apply(budget, changes);
        repository.flush(); // para que un año repetido dé 409 aquí
        return BudgetResponse.from(budget);
    }

    @Override
    @Transactional
    public void delete(String id) {
        repository.deleteById(id);
    }

    @Override
    @Transactional
    public void bulkDelete(List<String> ids) {
        repository.deleteAllById(ids);
    }

    private Budget find(String id) {
        return repository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Presupuesto no encontrado"));
    }

    private static Budget toEntity(BudgetRequest request) {
        return new Budget(request.year(), request.expenseItems(), request.incomes());
    }
}
