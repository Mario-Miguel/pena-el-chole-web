package com.penaelchole.backend.member;

import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.penaelchole.backend.common.BaseEntityController;

/**
 * Endpoints REST de Member. Contrato en backend/API.md, sección "Entities".
 */
@RestController
@RequestMapping("/api/entities/Integrante")
public class MemberController extends BaseEntityController<MemberRequest, MemberResponse> {

    public MemberController(MemberService service) {
        // El PATCH llega como JsonNode y lo aplica PatchApplier en el servicio
        super(service);
    }

}
