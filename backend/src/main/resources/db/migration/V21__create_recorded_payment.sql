-- Pagos que hace una persona para saldar lo que debe de las compras
-- (PagoRegistrado). El frontend cuadra las cuentas por nombre (persona =
-- comprador_nombre de ItemCompra) y también registra pagos de gente de fuera
-- de la peña, así que el nombre se guarda siempre y el integrante es opcional.
CREATE TABLE recorded_payment(
    id VARCHAR(36) PRIMARY KEY,
    amount NUMERIC(10, 2) NOT NULL CHECK (amount > 0),
    person TEXT NOT NULL,
    -- El integrante que paga; NULL si es alguien de fuera. Al borrar el
    -- integrante el pago se queda (cuenta en Contabilidad) y conserva person.
    member_id VARCHAR(36) REFERENCES member(id) ON DELETE SET NULL,
    -- Quién lo apuntó: el usuario de la sesión. NULL para el usuario __admin__,
    -- que no es un integrante.
    recorded_by TEXT,
    recorded_by_id VARCHAR(36) REFERENCES member(id) ON DELETE SET NULL,
    created_date TIMESTAMPTZ NOT NULL,
    updated_date TIMESTAMPTZ NOT NULL,
    created_by_id VARCHAR(36)
);

CREATE INDEX recorded_payment_member_id_idx ON recorded_payment(member_id);
CREATE INDEX recorded_payment_recorded_by_id_idx ON recorded_payment(recorded_by_id);
