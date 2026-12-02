package com.penaelchole.backend.usefullink;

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
 * Leer: cualquier usuario. Gestionar: los mismos cargos que puedeGestionar en
 * Enlaces.jsx (presidente y vicepresidente son ROLE_ADMIN).
 */
@Service
@PreAuthorize("hasAnyRole('ADMIN', 'SECRETARIO', 'TESORERO', 'VOCAL')")
public class UsefulLinkService
        implements BaseEntityService<UsefulLinkRequest, UsefulLinkResponse> {

    private final UsefulLinkRepository repository;
    private final PatchApplier patchApplier;

    public UsefulLinkService(UsefulLinkRepository repository, PatchApplier patchApplier) {
        this.repository = repository;
        this.patchApplier = patchApplier;
    }

    @Override
    @Transactional(readOnly = true)
    @PreAuthorize("isAuthenticated()")
    public List<UsefulLinkResponse> list(ListQuery query) {
        return repository
                .findAll(Filters.<UsefulLink>byEquality(query.filters()), query.toPageable(UsefulLink.class))
                .map(UsefulLinkResponse::from).toList();
    }

    @Override
    @Transactional(readOnly = true)
    @PreAuthorize("isAuthenticated()")
    public UsefulLinkResponse get(String id) {
        return UsefulLinkResponse.from(find(id));
    }

    @Override
    @Transactional
    public UsefulLinkResponse insert(UsefulLinkRequest request) {
        return UsefulLinkResponse.from(repository.saveAndFlush(toEntity(request)));
    }

    @Override
    @Transactional
    public List<UsefulLinkResponse> bulkInsert(List<UsefulLinkRequest> request) {
        List<UsefulLink> links = request.stream().map(UsefulLinkService::toEntity).toList();
        return repository.saveAllAndFlush(links).stream().map(UsefulLinkResponse::from).toList();
    }

    @Override
    @Transactional
    public UsefulLinkResponse update(String id, JsonNode changes) {
        UsefulLink link = find(id);
        patchApplier.apply(link, changes);
        return UsefulLinkResponse.from(link);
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

    private UsefulLink find(String id) {
        return repository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Enlace no encontrado"));
    }

    private static UsefulLink toEntity(UsefulLinkRequest request) {
        return new UsefulLink(request.title(), request.url(), request.description(), request.folder(),
                request.icon());
    }
}
