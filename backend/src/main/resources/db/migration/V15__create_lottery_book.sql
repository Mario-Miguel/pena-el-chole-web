-- Talonarios de lotería: un rango de papeletas de una lotería asignado a un
-- integrante. member_name es una copia del nombre que guarda el frontend.
CREATE TABLE lottery_book(
    id VARCHAR(36) PRIMARY KEY,
    -- Sin clave foránea de momento: la tabla lottery (Loteria) todavía no
    -- existe. Se añadirá la FK con un ALTER TABLE cuando se implemente Loteria.
    lottery_id VARCHAR(36) NOT NULL,
    -- Si se borra el integrante el talonario se queda (sus ventas cuentan como
    -- ingresos en Contabilidad y su rango de números sigue ocupado) y conserva
    -- member_name. Por eso la columna admite NULL aunque al crear es obligatoria.
    member_id VARCHAR(36) REFERENCES member(id) ON DELETE SET NULL,
    member_name TEXT,
    -- Texto por si los números llevan ceros a la izquierda ("00701")
    first_number TEXT,
    last_number TEXT,
    assigned_quantity INTEGER NOT NULL DEFAULT 0,
    sold_quantity INTEGER NOT NULL DEFAULT 0,
    returned_quantity INTEGER NOT NULL DEFAULT 0,
    delivered BOOLEAN NOT NULL DEFAULT false,
    returned BOOLEAN NOT NULL DEFAULT false,
    created_date TIMESTAMPTZ NOT NULL,
    updated_date TIMESTAMPTZ NOT NULL,
    created_by_id VARCHAR(36)
);

CREATE INDEX lottery_book_lottery_id_idx ON lottery_book(lottery_id);
CREATE INDEX lottery_book_member_id_idx ON lottery_book(member_id);
