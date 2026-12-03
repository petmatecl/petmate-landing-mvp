// Feature flags centralizadas. Un solo interruptor por feature, hardcoded
// apagado en producción por default. Overrides para staging/preview se
// hacen por detección de `VERCEL_ENV`, NO por env var adicional (regla PO
// 2026-12-03: "sin depender de que exista una variable de entorno").
//
// Para encender una feature en prod:
//   1. Cambiar la constante a `true` en este archivo.
//   2. Commit + merge + redeploy.
//
// Cero env var en Vercel, cero toggle externo, cero rollback invisible.
// El estado on/off vive en git, no en una config que se puede modificar
// sin registro.

/**
 * TIENDAS — directorio de tiendas de productos para mascotas.
 *
 * APAGADO en producción hasta GO visual del PO. Encendido automático en
 * staging y previews para que el PO pueda recorrer el flow completo.
 *
 * Alcance del gate (todas las superficies PÚBLICAS):
 *   - `/tienda/[id]` → notFound si !enabled.
 *   - `/tiendas` (directorio) → notFound si !enabled.
 *   - `/tiendas/[comuna]` (landing SEO) → notFound si !enabled.
 *   - Bridge `/explorar → /tiendas` → no renderiza si !enabled.
 *   - Selector `tipo_perfil` en `/register` → no muestra si !enabled.
 *   - Sitemap: no lista rutas tiendas si !enabled.
 *   - Landing comuna sin tiendas (con enabled): noindex + no en sitemap.
 *
 * FUERA de alcance del gate (interno):
 *   - Pestañas tipo_perfil en `/admin/proveedores` — PO autorizó que
 *     queden visibles (admin es interno).
 */
export const TIENDAS_ENABLED: boolean =
    process.env.NEXT_PUBLIC_VERCEL_ENV !== 'production';
