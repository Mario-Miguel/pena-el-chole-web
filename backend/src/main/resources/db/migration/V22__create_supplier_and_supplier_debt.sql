-- Catálogo de tiendas / proveedores (Proveedor) y deudas con ellos
-- (DeudaProveedor). Una deuda solo guarda el id del proveedor: para apuntar
-- una deuda el proveedor tiene que existir antes en el catálogo.
CREATE TABLE supplier(
    id VARCHAR(36) PRIMARY KEY,
    name TEXT NOT NULL,
    -- supermercado, ferreteria, bodega... (PROV_CATS en Tickets.jsx)
    category TEXT NOT NULL DEFAULT 'otro',
    created_date TIMESTAMPTZ NOT NULL,
    updated_date TIMESTAMPTZ NOT NULL,
    created_by_id VARCHAR(36)
);

-- Sin proveedores repetidos ("Mercadona" y "mercadona " son el mismo)
CREATE UNIQUE INDEX supplier_name_key ON supplier(lower(btrim(name)));

CREATE TABLE supplier_debt(
    id VARCHAR(36) PRIMARY KEY,
    -- Sin ON DELETE: un proveedor con deudas no se puede borrar (se perdería
    -- a quién se le debe)
    supplier_id VARCHAR(36) NOT NULL REFERENCES supplier(id),
    concept TEXT,
    amount NUMERIC(10, 2) NOT NULL CHECK (amount > 0),
    paid BOOLEAN NOT NULL DEFAULT false,
    due_date DATE,
    notes TEXT,
    created_date TIMESTAMPTZ NOT NULL,
    updated_date TIMESTAMPTZ NOT NULL,
    created_by_id VARCHAR(36)
);

CREATE INDEX supplier_debt_supplier_id_idx ON supplier_debt(supplier_id);
