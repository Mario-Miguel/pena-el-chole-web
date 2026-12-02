package com.penaelchole.backend.beerconsumption;

import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.penaelchole.backend.common.BaseEntityController;

@RestController
@RequestMapping("/api/entities/ConsumoCerveza")
public class BeerConsumptionController
        extends BaseEntityController<BeerConsumptionRequest, BeerConsumptionResponse> {

    // El PATCH llega como JsonNode y lo aplica PatchApplier en el servicio
    public BeerConsumptionController(BeerConsumptionService service) {
        super(service);
    }

}
