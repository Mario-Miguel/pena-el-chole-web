package com.penaelchole.backend.lotterybook;

import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.penaelchole.backend.common.BaseEntityController;

@RestController
@RequestMapping("/api/entities/TalonarioLoteria")
public class LotteryBookController extends BaseEntityController<LotteryBookRequest, LotteryBookResponse> {

    // El PATCH llega como JsonNode y lo aplica PatchApplier en el servicio
    public LotteryBookController(LotteryBookService service) {
        super(service);
    }
}
