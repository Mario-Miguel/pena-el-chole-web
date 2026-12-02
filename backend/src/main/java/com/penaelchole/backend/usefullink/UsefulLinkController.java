package com.penaelchole.backend.usefullink;

import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.penaelchole.backend.common.BaseEntityController;

@RestController
@RequestMapping("/api/entities/EnlaceUtil")
public class UsefulLinkController
        extends BaseEntityController<UsefulLinkRequest, UsefulLinkResponse> {

    // El PATCH llega como JsonNode y lo aplica PatchApplier en el servicio
    public UsefulLinkController(UsefulLinkService service) {
        super(service);
    }
}
