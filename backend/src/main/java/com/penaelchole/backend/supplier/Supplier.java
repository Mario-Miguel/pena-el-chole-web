package com.penaelchole.backend.supplier;

import com.penaelchole.backend.common.ApiName;
import com.penaelchole.backend.common.BaseEntity;
import com.penaelchole.backend.finance.FinanceChangeListener;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EntityListeners;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;

/**
 * Tienda o proveedor del catálogo (Tickets.jsx, "Tiendas / Proveedores").
 * Las deudas con proveedores (DeudaProveedor) solo pueden apuntar a uno de
 * estos. El nombre no se puede repetir (índice supplier_name_key).
 */
@Entity
@EntityListeners(FinanceChangeListener.class)
public class Supplier extends BaseEntity {

    public static final String DEFAULT_CATEGORY = "otro";

    @Column(nullable = false)
    @ApiName("nombre")
    @NotBlank(message = "El nombre del proveedor no puede estar vacío")
    private String name;

    // Las de PROV_CATS en Tickets.jsx
    @Column(nullable = false)
    @ApiName("categoria")
    @Pattern(regexp = "supermercado|ferreteria|bodega|material_obra|imprenta|hosteleria|servicio|otro",
            message = "Categoría de proveedor no válida")
    private String category;

    protected Supplier() {
    }

    public Supplier(String name, String category) {
        setName(name);
        setCategory(category);
    }

    public String getName() {
        return name;
    }

    public void setName(String name) {
        this.name = name == null ? null : name.strip();
    }

    public String getCategory() {
        return category;
    }

    // null o "" -> "otro", como el valor por defecto del formulario
    public void setCategory(String category) {
        this.category = category == null || category.isBlank() ? DEFAULT_CATEGORY : category;
    }
}
