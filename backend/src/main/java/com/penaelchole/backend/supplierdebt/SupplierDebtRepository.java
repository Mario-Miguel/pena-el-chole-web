package com.penaelchole.backend.supplierdebt;

import java.util.Collection;

import com.penaelchole.backend.common.BaseRepository;

public interface SupplierDebtRepository extends BaseRepository<SupplierDebt> {

    // Para no dejar borrar un proveedor que tiene deudas
    boolean existsBySupplierId(String supplierId);

    boolean existsBySupplierIdIn(Collection<String> supplierIds);
}
