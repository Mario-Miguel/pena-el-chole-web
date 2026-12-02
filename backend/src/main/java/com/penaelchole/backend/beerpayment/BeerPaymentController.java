package com.penaelchole.backend.beerpayment;

import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.penaelchole.backend.common.BaseEntityController;

@RestController
@RequestMapping("/api/entities/CervezaPago")
public class BeerPaymentController
        extends BaseEntityController<BeerPaymentRequest, BeerPaymentResponse> {

    // El PATCH llega como JsonNode y lo aplica PatchApplier en el servicio
    public BeerPaymentController(BeerPaymentService service) {
        super(service);
    }
}
