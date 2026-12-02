package com.penaelchole.backend.appconfig;

import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.penaelchole.backend.common.BaseEntityController;

@RestController
@RequestMapping("/api/entities/AppConfig")
public class AppConfigController extends BaseEntityController<AppConfigRequest, AppConfigResponse> {

    public AppConfigController(AppConfigService service) {
        // El PATCH llega como JsonNode y lo aplica PatchApplier en el servicio
        super(service);
    }

}
