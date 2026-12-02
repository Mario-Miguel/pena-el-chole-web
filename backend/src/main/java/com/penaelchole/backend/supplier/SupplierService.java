package com.penaelchole.backend.supplier;

import java.util.List;

import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.penaelchole.backend.common.BaseEntityService;
import com.penaelchole.backend.common.ConflictException;
import com.penaelchole.backend.common.Filters;
import com.penaelchole.backend.common.ListQuery;
import com.penaelchole.backend.common.PatchApplier;
import com.penaelchole.backend.common.ResourceNotFoundException;
import com.penaelchole.backend.supplierdebt.SupplierDebtRepository;

import tools.jackson.databind.JsonNode;

/**
 * En Tickets.jsx gestiona el catálogo cualquiera con cargo, y los cargos no
 * son una lista cerrada, así que basta con estar identificado (igual que
 * TicketFactura). Las operaciones masivas (copia de seguridad) son solo para
 * ROLE_ADMIN.
 *
 * Un proveedor con deudas no se puede borrar: se perdería a quién se le debe.
 */
@Service
@PreAuthorize("isAuthenticated()")
public class SupplierService implements BaseEntityService<SupplierRequest, SupplierResponse> {

    private static final String HAS_DEBTS = "Ese proveedor tiene deudas apuntadas: bórralas antes";

    private final SupplierRepository repository;
    private final SupplierDebtRepository debtRepository;
    private final PatchApplier patchApplier;

    public SupplierService(SupplierRepository repository, SupplierDebtRepository debtRepository,
            PatchApplier patchApplier) {
        this.repository = repository;
        this.debtRepository = debtRepository;
        this.patchApplier = patchApplier;
    }

    @Override
    @Transactional(readOnly = true)
    public List<SupplierResponse> list(ListQuery query) {
        return repository
                .findAll(Filters.<Supplier>byEquality(query.filters()), query.toPageable(Supplier.class))
                .map(SupplierResponse::from).toList();
    }

    @Override
    @Transactional(readOnly = true)
    public SupplierResponse get(String id) {
        return SupplierResponse.from(find(id));
    }

    @Override
    @Transactional
    public SupplierResponse insert(SupplierRequest request) {
        return SupplierResponse.from(repository.saveAndFlush(toEntity(request)));
    }

    @Override
    @Transactional
    @PreAuthorize("hasRole('ADMIN')")
    public List<SupplierResponse> bulkInsert(List<SupplierRequest> request) {
        List<Supplier> suppliers = request.stream().map(SupplierService::toEntity).toList();
        return repository.saveAllAndFlush(suppliers).stream().map(SupplierResponse::from).toList();
    }

    // El frontend no modifica proveedores; con el PATCH se puede corregir el
    // nombre o la categoría (las deudas van por id y no cambian)
    @Override
    @Transactional
    public SupplierResponse update(String id, JsonNode changes) {
        Supplier supplier = find(id);
        patchApplier.apply(supplier, changes);
        repository.flush(); // para que un nombre repetido dé 409 aquí
        return SupplierResponse.from(supplier);
    }

    @Override
    @Transactional
    @PreAuthorize("hasRole('ADMIN')")
    public void delete(String id) {
        if (debtRepository.existsBySupplierId(id)) {
            throw new ConflictException(HAS_DEBTS);
        }
        repository.deleteById(id);
    }

    @Override
    @Transactional
    @PreAuthorize("hasRole('ADMIN')")
    public void bulkDelete(List<String> ids) {
        if (debtRepository.existsBySupplierIdIn(ids)) {
            throw new ConflictException(HAS_DEBTS);
        }
        repository.deleteAllById(ids);
    }

    private Supplier find(String id) {
        return repository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Proveedor no encontrado"));
    }

    private static Supplier toEntity(SupplierRequest request) {
        return new Supplier(request.name(), request.category());
    }
}
