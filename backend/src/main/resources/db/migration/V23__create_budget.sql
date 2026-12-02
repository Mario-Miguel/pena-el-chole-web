-- Presupuesto anual (Presupuesto): uno por año, con las partidas de gasto y
-- los ingresos previstos como listas jsonb.
-- Dos pantallas escriben las partidas con formas distintas:
-- - Finanzas (PresupuestoContent): {concepto, categoria, importe_estimado, importe_real}
-- - Panel de cargos (PanelPresupuesto): {concepto, importe, apartado}
-- Por eso se guardan tal cual en jsonb en vez de en una tabla con columnas fijas.
CREATE TABLE budget(
    id VARCHAR(36) PRIMARY KEY,
    year INTEGER NOT NULL,
    expense_items JSONB NOT NULL DEFAULT '[]'::jsonb,
    incomes JSONB NOT NULL DEFAULT '[]'::jsonb,
    created_date TIMESTAMPTZ NOT NULL,
    updated_date TIMESTAMPTZ NOT NULL,
    created_by_id VARCHAR(36),
    -- Un solo presupuesto por año
    CONSTRAINT budget_year_key UNIQUE (year)
);
