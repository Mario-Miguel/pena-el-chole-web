package com.penaelchole.backend.budget;

import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.penaelchole.backend.common.BaseEntityController;

@RestController
@RequestMapping("/api/entities/Presupuesto")
public class BudgetController extends BaseEntityController<BudgetRequest, BudgetResponse> {

    // El PATCH llega como JsonNode y lo aplica PatchApplier en el servicio
    public BudgetController(BudgetService service) {
        super(service);
    }
}
