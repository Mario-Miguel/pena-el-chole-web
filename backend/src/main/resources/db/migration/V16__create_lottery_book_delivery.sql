-- Historial de entregas de talonarios. Es una copia de cómo estaba el
-- talonario al entregarlo (números, vendidas, nombres), así que tiene que
-- sobrevivir aunque se borre el talonario, el integrante o la lotería.
CREATE TABLE lottery_book_delivery(
    id VARCHAR(36) PRIMARY KEY,
    -- Sin clave foránea de momento: la tabla lottery (Loteria) todavía no
    -- existe. Se añadirá la FK con un ALTER TABLE cuando se implemente Loteria
    -- (con ON DELETE SET NULL, como las demás de esta tabla).
    lottery_id VARCHAR(36),
    lottery_name TEXT,
    -- Al borrar el talonario la entrega se queda en el historial
    book_id VARCHAR(36) REFERENCES lottery_book(id) ON DELETE SET NULL,
    -- Al borrar el integrante la entrega se queda y conserva member_name
    member_id VARCHAR(36) REFERENCES member(id) ON DELETE SET NULL,
    member_name TEXT,
    first_number TEXT,
    last_number TEXT,
    assigned_quantity INTEGER,
    sold_quantity INTEGER,
    delivery_date TIMESTAMPTZ NOT NULL,
    notes TEXT,
    created_date TIMESTAMPTZ NOT NULL,
    updated_date TIMESTAMPTZ NOT NULL,
    created_by_id VARCHAR(36)
);

CREATE INDEX lottery_book_delivery_lottery_id_idx ON lottery_book_delivery(lottery_id);
CREATE INDEX lottery_book_delivery_book_id_idx ON lottery_book_delivery(book_id);
CREATE INDEX lottery_book_delivery_member_id_idx ON lottery_book_delivery(member_id);
