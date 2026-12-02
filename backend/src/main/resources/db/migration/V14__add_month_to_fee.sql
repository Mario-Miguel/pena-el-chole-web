-- Mes al que corresponde una cuota mensual ("2026-05"). NULL en cuotas que no
-- son de un mes (p. ej. "Cuota anual", "Lotería").
ALTER TABLE fee ADD COLUMN month VARCHAR(7);

-- Un integrante no puede tener dos cuotas del mismo mes. Los NULL no chocan
-- entre sí, así que las cuotas sin mes no se ven afectadas.
CREATE UNIQUE INDEX fee_member_month_key ON fee(member_id, month);
