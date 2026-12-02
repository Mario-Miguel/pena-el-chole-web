package com.penaelchole.backend.invoice;

import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.penaelchole.backend.common.BaseEntityController;

@RestController
@RequestMapping("/api/entities/TicketFactura")
public class InvoiceController extends BaseEntityController<InvoiceRequest, InvoiceResponse> {

    // El PATCH llega como JsonNode y lo aplica PatchApplier en el servicio
    public InvoiceController(InvoiceService service) {
        super(service);
    }
}
