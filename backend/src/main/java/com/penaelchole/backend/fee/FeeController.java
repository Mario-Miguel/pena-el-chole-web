package com.penaelchole.backend.fee;

import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.penaelchole.backend.common.BaseEntityController;

@RestController
@RequestMapping("/api/entities/Cuota")
public class FeeController extends BaseEntityController<FeeRequest, FeeResponse> {

    // El PATCH llega como JsonNode y lo aplica PatchApplier en el servicio
    public FeeController(FeeService service) {
        super(service);
    }
}
