# Embudo de proveedores — 2026-11-27 (lectura prod read-only)

**Trigger**: dispatch PO 2026-11-27 ~18:50 UTC. Informe docs-only — solo lectura con `supabase-prod-ro`, cero mutations. Objetivo: entender el embudo real + evaluar si el bug del cookie banner (activo desde 2026-06-02) correlaciona con caída en la publicación de servicios.

**Fecha de la consulta**: 2026-11-27 ~18:55 UTC (15:55 CLT).

**Filtros aplicados** (excluyen cuentas de prueba e internas):
- `COALESCE(es_ejemplo, false) = false` → excluye proveedores ejemplo.
- `auth.users.email NOT LIKE '%@pawnecta.com'` → excluye cuentas internas.
- `auth.users.email NOT LIKE 'acanocts%'` → excluye cuentas del PO y E2E.

**Privacidad**: cero datos personales en este doc. Solo conteos agregados.

---

## 1. Conteos globales

| Métrica | Valor |
|---|---|
| **Proveedores reales (post-filtro)** | **26** |
| Aprobados (`estado='aprobado'`) | 26 (100%) |
| Pendientes | 0 |
| Suspendidos | 0 |
| Perfil completo (`perfil_completo=true`) | **1 (3.8%)** |
| Con al menos 1 servicio activo | **14 (53.8%)** |

**Lectura**: casi todos los proveedores reales están aprobados (auto-aprobación activa desde sprint badge-f1). Pero solo **53.8%** llegó a publicar un servicio activo. El restante **46.2%** quedó en onboarding sin consumar el flow de publicación.

El `perfil_completo=true` con solo 1/26 es muy bajo — la flag se setea cuando se completan foto + bio + redes sociales. Puede estar desactualizada (sin trigger de recálculo); no tomar como métrica definitiva.

## 2. Embudo por semana de registro

| Semana ISO | Desde | Aprobados | Con servicio activo | % publicación |
|---|---|---|---|---|
| 2026-W09 | 2026-02-23 | 1 | 0 | 0.0% |
| 2026-W11 | 2026-03-09 | 2 | 0 | 0.0% |
| 2026-W12 | 2026-03-16 | 1 | 0 | 0.0% |
| 2026-W14 | 2026-03-30 | 1 | 0 | 0.0% |
| 2026-W15 | 2026-04-06 | 1 | 0 | 0.0% |
| **2026-W20** | **2026-05-11** | **1** | **1** | **100.0%** |
| 2026-W26 | 2026-06-22 | 1 | 0 | 0.0% |
| 2026-W33 | 2026-08-10 | 1 | 0 | 0.0% |
| **2026-W35** | **2026-08-24** | 3 | 2 | 66.7% |
| **2026-W36** | **2026-08-31** | 1 | 1 | 100.0% |
| **2026-W39** | **2026-09-21** | 1 | 1 | 100.0% |
| **2026-W41** | **2026-10-05** | 1 | 1 | 100.0% |
| **2026-W42** | **2026-10-12** | 1 | 1 | 100.0% |
| **2026-W44** | **2026-10-26** | 3 | 3 | 100.0% |
| 2026-W45 | 2026-11-02 | 1 | 0 | 0.0% |
| **2026-W46** | 2026-11-09 | 2 | 1 | 50.0% |
| **2026-W47** | **2026-11-16** | 2 | 2 | 100.0% |
| 2026-W48 | 2026-11-23 | 2 | 1 | 50.0% |

**Patrón visible**: periodo abril-may 2026 → casi nadie publicó (0-14%). Desde fines de agosto 2026 → mayoría publica (66-100% por semana). Semanas con 0% desde W26 (jun 2026) → casos aislados de usuarios que se registran y no vuelven.

## 3. Fecha origen bug cookie banner

El bug nace cuando CookieBanner + sticky save bar del perfil proveedor coexisten:
- **CookieBanner** nace: commit `85d828b` del 2026-04-30 17:34 CLT.
- **Sticky save bar perfil proveedor** nace: commit `c14426a` del 2026-06-02 13:58 CLT.

**Bug colisión activa desde 2026-06-02.** El sticky save bar `fixed bottom-0 z-30` queda tapado por el CookieBanner `fixed bottom-0 z-50` en todos los viewports mientras el user no acepte cookies.

## 4. ¿El % de publicación cae desde el 2026-06-02?

### 4.1 Agregado pre vs post

| Periodo | Aprobados | Con servicio activo | % publicación |
|---|---|---|---|
| **PRE bug (abr-may 2026)** | 7 | 1 | **14.3%** |
| **POST bug (jun 2026+)** | 19 | 13 | **68.4%** |

**Hallazgo contraintuitivo**: el % de publicación POST-bug es **~5× mayor** que el PRE-bug. El bug del banner NO es el factor dominante del embudo global.

### 4.1-bis Tamaño de cada grupo (ampliación 2026-11-27 PM post-pedido PO)

**PRE-bug (abr-may 2026)** — 7 proveedores reales:
- 1 con servicio activo (14.3%).
- 6 sin servicio activo (85.7%).

**POST-bug (jun 2026+)** — 19 proveedores reales:
- 13 con servicio activo (68.4%).
- 6 sin servicio activo (31.6%).

### 4.1-ter Breakdown de los 12 sin servicio activo (ampliación 2026-11-27 PM)

De los 12 reales que no tienen ningún servicio publicado como `activo=true`, en qué paso quedaron:

| Paso | Cantidad | Definición |
|---|---|---|
| **Perfil incompleto** | **11** | Nunca publicaron ningún servicio; su perfil tiene 1-2 de los 3 campos clave (foto + bio + comuna) NULL |
| **Servicio inactivo / borrador** | **1** | Tiene al menos 1 fila en `servicios_publicados`, pero todas con `activo=false` |
| **Sin perfil (3 campos NULL)** | **0** | Cero: todos tienen al menos comuna |
| **Perfil completo sin servicio** | **0** | Cero: nadie llenó los 3 campos sin publicar un servicio |

**Sub-breakdown de los 11 "perfil incompleto"** (por combinación de campos completados, `foto_perfil` / `bio` / `comuna`):

| foto | bio | comuna | Cantidad |
|---|---|---|---|
| ✗ | ✗ | ✓ | **7** |
| ✗ | ✓ | ✓ | **4** |

**Lectura**:
- **11 de 12 (91.7%) abandonaron en el wizard antes de publicar**. El cuello de botella dominante es "pasó el signup y se detuvo antes de completar perfil o crear servicio", NO "creó servicio y se arrepintió".
- **La foto es el campo que más obstruye**: 11/11 del grupo incompleto NO tienen foto_perfil subida. Si el flow permitiera publicar servicio sin foto (o la hiciera opcional/deferible), el conversion rate subiría.
- **Comuna es trivial**: 12/12 tienen comuna (seteada en signup). No es el blocker.
- **Bio es intermedia**: 4/11 llenaron bio; 7/11 no. Blocker secundario, probablemente ligado a "no sé qué escribir" (fricción cognitiva).
- **Solo 1 proveedor (servicio inactivo/borrador)** llegó al step de publicar y lo desactivó después. Casi insignificante en el abandono del embudo.

### 4.2 Lectura cautelosa

Esto NO prueba que el bug no afecte — solo que otros factores dominan la señal:
- **Muestra chica**: 26 proveedores reales en total. 7 pre + 19 post. Significancia estadística baja.
- **Iteración producto**: el período abril-may 2026 era pre-sprint PRODUCTO-1/2 + pre-auto-aprobación. Posible friction mucho mayor en el flow de signup → lo que llegaba al aprobado final puede haber sido un cohort distinto de los recientes.
- **Auto-aprobación badge-f1** (2026-08-18) cambió el flow: antes requería intervención admin, ahora es inmediata. El cohort post puede tener más usuarios "proof of concept" (se aprobaron sin convicción) que llegaron al dashboard y SÍ publicaron antes de que el banner los frenara.
- **Efecto del bug en subconjunto**: el bug afecta solo a users que NO aceptan cookies antes de intentar guardar perfil/publicar. Si la mayoría acepta por default, el bug afecta a un subconjunto chico — invisible en agregados.

### 4.3 Lo que NO podemos concluir sin más datos

- Cuántos de los 12 proveedores que NO publicaron intentaron y se encontraron con el bug vs cuántos abandonaron por otra razón.
- Cuántos aceptan cookies vs rechazan al llegar al signup.
- Cuántos signups fallidos hubo (no quedaron en `proveedores`).

## 5. Interpretación operacional

El fix del cookie banner (PR #242, ventana merge hoy) es correcto como corrección de un bug productivo real — el banner tapa botones críticos, el CSS es demostrable. PERO los datos del embudo **no apoyan** la narrativa "el bug es el factor dominante del drop-off". Cualquiera que sea la mejora en publicación post-fix será atribuible pero marginal vs la tendencia natural de los últimos meses.

**Siguiente paso recomendado**: tras el fix en prod, instrumentar un evento GA4 `cookie_consent_accepted` / `cookie_consent_rejected` / `cookie_consent_dismissed` + un evento `profile_save_attempted` + `service_publish_attempted` que permita cruzar: del subset "no aceptó cookies", ¿cuántos intentaron guardar perfil o publicar? Sin esa instrumentación, el impacto del fix queda sin medición directa.

## 6. Trazabilidad

- Query 1 (conteos globales): executed 2026-11-27 ~18:55 UTC via `supabase-prod-ro`.
- Query 2 (embudo por semana): idem.
- Query 3 (agregados pre vs post bug): idem.
- Fechas commits: `git log --format='%H %ci %s' 85d828b c14426a` — verificable en el repo.
- Revisión del diff de PR #242 para fecha del fix: pendiente merge.
