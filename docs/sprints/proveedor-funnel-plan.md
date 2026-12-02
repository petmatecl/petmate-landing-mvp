# PROVEEDOR-FUNNEL — del registro al primer servicio publicado

**Pedido PO 2026-12-02** — prioridad post-Tiendas, nueva cola. Meta producto: **100 proveedores activos** (criterio: `estado='aprobado' AND al menos 1 servicio_publicado activo`). Hoy (27-11 snapshot) se tenía 12 proveedores aprobados sin servicio activo de 26 totales — 46% caídos en el embudo entre "registro aprobado" y "primer servicio publicado".

**Estado**: plan corto primero, implementación en PR separado. Plan arma el diagnóstico + framework de clasificación, no implementa fixes todavía — los fixes dependen de qué pasos resulten críticos tras el diagnóstico real.

**Esfuerzo plan**: ~2 h investigación + entrega al PO para priorizar los fixes concretos. Esfuerzo implementación: variable según los 5 fixes seleccionados (estimado 1-3 días).

---

## Fase 1 — Diagnóstico por proveedor caído (plan + query SQL)

**Objetivo**: para cada uno de los N proveedores aprobados sin servicio activo (hoy ~12), clasificar en cuál paso específico quedó bloqueado. El input viene de `docs/ops/query-tracking-100.sql` sección 1 — extender a sección nueva.

**Pasos canónicos del funnel proveedor** (basado en lectura actual de `pages/register.tsx` + `pages/proveedor/index.tsx`):

1. **Signup wizard completo**: aprobado post-captcha + email_confirmed + perfil creado en `proveedores`. Señal: `proveedores.estado = 'aprobado'` + `email_confirmed_at != null` en `auth.users`.
2. **Perfil completo**: foto + bio + comuna + categoría elegida. Señal: `foto_perfil IS NOT NULL AND bio IS NOT NULL AND comuna IS NOT NULL`.
3. **Primera visita al dashboard proveedor**: entró al menos una vez a `/proveedor`. Señal: `visitas_tracking` con `url LIKE '/proveedor%'` para su `auth_user_id`. (Hay que verificar que `visitas_tracking` capture rutas internas del user propio — hoy no estoy seguro, verificar en Fase 1.)
4. **Abrió el modal "Publicar servicio"**: señal GA4 `ab_test_publicar_modal_open` o equivalente — si no está instrumentado, es gap a cerrar en el mismo sprint.
5. **Completó el modal pero no guardó**: el modal tiene N pasos (foto, descripción, categoría, precio, agenda). Sin instrumentación por paso es imposible saber. Hoy solo tenemos `servicio_publicado` event al final. Gap a cerrar.
6. **Publicó servicio pero lo desactivó manualmente**: `servicios_publicados.activo = false` para ese proveedor con al menos 1 fila histórica. Posible: creó servicio exploratorio y lo apagó.

**SQL diagnóstico** (plantilla — PR agrega al `docs/ops/query-tracking-100.sql` como sección 7):

```sql
-- Sección 7 — Clasificación de proveedores aprobados sin servicio activo.
-- Devuelve una fila por proveedor con flag binario de cada paso.
WITH caidos AS (
    SELECT p.id, p.auth_user_id, p.nombre, p.apellido_p,
           p.foto_perfil, p.bio, p.comuna, p.created_at,
           p.email_onboarding_at, p.email_foto_at, p.nudge_count
      FROM public.proveedores p
     WHERE p.estado = 'aprobado'
       AND NOT EXISTS (
         SELECT 1 FROM public.servicios_publicados s
          WHERE s.proveedor_id = p.id AND s.activo = true
       )
)
SELECT
    c.id,
    split_part(c.nombre, ' ', 1) || ' ' || substring(c.apellido_p, 1, 1) || '.' AS display_name,
    c.comuna,
    c.created_at::date AS registrado_dia,
    (c.foto_perfil IS NOT NULL) AS p2_tiene_foto,
    (c.bio IS NOT NULL AND length(c.bio) > 20) AS p2_tiene_bio,
    (c.email_onboarding_at IS NOT NULL) AS p2_recibio_nudge_perfil,
    (c.nudge_count >= 1) AS p3_recibio_nudge_7d,
    EXISTS (
      SELECT 1 FROM public.servicios_publicados s
       WHERE s.proveedor_id = c.id
    ) AS p4_tuvo_servicio_historico,
    EXISTS (
      SELECT 1 FROM public.servicios_publicados s
       WHERE s.proveedor_id = c.id AND s.activo = false
    ) AS p6_desactivo_servicio,
    (EXTRACT(DAY FROM NOW() - c.created_at))::int AS dias_desde_signup
  FROM caidos c
 ORDER BY dias_desde_signup DESC;
```

**Entregable Fase 1 al PO**: tabla con las ~12 filas + resumen agregado "de los 12, N están sin foto, M sin bio, K no recibieron nudge, J desactivaron un servicio existente, I están sin signal (nunca llegaron al perfil)". Decisión PO sobre qué paso es la fuga crítica.

---

## Fase 2 — Top 5 fricciones + fixes propuestos

A completar tras Fase 1 (los fixes dependen de qué pasos salten como críticos). **Placeholder actual** basado en lectura del código + hipótesis (confirmar con datos reales de Fase 1):

### Hipótesis preliminares a validar con Fase 1

- **H1 — Modal "Publicar servicio" tiene demasiados pasos**: hoy el flow requiere foto + descripción larga + comunas + categoría + precio + agenda F1 o F2. Fix: breakdown por paso + ahorrar progreso local (localStorage) para que el user pueda reanudar tras cierre. Instrumentar GA4 cada paso para medir donde cae.

- **H2 — El dashboard proveedor no deja claro "qué hacer primero"**: hoy `/proveedor` es un menú plano. Fix: CTA primario al tope "Publica tu primer servicio" + checklist lateral tipo onboarding (foto / bio / servicio) mientras falten pasos.

- **H3 — Nudge 48h cae en spam folder**: audit Resend del inbox de los 12 — ¿los emails `recordatorio-onboarding` llegan y se abren? Si la tasa de apertura es <20%, el problema no es copy sino deliverability + asunto. Fix: A/B test de asunto + ajuste SPF/DKIM/DMARC específico para `onboarding@send.pawnecta.com`.

- **H4 — Falta categoría del proveedor**: hoy el signup proveedor pide una categoría, pero el flow luego permite servicios de categorías distintas. Si el proveedor eligió "Paseos" en signup pero su servicio real es "Guardería", puede sentir que el sistema no lo representa y abandonar. Fix: decouple categoría-signup de categoría-servicio en copy y validación.

- **H5 — Admin aprobación tarda**: si entre signup y aprobación admin hay >48h, el user pierde el momentum. Hoy el signup proveedor es auto-aprobado (sprint badge-f1, 2026-08-18), así que esta hipótesis solo aplica a proveedores legacy pre-badge-f1. Verificar en Fase 1 si los 12 caídos son todos post-18-08 o hay legacy arrastrados.

### Métrica de éxito post-fix

Objetivo: reducir el % de proveedores aprobados sin servicio activo de ~46% actual a <25% en 4 semanas post-aterrizaje. Métrica medible semanal via `docs/ops/query-tracking-100.sql` sección 7.

---

## PR suggestion

**Rama Fase 1**: `prov-funnel-diagnostico`. Scope: agregar sección 7 al query + correr contra prod + aterrizar entregable `docs/analisis/proveedor-funnel-diagnostico-<fecha>.md` con las N filas y el resumen.

**Rama Fase 2**: `prov-funnel-fase2`. Scope: implementar los 2-3 fixes seleccionados por PO tras Fase 1.

**Zero merge autónomo** — PO decide Fase 2 scope tras ver datos de Fase 1.
