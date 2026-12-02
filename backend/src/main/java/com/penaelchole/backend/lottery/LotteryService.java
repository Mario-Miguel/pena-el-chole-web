package com.penaelchole.backend.lottery;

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
 * Leer: cualquier usuario (Loteria, Contabilidad, el dashboard).
 * Gestionar: los cargos de CARGOS_EDIT en Loteria.jsx (presidente y
 * vicepresidente son ROLE_ADMIN, más secretario, tesorero y vocal).
 * Las operaciones masivas (copia de seguridad) son solo para ROLE_ADMIN.
 */
@Service
@PreAuthorize("hasAnyRole('ADMIN', 'SECRETARIO', 'TESORERO', 'VOCAL')")
public class LotteryService implements BaseEntityService<LotteryRequest, LotteryResponse> {

    private final LotteryRepository repository;
    private final PatchApplier patchApplier;

    public LotteryService(LotteryRepository repository, PatchApplier patchApplier) {
        this.repository = repository;
        this.patchApplier = patchApplier;
    }

    @Override
    @Transactional(readOnly = true)
    @PreAuthorize("isAuthenticated()")
    public List<LotteryResponse> list(ListQuery query) {
        return repository
                .findAll(Filters.<Lottery>byEquality(query.filters()), query.toPageable(Lottery.class))
                .map(LotteryResponse::from).toList();
    }

    @Override
    @Transactional(readOnly = true)
    @PreAuthorize("isAuthenticated()")
    public LotteryResponse get(String id) {
        return LotteryResponse.from(find(id));
    }

    @Override
    @Transactional
    public LotteryResponse insert(LotteryRequest request) {
        return LotteryResponse.from(repository.saveAndFlush(toEntity(request)));
    }

    @Override
    @Transactional
    @PreAuthorize("hasRole('ADMIN')")
    public List<LotteryResponse> bulkInsert(List<LotteryRequest> request) {
        List<Lottery> lotteries = request.stream().map(LotteryService::toEntity).toList();
        return repository.saveAllAndFlush(lotteries).stream().map(LotteryResponse::from).toList();
    }

    @Override
    @Transactional
    public LotteryResponse update(String id, JsonNode changes) {
        Lottery lottery = find(id);
        patchApplier.apply(lottery, changes);
        return LotteryResponse.from(lottery);
    }

    // Loteria.jsx borra antes los talonarios de la lotería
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

    private Lottery find(String id) {
        return repository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Lotería no encontrada"));
    }

    private static Lottery toEntity(LotteryRequest request) {
        return new Lottery(
                request.name(),
                request.description(),
                request.status(),
                Dates.parseDay(request.dueDate()),
                request.lotteryNumber(),
                request.floatPrice(),
                request.sharePrice(),
                request.totalTickets(),
                request.ticketImageUrl());
    }
}
