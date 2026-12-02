-- Tickets y facturas de compras. items y photos son jsonb: las líneas
-- ({nombre, precio, cantidad, iva, descuento, precio_incluye_iva}) y las URLs
-- de las fotos.
CREATE TABLE invoice(
    id VARCHAR(36) PRIMARY KEY,
    type TEXT,
    name TEXT,
    supplier TEXT,
    date DATE,
    amount NUMERIC(10, 2) NOT NULL,
    -- Quién lo pagó. Si se borra el integrante el ticket se queda (es un gasto
    -- de la peña) y conserva member_name.
    member_id VARCHAR(36) REFERENCES member(id) ON DELETE SET NULL,
    member_name TEXT,
    folder TEXT,
    items JSONB NOT NULL DEFAULT '[]'::jsonb,
    photos JSONB NOT NULL DEFAULT '[]'::jsonb,
    notes TEXT,
    paid BOOLEAN NOT NULL DEFAULT false,
    payment_date DATE,
    created_date TIMESTAMPTZ NOT NULL,
    updated_date TIMESTAMPTZ NOT NULL,
    created_by_id VARCHAR(36)
);

CREATE INDEX invoice_member_id_idx ON invoice(member_id);
