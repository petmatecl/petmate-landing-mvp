-- Sprint prim-serv-b fix PO (2026-12-04) — agrega 'por servicio' al CHECK
-- constraint de servicios_publicados.unidad_precio. Semánticamente mejor
-- para Servicios funerarios ("velorio: $X por servicio") y usable como
-- opción general del selector.
--
-- Aplicación:
--   - Staging: aplicado 2026-12-04 ~17:00 UTC (migration
--     fix_registrar_proveedor_staging_drift_20261204 + servicios_publicados_unidad_precio_add_por_servicio_20261204).
--   - Producción: aplicado por el PO 2026-12-04 ~17:20 UTC.
--     Verificación supabase-prod-ro:
--       acepta_por_servicio = true
--       servicios_totales   = 27
--       servicios_activos   = 21
--
-- Rollback (válido mientras ningún servicio prod use 'por servicio' —
-- verificar con `SELECT COUNT(*) FROM servicios_publicados WHERE unidad_precio = 'por servicio'` antes):
--
--   ALTER TABLE public.servicios_publicados
--     DROP CONSTRAINT IF EXISTS servicios_publicados_unidad_precio_check;
--   ALTER TABLE public.servicios_publicados
--     ADD CONSTRAINT servicios_publicados_unidad_precio_check
--     CHECK (unidad_precio = ANY (ARRAY[
--       'por noche'::text, 'por hora'::text, 'por sesión'::text, 'por mes'::text,
--       'por paseo'::text, 'por visita'::text, 'por consulta'::text, 'por viaje'::text,
--       'por día'::text, 'por obra'::text
--     ]));
BEGIN;

ALTER TABLE public.servicios_publicados
  DROP CONSTRAINT IF EXISTS servicios_publicados_unidad_precio_check;

ALTER TABLE public.servicios_publicados
  ADD CONSTRAINT servicios_publicados_unidad_precio_check
  CHECK (unidad_precio = ANY (ARRAY[
    'por noche'::text, 'por hora'::text, 'por sesión'::text, 'por mes'::text,
    'por paseo'::text, 'por visita'::text, 'por consulta'::text, 'por viaje'::text,
    'por día'::text, 'por obra'::text, 'por servicio'::text
  ]));

COMMIT;

SELECT
  pg_get_constraintdef(oid) LIKE '%por servicio%' AS acepta_por_servicio,
  (SELECT COUNT(*) FROM public.servicios_publicados) AS servicios_totales,
  (SELECT COUNT(*) FROM public.servicios_publicados WHERE activo = true) AS servicios_activos
FROM pg_constraint
WHERE conname = 'servicios_publicados_unidad_precio_check';
