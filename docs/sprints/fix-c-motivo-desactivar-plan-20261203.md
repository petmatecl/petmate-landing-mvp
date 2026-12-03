# Fix C — Guardar motivo al desactivar proveedor · plan corto

**Fecha**: 2026-12-03.
**Scope**: ítem #11 cola nocturna 2026-12-02 PO (Fix C "motivo al desactivar").
**Written for**: el PO (Aldo). Doc de decisión antes de implementación.

---

## 1. Diagnóstico actual

En `components/Admin/ProveedorManagementList.tsx:77-108` el admin desactiva un proveedor con un modal que pide motivo (textarea obligatorio — `if (!providerToSuspend || !suspensionReason.trim()) return;`). El motivo se captura en el state `suspensionReason` pero **no se persiste a BD** — línea 87 trae un comentario explícito:

```tsx
const { error } = await supabase
    .from('proveedores')
    .update({
        estado: 'suspendido',
        // Idealmente guardar suspensionReason en alguna tabla de logs o agregar columna `notas_admin`
    })
    .eq('id', providerToSuspend.id);
```

**Consecuencia**: el motivo se pierde al cerrar modal. Al revisar el perfil del proveedor suspendido más tarde (ej. apelación), cero contexto sobre por qué se desactivó. Dependencia de memoria del admin o canales externos (chat, email) para recordar la razón.

## 2. Opciones

### Opción A — Columna `motivo_suspension` en `proveedores` + timestamp (reco default)

Fix aislado + bajo riesgo. Agregar 2 columnas a `proveedores`:
- `motivo_suspension TEXT NULL`
- `suspendido_at TIMESTAMPTZ NULL`

Y una opcional:
- `suspendido_por UUID NULL REFERENCES auth.users(id)` (quién hizo la acción).

En `handleSuspend`, pasar las 3 nuevas columnas al update. En el modal/perfil admin del proveedor, mostrarlas como sección "Suspensión activa" cuando `estado = 'suspendido'`.

**Pros**: 1 update al mismo registro, zero tabla nueva, zero query extra al mostrar. Semántica obvia — la "suspensión actual" vive en el propio proveedor.

**Contras**: NO registra historia. Si el proveedor se suspende → reactiva → vuelve a suspender, se pierde la razón anterior.

**Esfuerzo**: ~1h total — 10 min SQL + 20 min UI update + 15 min mostrar en perfil admin + 15 min build/test/commit.

### Opción B — Tabla de logs `admin_actions` con history

Diseño más ambicioso. Tabla nueva con rows `{id, actor_id, target_proveedor_id, accion, motivo, created_at}`. Cada suspensión/reactivación/aprobación crea una row. Admin ve todo el historial del proveedor en una pestaña "Actividad".

**Pros**: history completa para auditoría + apelaciones + métricas internas. Patrón extensible (misma tabla puede logear otras acciones admin futuras).

**Contras**: scope mucho mayor — tabla nueva + RLS + policies + migration + UI de history. Retrocompatibilidad: proveedores suspendidos hoy no tienen row histórica.

**Esfuerzo**: ~4-5h (migration + RLS + UI listado + integración con las 3 acciones admin actuales).

### Opción C — Mantener estado actual (perdido)

Cierra el ítem como "no se implementa". Admin sigue dependiendo de memoria/canales externos.

**Pros**: cero cambio.

**Contras**: deuda que ya está anotada en código con `// Idealmente...` queda viva. En un escenario legal o apelación el admin no puede responder "¿por qué me suspendieron?".

## 3. Recomendación técnica

**Opción A** como fix corto que cierra el TODO explícito del código. Solo guarda la razón de la suspensión ACTIVA (no history) — suficiente para el flow operativo corriente (admin ve por qué está suspendido alguien cuando apela). History (Opción B) se puede aterrizar post-campañas si la operación crece.

Prefiero A sobre B porque:
- El comentario del código ya apunta al patrón A ("agregar columna `notas_admin`") → la intención del autor original era esa.
- Columns + null default + update al mismo registro es inversible — si después se migra a Opción B, el contenido de `motivo_suspension` se backfillea a `admin_actions` sin drama.
- Sin RLS nueva (las columnas heredan las policies ya existentes sobre `proveedores`).

## 4. SQL P6.3 draft (Opción A, para ejecución PO en prod)

**Verificación previa obligatoria antes de ejecutar** (regla P6):

```sql
-- Columna motivo_suspension ya existe?
SELECT column_name, data_type, is_nullable
  FROM information_schema.columns
 WHERE table_schema = 'public'
   AND table_name = 'proveedores'
   AND column_name IN ('motivo_suspension', 'suspendido_at', 'suspendido_por', 'notas_admin');
```

Resultado esperado: cero rows (columnas no existen todavía).

**Snapshot pre-apply** (P5 evidencia):

```sql
SELECT COUNT(*) AS total,
       COUNT(*) FILTER (WHERE estado = 'suspendido') AS suspendidos_actuales
  FROM public.proveedores;
```

**Migration (atómica BEGIN/COMMIT)**:

```sql
BEGIN;

ALTER TABLE public.proveedores
  ADD COLUMN motivo_suspension TEXT NULL,
  ADD COLUMN suspendido_at TIMESTAMPTZ NULL,
  ADD COLUMN suspendido_por UUID NULL REFERENCES auth.users(id) ON DELETE SET NULL;

COMMENT ON COLUMN public.proveedores.motivo_suspension IS 'Razón capturada por admin en el modal de suspensión. NULL para proveedores no suspendidos o suspendidos antes de este sprint.';
COMMENT ON COLUMN public.proveedores.suspendido_at IS 'Timestamp del UPDATE que cambió estado a suspendido. NULL si estado != suspendido.';
COMMENT ON COLUMN public.proveedores.suspendido_por IS 'auth.users.id del admin que ejecutó la suspensión. ON DELETE SET NULL para no romper si el admin baja.';

COMMIT;
```

**Verificación post-apply** (positivo-conocido P8 10ª):

```sql
-- Debe retornar 3 rows.
SELECT column_name, data_type, is_nullable
  FROM information_schema.columns
 WHERE table_schema = 'public'
   AND table_name = 'proveedores'
   AND column_name IN ('motivo_suspension', 'suspendido_at', 'suspendido_por')
 ORDER BY column_name;
```

**Rollback** (si algo sale mal antes de aterrizar el código):

```sql
BEGIN;
ALTER TABLE public.proveedores
  DROP COLUMN IF EXISTS motivo_suspension,
  DROP COLUMN IF EXISTS suspendido_at,
  DROP COLUMN IF EXISTS suspendido_por;
COMMIT;
```

**Smoke staging previo (P6.3 obligatorio)**: aplicar bloque completo en staging via `supabase-staging-rw`, hacer INSERT de prueba con las 3 columnas pobladas, SELECT como anon + como authenticated (debe seguir funcionando con las policies existentes), DELETE de la row de prueba. Diff `pg_constraint`/`pg_policies`/`pg_trigger` staging vs prod para confirmar paridad.

## 5. Código del cliente (post-SQL aplicado)

Patch de `components/Admin/ProveedorManagementList.tsx:77-108`:

```tsx
const handleSuspend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!providerToSuspend || !suspensionReason.trim()) return;

    setActionId(providerToSuspend.id);
    try {
        const { data: { user: actorUser } } = await supabase.auth.getUser();
        const { error } = await supabase
            .from('proveedores')
            .update({
                estado: 'suspendido',
                motivo_suspension: suspensionReason.trim(),
                suspendido_at: new Date().toISOString(),
                suspendido_por: actorUser?.id ?? null,
            })
            .eq('id', providerToSuspend.id);

        if (error) throw error;
        // resto igual que hoy...
    }
};
```

Más mostrar el motivo en el perfil admin cuando `estado === 'suspendido'`. Sprint UI acotado sobre `components/Admin/SitterDetailModal.tsx` o similar.

**Decisión pendiente del PO antes de arrancar el código**:
- Confirmar Opción A (no B).
- Ejecutar el SQL de la sección 4 en prod y confirmar al auditor para arrancar el code.
- Opcional: confirmar si querés incluir `suspendido_por` (requiere auth.users FK, sin impacto RLS) o solo las 2 columnas de motivo + timestamp.

## 6. Scope reactivación

Al reactivar un proveedor (`estado: 'aprobado'`), se recomienda limpiar las 3 columnas (`NULL`) para no dejar basura. Patch análogo en `handleReactivate` (misma superficie).

## 7. Trazabilidad

- Origen: TODO explícito en `components/Admin/ProveedorManagementList.tsx:87`.
- Cola: ítem #11 Bloque C del plan nocturno PO 2026-12-02.
- Doc análogo (otro sprint relacionado): `docs/sprints/admin-visibilidad*.md` tocó la superficie admin reciente.
- No requiere merge del ruleset-blocker actual — este PR es docs-only. La implementación requiere decisión PO + SQL en prod.
