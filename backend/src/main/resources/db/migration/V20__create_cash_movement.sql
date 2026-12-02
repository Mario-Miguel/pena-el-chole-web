-- Libro de caja (MovimientoCaja): ingresos y gastos apuntados a mano.
-- quantity lleva signo: positivo = ingreso, negativo = gasto. type siempre
-- concuerda con el signo (lo garantiza CashMovement y el CHECK de abajo), así
-- el Libro de caja (que suma quantity) y Contabilidad (que mira type) coinciden.
CREATE TABLE cash_movement(
    id VARCHAR(36) PRIMARY KEY,
    quantity NUMERIC(10, 2) NOT NULL,
    type TEXT NOT NULL,
    concept TEXT NOT NULL,
    category TEXT NOT NULL DEFAULT 'otros',
    date DATE NOT NULL,
    -- "manual" desde Contabilidad; sin valor desde el Libro de caja
    source TEXT,
    notes TEXT,
    -- Nombre libre de quien pagó o cobró (no es un integrante_id)
    user_name TEXT,
    created_date TIMESTAMPTZ NOT NULL,
    updated_date TIMESTAMPTZ NOT NULL,
    created_by_id VARCHAR(36),
    CONSTRAINT cash_movement_type_check CHECK (
        (type = 'ingreso' AND quantity > 0) OR (type = 'gasto' AND quantity < 0))
);

CREATE INDEX cash_movement_date_idx ON cash_movement(date);
