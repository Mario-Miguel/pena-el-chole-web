package com.penaelchole.backend.appconfig;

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

@Service
@PreAuthorize("hasRole('ADMIN')")
public class AppConfigService implements BaseEntityService<AppConfigRequest, AppConfigResponse> {
    private final AppConfigRepository repository;
    private final PatchApplier patchApplier;

    public AppConfigService(AppConfigRepository repository, PatchApplier patchApplier) {
        this.repository = repository;
        this.patchApplier = patchApplier;
    }

    @Override
    @Transactional(readOnly = true)
    @PreAuthorize("isAuthenticated()")
    public List<AppConfigResponse> list(ListQuery query) {
        return repository.findAll(
                Filters.<AppConfig>byEquality(query.filters()),
                query.toPageable(AppConfig.class)).map(AppConfigResponse::from).toList();
    }

    @Override
    @Transactional(readOnly = true)
    @PreAuthorize("isAuthenticated()")
    public AppConfigResponse get(String id) {
        AppConfig config = repository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Configuración no encontrada"));
        return AppConfigResponse.from(config);
    }

    @Override
    @Transactional
    public AppConfigResponse insert(AppConfigRequest request) {
        AppConfig config = toEntity(request);
        return AppConfigResponse.from(repository.saveAndFlush(config));
    }

    @Override
    @Transactional
    public List<AppConfigResponse> bulkInsert(List<AppConfigRequest> request) {
        List<AppConfig> configs = request.stream().map(r -> toEntity(r)).toList();
        return repository.saveAllAndFlush(configs).stream().map(AppConfigResponse::from).toList();
    }

    @Override
    @Transactional
    public AppConfigResponse update(String id, JsonNode changes) {
        AppConfig appConfig = repository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Configuración no encontrada"));

        // La clave es @ReadOnly (PatchApplier también lo comprueba), pero aquí se
        // mantiene el mensaje de siempre: "La clave no se puede modificar"
        JsonNode key = changes.get("clave");
        if (key != null && !(key.isString() && key.asString().equals(appConfig.getKey()))) {
            throw new IllegalArgumentException("La clave no se puede modificar");
        }
        patchApplier.apply(appConfig, changes);
        return AppConfigResponse.from(appConfig);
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

    private AppConfig toEntity(AppConfigRequest request) {
        AppConfig config = new AppConfig(request.key(), request.value());
        return config;
    }

}
