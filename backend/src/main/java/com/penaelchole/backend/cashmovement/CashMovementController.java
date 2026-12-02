package com.penaelchole.backend.cashmovement;

import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.penaelchole.backend.common.BaseEntityController;

@RestController
@RequestMapping("/api/entities/MovimientoCaja")
public class CashMovementController extends BaseEntityController<CashMovementRequest, CashMovementResponse> {

    public CashMovementController(CashMovementService service) {
        super(service);
    }

}
