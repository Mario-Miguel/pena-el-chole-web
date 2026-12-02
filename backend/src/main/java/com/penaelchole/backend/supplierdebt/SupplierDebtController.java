package com.penaelchole.backend.supplierdebt;

import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.penaelchole.backend.common.BaseEntityController;

@RestController
@RequestMapping("/api/entities/DeudaProveedor")
public class SupplierDebtController extends BaseEntityController<SupplierDebtRequest, SupplierDebtResponse> {

    // El PATCH llega como JsonNode y lo aplica PatchApplier en el servicio
    public SupplierDebtController(SupplierDebtService service) {
        super(service);
    }
}
