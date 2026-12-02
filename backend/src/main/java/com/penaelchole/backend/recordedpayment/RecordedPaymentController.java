package com.penaelchole.backend.recordedpayment;

import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.penaelchole.backend.common.BaseEntityController;

@RestController
@RequestMapping("/api/entities/PagoRegistrado")
public class RecordedPaymentController extends BaseEntityController<RecordedPaymentRequest, RecordedPaymentResponse> {

    // El PATCH llega como JsonNode y lo aplica PatchApplier en el servicio
    public RecordedPaymentController(RecordedPaymentService service) {
        super(service);
    }
}
