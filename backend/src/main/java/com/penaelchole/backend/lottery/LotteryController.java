package com.penaelchole.backend.lottery;

import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.penaelchole.backend.common.BaseEntityController;

@RestController
@RequestMapping("/api/entities/Loteria")
public class LotteryController extends BaseEntityController<LotteryRequest, LotteryResponse> {

    public LotteryController(LotteryService service) {
        super(service);
    }
}
