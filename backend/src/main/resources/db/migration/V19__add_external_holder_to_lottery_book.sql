-- Talonarios asignados a alguien de fuera de la peña (comercios, etc.).
-- Un talonario externo no tiene integrante: el nombre del titular va en
-- member_name (obligatorio) y contact guarda cómo localizarle (opcional).
ALTER TABLE lottery_book
    ADD COLUMN external BOOLEAN NOT NULL DEFAULT false,
    ADD COLUMN contact TEXT;

ALTER TABLE lottery_book
    ADD CONSTRAINT lottery_book_external_check
    CHECK (NOT external OR (member_id IS NULL AND btrim(coalesce(member_name, '')) <> ''));
