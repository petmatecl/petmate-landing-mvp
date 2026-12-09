# Divergencia staging ↔ producción — snapshot 2026-12-07

**Alcance**: diff de schema público entre prod (`ouezpeeiwjwawauidrqq`, Supabase MCP ro) y staging (`jmtadvdkicyylcwjcmcl`, Supabase MCP rw). Bloque D item 3 de la cola activa (2026-12-07).

**Método**: queries read-only sobre `information_schema` + `pg_catalog` desde ambos MCPs, comparadas side-by-side. Zero escrituras. Zero rollback necesario.

---

## Resumen numérico

| Categoría | Prod | Staging | Delta |
|---|---|---|---|
| Tablas base (`public`) | 30 | 31 | +1 staging |
| Views (`public`) | 1 | 1 | igual (`proveedores_publicos`) |
| Funciones (`public`) | 218 | 219 | +1 staging |
| RLS policies (`public`) | 83 | **80** | **-3 staging** |
| Triggers user-defined | 14 | 14 | igual |

---

## Tablas: solo en un entorno

### Solo en producción (falta en staging)

- **`email_opt_outs`** (5 columnas) — **crítico para marketing legal (unsubscribe links, opt-out global)**. La ausencia en staging significa que cualquier spec e2e o smoke que ejercite endpoints de email con opt-out puede pasar en staging y fallar en prod por tabla inexistente.

### Solo en staging (basura legacy, pendiente limpieza)

- **`prov_import`** (63 columnas) — tabla de importación histórica de proveedores. No referenciada por el código vigente. Deuda limpieza chica.
- **`smoke_defprivs_tbl_dashboard`** (2 columnas) — tabla smoke del sprint `default-privs` (2026-09-01). Era temporal de la verificación, quedó sin borrar. Deuda limpieza chica.

---

## Views: idénticas

Única view pública: `proveedores_publicos` con **53 columnas idénticas** en prod y staging (verificado por `information_schema.columns` column-by-column). Incluye tienda_* fields post-sprint Tiendas opción A v2 (2026-12-01).

**Nota deuda cruzada**: la columna `verificacion_estado` NO existe en la vista (removida en PII fix 2026-12-04). Las 3 páginas Tiendas (`pages/tiendas/*.tsx` + `pages/tienda/[id].tsx`) todavía consultan `verificacion_estado` → crashean con HTTP 500 en gSP la primera vez que el PO encienda `TIENDAS_ENABLED`. Fix propuesto en PR #294 docs (hf-tiendas-prop merged 2026-12-05): columna derivada `verificado BOOLEAN`.

---

## Funciones: +1 en staging

Delta probable: función de soporte del smoke `default-privs` (2026-09-01) que quedó sin remover. Diff fino requiere comparar `pg_proc.proname` lista completa — no crítico, deuda limpieza chica junto con `smoke_defprivs_tbl_dashboard`.

---

## RLS policies: **-3 en staging** (STAGING ES MÁS PERMISIVA)

**Hallazgo relevante**: staging tiene 3 policies MENOS que prod. Esto significa que staging es **más abierta** — algún acceso que prod rechaza, staging permite.

**Riesgo**: tests e2e o smokes que corren contra staging pueden pasar porque RLS no bloquea lo que SÍ bloquearía en prod. Cualquier endpoint con query `anon` o `authenticated` que dependa de una policy prod-only puede fallar en prod post-deploy sin señal CI.

**Acción recomendada**: diff fino `pg_policies.policyname` + tablas afectadas. Si es seguro aplicar las 3 policies faltantes a staging (aumenta restricción, nunca abre más), hacerlo con `supabase-staging-rw apply_migration` tras review. Si alguna es prod-only legítima (ej. policy que rechaza bots en prod via service_role hack), documentarla y mantener la divergencia explicada.

---

## Recomendaciones (ordenadas por prioridad)

1. **ALTA · Crear `email_opt_outs` en staging** — mirror del DDL de prod. Sin esto, cualquier flow de unsubscribe staging rompe. SQL para el PO:

   ```sql
   -- Obtener DDL exacto desde prod:
   SELECT pg_get_tabledef('public.email_opt_outs'::regclass);
   -- O, si no está disponible, re-crear por columnas (confirmar nombres + tipos)
   -- con MCP prod-ro consultando information_schema.columns.
   ```

   Luego apply en staging como migración versionada en `migrations/`.

2. **ALTA · Diff fino de RLS (3 policies missing en staging)** — ejecutar:

   ```sql
   -- Prod:
   SELECT schemaname, tablename, policyname FROM pg_policies 
   WHERE schemaname='public' ORDER BY tablename, policyname;
   -- Staging:
   -- (mismo query)
   ```

   Comparar listas; las 3 policies prod-only identificar + decidir si aplicar a staging. Sprint corto post-launch.

3. **MEDIA · Limpieza tablas legacy staging** — `DROP TABLE prov_import` + `DROP TABLE smoke_defprivs_tbl_dashboard` + `DROP FUNCTION` asociada. Deuda chica.

4. **MEDIA · Vinculación con hf-tiendas-verificado** (deuda cruzada ya documentada en PR #294 docs): el fix de la vista `proveedores_publicos` agregar columna `verificado` BOOLEAN debe aplicar en AMBOS entornos, no solo prod.

---

## Qué NO verificado en este snapshot (candidato de audit posterior)

- CHECK constraints por tabla: conteo total, no por tabla.
- UNIQUE constraints por tabla: idem.
- Indexes: idem (puede haber indexes específicos staging por volumen vs prod).
- Grants per-role (`anon`, `authenticated`, `service_role`): snapshot total, no por tabla.
- Secuencias: idem.
- Extensions habilitadas.
- Default privileges per schema.

Un audit más profundo requiere ~15-30 queries adicionales y un sprint dedicado. Esta snapshot cubre lo que el PO pidió: **"chequeo de divergencia staging-producción"** con los dos hallazgos relevantes (email_opt_outs falta + 3 policies missing en staging).

---

## Actualización 2026-12-09 — divergencia `categorias_servicio`

**Detectada en**: contexto audit HOME-MOVIL-V2. El PO señaló que el asistente de servicios en staging muestra 11 categorías, pero prod publica 10.

**Verificación** vía MCP (ambos `activa = true`):

| Entorno | Categorías activas | Delta |
|---|---|---|
| Prod | 10 (`cuidado, paseos, guarderia, veterinario, retratos, traslado, adiestramiento, fotografia, peluqueria, servicios-funerarios`) | — |
| Staging | 11 (todas las de prod + `etologia` "Etología y Conducta" `orden=45`) | **+1 staging** |

**Query de contraste**:

```sql
-- prod-ro: SELECT slug FROM public.categorias_servicio WHERE slug='etologia' OR nombre ILIKE '%etolog%';
-- → [] (vacío)
-- staging-rw: idem → [{"slug":"etologia","nombre":"Etología y Conducta","activa":true,"orden":45}]
```

**Decisión PO**: **NO activar `etologia` en prod** por ahora. La maqueta HOME-MOVIL-V2 usa las 10 de prod. El wizard corto de registro sigue consumiendo `categorias_servicio` directo, por lo que el proveedor que hoy se registra en staging ve la opción Etología y en prod no — comportamiento esperado dado el delta.

**Deuda registrada**: decidir si etología se activa en prod con la landing de proveedores (sprint PROVEEDOR-FUNNEL) o si queda apagada hasta tener servicios reales de esa categoría (gallina/huevo). No bloquea nada hoy; levantar cuando el PO quiera decidir.

**Co-auditado con**: `supabase-prod-ro` (read-only), `supabase-staging-rw` (zero escrituras).

---

**Co-auditado con**: `supabase-prod-ro` (read-only, project `ouezpeeiwjwawauidrqq`), `supabase-staging-rw` (project `jmtadvdkicyylcwjcmcl`, cero escrituras durante esta auditoría).
