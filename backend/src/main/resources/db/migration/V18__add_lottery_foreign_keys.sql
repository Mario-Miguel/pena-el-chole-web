-- Ahora que existe la tabla lottery (V17), lottery_id pasa a ser una clave
-- foránea en los talonarios y en el historial de entregas (ver V15 y V16).

-- Un talonario no tiene sentido sin su lotería: los que apunten a una lotería
-- que no existe se borran, y al borrar una lotería se borran sus talonarios
-- (Loteria.jsx ya los borra antes, esto solo lo garantiza).
DELETE FROM lottery_book b
WHERE NOT EXISTS (SELECT 1 FROM lottery l WHERE l.id = b.lottery_id);

ALTER TABLE lottery_book
    ADD CONSTRAINT lottery_book_lottery_id_fkey
    FOREIGN KEY (lottery_id) REFERENCES lottery(id) ON DELETE CASCADE;

-- Las entregas son un historial: si la lotería ya no existe, se quedan sin
-- lottery_id y conservan lottery_name (igual que con el talonario y el integrante).
UPDATE lottery_book_delivery d
SET lottery_id = NULL
WHERE lottery_id IS NOT NULL
  AND NOT EXISTS (SELECT 1 FROM lottery l WHERE l.id = d.lottery_id);

ALTER TABLE lottery_book_delivery
    ADD CONSTRAINT lottery_book_delivery_lottery_id_fkey
    FOREIGN KEY (lottery_id) REFERENCES lottery(id) ON DELETE SET NULL;
