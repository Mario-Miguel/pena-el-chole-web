-- Fecha en que se pagó la deuda (fecha_pago). La manda el frontend al marcarla
-- como pagada, igual que en TicketFactura. Contabilidad la usa para fechar el
-- gasto "Pago a proveedor".
ALTER TABLE supplier_debt ADD COLUMN payment_date DATE;

-- Las que ya estaban pagadas: la mejor aproximación es la última modificación
-- (es lo que usaba Contabilidad hasta ahora)
UPDATE supplier_debt SET payment_date = updated_date::date WHERE paid;
