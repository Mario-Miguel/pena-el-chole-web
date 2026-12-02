-- Campañas de lotería (Loteria). Los talonarios (lottery_book) apuntan aquí
-- con lottery_id, pero de momento sin clave foránea (ver V15).
CREATE TABLE lottery(
    id VARCHAR(36) PRIMARY KEY,
    name TEXT NOT NULL,
    description TEXT,
    -- "activa" o "cerrada"
    status TEXT NOT NULL DEFAULT 'activa',
    -- Opcional: el formulario la deja vacía si no se sabe
    due_date DATE,
    -- Texto: un número de lotería puede empezar por 0 ("04512")
    lottery_number TEXT,
    float_price NUMERIC(10, 2) NOT NULL DEFAULT 0,
    share_price NUMERIC(10, 2) NOT NULL DEFAULT 1,
    total_tickets INTEGER NOT NULL DEFAULT 0,
    ticket_image_url TEXT,
    created_date TIMESTAMPTZ NOT NULL,
    updated_date TIMESTAMPTZ NOT NULL,
    created_by_id VARCHAR(36)
);
