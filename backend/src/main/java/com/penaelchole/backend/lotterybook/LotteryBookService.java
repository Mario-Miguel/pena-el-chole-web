package com.penaelchole.backend.lotterybook;

import java.util.List;
import java.util.Objects;
import java.util.Set;

import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.penaelchole.backend.common.BaseEntityService;
import com.penaelchole.backend.common.Filters;
import com.penaelchole.backend.common.ListQuery;
import com.penaelchole.backend.common.PatchApplier;
import com.penaelchole.backend.common.ResourceNotFoundException;

import tools.jackson.databind.JsonNode;

/**
 * Leer: cualquier usuario (Mis talonarios, Contabilidad, el dashboard).
 * Gestionar: los cargos de CARGOS_EDIT en Loteria.jsx (presidente y
 * vicepresidente son ROLE_ADMIN, más secretario, tesorero y vocal).
 *
 * Un talonario puede ser de alguien de fuera de la peña (externo: true): no
 * tiene integrante y el nombre del titular es obligatorio. Solo lo gestionan
 * los cargos (no hay dueño que pueda cambiar sus vendidas).
 *
 * Además, cada integrante puede apuntar cuántas papeletas ha vendido de sus
 * propios talonarios (MiTalonarioCard hace PATCH { cantidad_vendida }). Nada
 * más. Las operaciones masivas (copia de seguridad) son solo para ROLE_ADMIN.
 */
@Service
@PreAuthorize("hasAnyRole('ADMIN', 'SECRETARIO', 'TESORERO', 'VOCAL')")
public class LotteryBookService implements BaseEntityService<LotteryBookRequest, LotteryBookResponse> {

    private static final Set<String> MANAGER_ROLES = Set.of("ROLE_ADMIN", "ROLE_SECRETARIO", "ROLE_TESORERO",
            "ROLE_VOCAL");

    // Lo único que puede cambiar el dueño del talonario
    private static final Set<String> OWNER_FIELDS = Set.of("cantidad_vendida");

    private final LotteryBookRepository repository;
    private final PatchApplier patchApplier;

    public LotteryBookService(LotteryBookRepository repository, PatchApplier patchApplier) {
        this.repository = repository;
        this.patchApplier = patchApplier;
    }

    @Override
    @Transactional(readOnly = true)
    @PreAuthorize("isAuthenticated()")
    public List<LotteryBookResponse> list(ListQuery query) {
        return repository
                .findAll(Filters.<LotteryBook>byEquality(query.filters()), query.toPageable(LotteryBook.class))
                .map(LotteryBookResponse::from).toList();
    }

    @Override
    @Transactional(readOnly = true)
    @PreAuthorize("isAuthenticated()")
    public LotteryBookResponse get(String id) {
        return LotteryBookResponse.from(find(id));
    }

    @Override
    @Transactional
    public LotteryBookResponse insert(LotteryBookRequest request) {
        return LotteryBookResponse.from(repository.saveAndFlush(toEntity(request)));
    }

    @Override
    @Transactional
    @PreAuthorize("hasRole('ADMIN')")
    public List<LotteryBookResponse> bulkInsert(List<LotteryBookRequest> request) {
        List<LotteryBook> books = request.stream().map(LotteryBookService::toEntity).toList();
        return repository.saveAllAndFlush(books).stream().map(LotteryBookResponse::from).toList();
    }

    @Override
    @Transactional
    @PreAuthorize("isAuthenticated()")
    public LotteryBookResponse update(String id, JsonNode changes) {
        LotteryBook book = find(id);
        if (!isManager()) {
            checkOwnSale(book, changes);
        }
        patchApplier.apply(book, changes);
        return LotteryBookResponse.from(book);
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

    /** Un integrante sin cargo solo puede cambiar las vendidas de sus talonarios. */
    private static void checkOwnSale(LotteryBook book, JsonNode changes) {
        if (book.getMemberId() == null || !Objects.equals(book.getMemberId(), currentUserId())) {
            throw new AccessDeniedException("Solo puedes modificar tus propios talonarios");
        }
        if (!OWNER_FIELDS.containsAll(changes.propertyNames())) {
            throw new AccessDeniedException("Solo puedes cambiar cuántas papeletas has vendido");
        }
    }

    private static boolean isManager() {
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        return auth != null && auth.getAuthorities().stream()
                .anyMatch(a -> MANAGER_ROLES.contains(a.getAuthority()));
    }

    // El "sub" del token es el id del integrante (ver TokenService)
    private static String currentUserId() {
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        return auth == null ? null : auth.getName();
    }

    private LotteryBook find(String id) {
        return repository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Talonario no encontrado"));
    }

    private static LotteryBook toEntity(LotteryBookRequest request) {
        boolean delivered = Boolean.TRUE.equals(request.delivered());
        boolean returned = Boolean.TRUE.equals(request.returned());
        if (Boolean.TRUE.equals(request.external())) {
            if (request.memberId() != null && !request.memberId().isBlank()) {
                throw new IllegalArgumentException("Un talonario externo no puede tener integrante");
            }
            return LotteryBook.forExternal(
                    request.lotteryId(),
                    request.memberName(),
                    request.contact(),
                    request.firstNumber(),
                    request.lastNumber(),
                    request.assignedQuantity(),
                    request.soldQuantity(),
                    request.returnedQuantity(),
                    delivered,
                    returned);
        }
        if (request.memberId() == null || request.memberId().isBlank()) {
            throw new IllegalArgumentException("El integrante no puede estar vacío");
        }
        LotteryBook book = new LotteryBook(
                request.lotteryId(),
                request.memberId(),
                request.memberName(),
                request.firstNumber(),
                request.lastNumber(),
                request.assignedQuantity(),
                request.soldQuantity(),
                request.returnedQuantity(),
                delivered,
                returned);
        book.setContact(request.contact());
        return book;
    }
}
