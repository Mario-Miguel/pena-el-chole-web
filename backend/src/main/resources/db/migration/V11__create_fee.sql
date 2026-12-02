-- Cuotas de los integrantes. member_name es una copia del nombre que guarda el
-- frontend para no tener que cruzar con member al listar.
CREATE TABLE fee(
    id VARCHAR(36) PRIMARY KEY,
    -- Sin ON DELETE: no se puede borrar un integrante que tiene cuotas
    -- (desaparecerían ingresos de Contabilidad). Da 409.
    member_id VARCHAR(36) NOT NULL REFERENCES member(id),
    member_name TEXT NOT NULL,
    concept TEXT NOT NULL,
    amount NUMERIC(10, 2) NOT NULL,
    paid BOOLEAN NOT NULL DEFAULT false,
    payment_date DATE,
    created_date TIMESTAMPTZ NOT NULL,
    updated_date TIMESTAMPTZ NOT NULL,
    created_by_id VARCHAR(36)
);

CREATE INDEX fee_member_id_idx ON fee(member_id);
