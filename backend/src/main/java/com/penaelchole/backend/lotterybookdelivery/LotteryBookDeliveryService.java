package com.penaelchole.backend.lotterybookdelivery;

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
 * Historial de entregas: el frontend solo crea y lista.
 *
 * Leer: cualquier usuario (son los mismos datos que TalonarioLoteria).
 * Crear: los cargos que gestionan la lotería (CARGOS_EDIT en Loteria.jsx:
 * ROLE_ADMIN, secretario, tesorero y vocal).
 * Modificar (solo las notas), borrar y las operaciones masivas (copia de
 * seguridad): solo ROLE_ADMIN, para que el historial no se toque.
 */
@Service
@PreAuthorize("hasAnyRole('ADMIN', 'SECRETARIO', 'TESORERO', 'VOCAL')")
public class LotteryBookDeliveryService
        implements BaseEntityService<LotteryBookDeliveryRequest, LotteryBookDeliveryResponse> {

    private final LotteryBookDeliveryRepository repository;
    private final PatchApplier patchApplier;

    public LotteryBookDeliveryService(LotteryBookDeliveryRepository repository, PatchApplier patchApplier) {
        this.repository = repository;
        this.patchApplier = patchApplier;
    }

    @Override
    @Transactional(readOnly = true)
    @PreAuthorize("isAuthenticated()")
    public List<LotteryBookDeliveryResponse> list(ListQuery query) {
        return repository
                .findAll(Filters.<LotteryBookDelivery>byEquality(query.filters()),
                        query.toPageable(LotteryBookDelivery.class))
                .map(LotteryBookDeliveryResponse::from).toList();
    }

    @Override
    @Transactional(readOnly = true)
    @PreAuthorize("isAuthenticated()")
    public LotteryBookDeliveryResponse get(String id) {
        return LotteryBookDeliveryResponse.from(find(id));
    }

    @Override
    @Transactional
    public LotteryBookDeliveryResponse insert(LotteryBookDeliveryRequest request) {
        return LotteryBookDeliveryResponse.from(repository.saveAndFlush(toEntity(request)));
    }

    @Override
    @Transactional
    @PreAuthorize("hasRole('ADMIN')")
    public List<LotteryBookDeliveryResponse> bulkInsert(List<LotteryBookDeliveryRequest> request) {
        List<LotteryBookDelivery> deliveries = request.stream().map(LotteryBookDeliveryService::toEntity).toList();
        return repository.saveAllAndFlush(deliveries).stream().map(LotteryBookDeliveryResponse::from).toList();
    }

    @Override
    @Transactional
    @PreAuthorize("hasRole('ADMIN')")
    public LotteryBookDeliveryResponse update(String id, JsonNode changes) {
        LotteryBookDelivery delivery = find(id);
        patchApplier.apply(delivery, changes);
        return LotteryBookDeliveryResponse.from(delivery);
    }

    @Override
    @Transactional
    @PreAuthorize("hasRole('ADMIN')")
    public void delete(String id) {
        repository.deleteById(id);
    }

    @Override
    @Transactional
    @PreAuthorize("hasRole('ADMIN')")
    public void bulkDelete(List<String> ids) {
        repository.deleteAllById(ids);
    }

    private LotteryBookDelivery find(String id) {
        return repository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Entrega no encontrada"));
    }

    private static LotteryBookDelivery toEntity(LotteryBookDeliveryRequest request) {
        return new LotteryBookDelivery(
                request.lotteryId(),
                request.lotteryName(),
                request.bookId(),
                request.memberId(),
                request.memberName(),
                request.firstNumber(),
                request.lastNumber(),
                request.assignedQuantity(),
                request.soldQuantity(),
                request.deliveryDate(),
                request.notes());
    }
}
