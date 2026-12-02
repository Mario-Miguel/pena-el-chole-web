package com.penaelchole.backend.lotterybookdelivery;

import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.penaelchole.backend.common.BaseEntityController;

@RestController
@RequestMapping("/api/entities/EntregaTalonario")
public class LotteryBookDeliveryController
        extends BaseEntityController<LotteryBookDeliveryRequest, LotteryBookDeliveryResponse> {

    // El PATCH llega como JsonNode y lo aplica PatchApplier en el servicio
    public LotteryBookDeliveryController(LotteryBookDeliveryService service) {
        super(service);
    }
}
