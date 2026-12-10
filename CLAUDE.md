# Pawnecta — Claude Code Context

## Estado del roadmap

- **F1 (agenda horaria por slots) — EN PROD**. `/proveedor` configura agenda por categoría (5 categorías con slots), tutor reserva desde ficha con `SolicitarAgendamientoModal`.
- **F2 (agenda de estadías por rango de noches) — EN PROD desde 2026-07-28** (tag `f2-prod-20260728` sobre `d2bee23`). Ver [ACTA_CIERRE_F2.md](ACTA_CIERRE_F2.md).
- **Recordatorios 24h antes** — EN PROD desde 2026-07-30 (`/api/cron/recordatorio-reserva` @ 22:00 UTC diario). Mitad "24h" del tren Doctoralia-style completa. Ver [BACKLOG.md > Sprint Recordatorios](BACKLOG.md).
- **Sentry error monitoring** — EN PROD desde 2026-08-11 (tags `sentry-1-prod-20260811`, `sentry-csp-prod-20260811`, más hotfix `sentry-flush` en curso). Gate `VERCEL_ENV==='production'`. Ver [ACTA_SENTRY_1.md](ACTA_SENTRY_1.md), [ACTA_SENTRY_CSP_HOTFIX.md](ACTA_SENTRY_CSP_HOTFIX.md).
- **Siguiente**: recordatorio "1h antes" (habilitado por upgrade Vercel Pro) + admin notifs solicitudes pendientes (pedido PO 2026-08-11). Priorización en cancha del PO — ver `BACKLOG.md > PEDIDOS DIRECTOS DEL PO`.

## Qué es este proyecto

Pawnecta es un marketplace de servicios para mascotas en Chile. Conecta tutores con proveedores de servicios. **Gestiona el ciclo completo de reserva** — agenda F1 (slots horarios) + F2 (estadías multi-noche), estados derivados REALIZADA/VENCIDA, cancelación bilateral con ventana configurable, recordatorios cron 24h antes. Contacto directo (chat interno, WhatsApp, teléfono) sigue disponible para coordinación post-reserva. **NO gestiona pagos** (transacciones son fuera de la plataforma; contacto post-reserva las coordina) ni monetización a proveedores (plan destacado futuro).

- URL producción: https://www.pawnecta.com
- GitHub: petmatecl/petmate-landing-mvp
- Deploy: Vercel (auto-deploy en push a main, Pro plan)
- Base de datos: Supabase (proyecto prod: `ouezpeeiwjwawauidrqq`, staging: `jmtadvdkicyylcwjcmcl`)
- Framework: **Next.js 15.5.22** con Pages Router (tren N15 en prod desde `next15-prod-20260804`)
- Lenguaje: TypeScript
- Estilos: Tailwind CSS
- Iconos: Lucide React (NO emojis — el usuario los detesta)
- Auth: Supabase Auth
- Storage: Supabase Storage (buckets: avatars, servicios-fotos, documents)
- Observabilidad: Sentry (error monitoring, gate a prod, sin tracing/replay)
- Emails: Resend (`send.pawnecta.com` subdomain) + Zoho Mail para casillas `@pawnecta.com` (contacto/soporte)
- PWA: `@ducanh2912/next-pwa@10.2.9` (fork mantenido de next-pwa, N3 tren N15)

## Roles de usuario

**Tutor (usuario)** — explora sin registro. Necesita cuenta para contactar o evaluar. Tabla: `usuarios_buscadores` (solo tiene: id, auth_user_id, nombre, email, rut, created_at).

**Proveedor** — se registra con correo (signup wizard). El registro es **auto-aprobado** (sprint badge-f1, 2026-08-18). Publica servicios con precio y disponibilidad. Puede verificar su identidad opcionalmente (subir carnet frontal + dorso) para obtener el badge "Identidad verificada" en su ficha. Tabla: `proveedores` (tiene nombre_publico para display, nombre/apellido_p/apellido_m para datos legales).

**Admin** — rol en array `proveedores.roles`, verificado por `is_admin()` function. Panel en /admin con sidebar sticky.

### Ejes independientes: `estado` vs `verificacion_estado`

Dos dimensiones que gobiernan cosas distintas — **no se mueven en tándem**. Confundirlas es la clase de bug donde "aprobado" pasa a significar cualquier cosa.

- **`proveedores.estado`** → **cuenta activa o suspendida** (eje de moderación).
  - Valores usados: `'aprobado'` (activa, publica y aparece en catálogo), `'pendiente'` (legacy, cuenta creada pero no habilitada — histórico pre-2026-08-18), `'suspendido'` (moderación admin lo apagó — no publica, no aparece en catálogo).
  - Signup nuevo: `'aprobado'` de entrada (auto-aprobación, sin intervención admin). `aprobado_por=NULL` distingue auto-aprobación de la humana histórica.
  - Cambio a `'suspendido'` es acción del admin desde el panel — pieza de S2 (reportes) del sprint badge-f1.
  - RPC `buscar_servicios` filtra por `estado='aprobado'` → `'suspendido'` desaparece del catálogo público.

- **`proveedores.verificacion_estado`** → **identidad verificada (badge de confianza)** (eje del badge).
  - Valores: `'sin_enviar'` (default, no subió carnet), `'pendiente'` (subió carnet, admin no revisó), `'aprobado'` (admin verificó la coincidencia carnet↔nombre), `'rechazado'` (admin rechazó — nota en `verificacion_nota`).
  - **NO condiciona publicar, aparecer en catálogo, ni recibir reservas.** Es puro incentivo — determina el badge "Identidad verificada" en cards, ficha y perfil público.
  - Fuente real del badge en RPC `buscar_servicios`: `COALESCE(p.rut_verificado, false) AS proveedor_verificado`. En `pages/proveedor/[id].tsx` el badge condiciona por `rut_verificado OR verificacion_estado='aprobado'` (unificado a "Identidad verificada" en las 3 superficies desde sprint badge-f1).
  - El tab admin "Verificaciones" (`ProveedorApprovalList.tsx` L197-198) actualiza `verificacion_estado='aprobado', rut_verificado=true` en un solo UPDATE — son la misma acción a nivel producto.

**Reglas prácticas al leer/escribir el modelo**:
- Un proveedor `estado='aprobado' + verificacion_estado='sin_enviar'` es lo normal en el flow nuevo — publica y aparece en catálogo sin badge.
- Un proveedor `estado='suspendido' + verificacion_estado='aprobado'` es un caso legítimo: cuenta suspendida por moderación, aunque su carnet estuvo verificado.
- Un proveedor `estado='pendiente'` es **legacy** — sprint badge-f1 dejó cero pendientes en prod (`migrations/20260818_auto_aprobar_7_pendientes.sql`). Si aparece uno nuevo es por acción admin (reactivación tras suspensión, por ejemplo).
- **Nunca inferir uno del otro** en código o queries. Si un caller necesita "cuenta activa AND verificada", debe pedir ambas condiciones explícitas.

## Tablas principales (Supabase)

- `proveedores` — perfil del proveedor (nombre, apellido_p, apellido_m, nombre_publico, rut, foto_perfil, foto_carnet, foto_carnet_dorso, bio, comuna, tipo_entidad, genero, ocupacion, fecha_nacimiento, galeria[], estado, verificacion_estado, etc.)
- `usuarios_buscadores` — perfil del tutor (nombre, email, rut). NO tiene apellido_p ni foto_perfil.
- `servicios_publicados` — servicios del proveedor (titulo, descripcion, precio_desde, precio_hasta, unidad_precio, fotos[], detalles jsonb, comunas_cobertura text[], disponibilidad, activo)
- `categorias_servicio` — 10 categorías activas (verificado MCP staging 2026-08-11): `adiestramiento, cuidado ("Cuidado y Hospedaje" — reemplazó al slug viejo `domicilio` y fusionó `hospedaje`), etologia, fotografia, guarderia, paseos, peluqueria, retratos, traslado, veterinario`. Slug `hospedaje` deprecado (fusionado en `cuidado`). Cambios recientes: `retratos` (sprint dedicado), `etologia`, `fotografia` (nuevas categorías post-launch).
- `evaluaciones` — reviews (servicio_id, proveedor_id, usuario_id→auth.users.id, rating, comentario, estado, respuesta_proveedor)
- `conversations` / `messages` — chat interno
- `contactos` — tracking de contactos (canal: mensaje/whatsapp/llamada/email_copiado)
- `favoritos` — servicios favoritos del usuario

## RPCs importantes

- `buscar_servicios` — búsqueda principal en /explorar. Filtra por categoría, comuna, mascota, precio, texto. Retorna proveedor_verificado y proveedor_primera_ayuda para badges.
- `registrar_proveedor` — signup de proveedor (server-side via service role key)

## Estructura de archivos clave

```
middleware.ts        — Edge Runtime, bloquea patterns bots (wp-*, xmlrpc, *.php) → 404. Batch REMATE-1 R2a.
sentry.client.config.ts / sentry.server.config.ts / sentry.edge.config.ts — Init Sentry v10 en las 3 runtimes. R3.

pages/
  index.tsx          — Landing/home
  explorar.tsx       — Catálogo con filtros
  login.tsx          — Login (redirige a /proveedor o /explorar según rol)
  register.tsx       — Registro wizard multi-step
  admin.tsx          — Panel admin con sidebar
  mis-reservas.tsx   — Panel tutor: pestañas Próximas/Pendientes/Historial + estados derivados. Batch REMATE-1 R2b (renombrado desde mis-solicitudes; redirect 308 en next.config.js).
  servicio/[id].tsx  — Ficha de servicio + CTA "Reservar" F1/F2
  proveedor/index.tsx — Dashboard proveedor + agenda F1/F2 + solicitudes
  proveedor/[id].tsx  — Perfil público del proveedor
  [categoria]/index.tsx — Landing SEO por categoría (peluqueria, cuidado, etc)
  api/auth/signup.ts  — API de registro (rate-limited, rollback on failure)
  api/auth/welcome.ts — Email bienvenida (server-to-server, verifyInternalSecret)
  api/agendamientos/notify-proveedor.ts / notify-tutor.ts / notify-tutor-reserva-confirmada.ts / notify-proveedor-cancel.ts / cancelar.ts — Sprint 3 agendamiento
  api/cron/recordatorio-reserva.ts — Cron 24h antes @ 22:00 UTC daily (Vercel Pro)
  api/cron/recordatorio-onboarding.ts / recordatorio-mensajes.ts / invitacion-resenas.ts / reset-visitas-mes.ts / cleanup-visitas-tracking.ts — Otros crons
  api/admin/sentry-smoke.ts — Endpoint smoke gated a admin para validar Sentry gate + flush. R3.
  api/contactos/track.ts — Tracking de contactos (mensaje/whatsapp/llamada/email_copiado)
components/
  Explore/ServiceCard.tsx — Card de servicio (con trust badges)
  Explore/SidebarFiltros.tsx — Filtros laterales
  Proveedor/ServiceFormModal.tsx — Crear/editar servicio + agenda F1/F2 + bloqueos
  Servicio/ServiceDetailView.tsx — Ficha con hero + campos dinámicos (renderCampoCard). Batch REMATE-1 R1 CLS fix.
  Servicio/SolicitarAgendamientoModal.tsx — Modal reserva tutor (F1 slots / F2 rango de noches)
  Service/ReviewList.tsx / ReviewForm.tsx / ReviewModal.tsx — Evaluaciones
  Emails/ — 11 templates React Email (Agendamiento*, Reserva*, Recordatorio*, Aprobacion*, Rechazo*, Welcome, InvitacionResena, NewMessage, NewEvaluation)
  Shared/ConfirmDialog.tsx — Modal de confirmación estilizado (compartido admin + proveedor)
  Home/SearchBar.tsx — Buscador del hero (dropdown custom, no select nativo)
contexts/
  UserContext.tsx — Auth state global. Sin Promise.race ni timeout (canal 1 sincrónico + canal 2 event-driven). Anti-race condition documentado inline.
lib/
  supabaseClient.ts — Cliente Supabase
  serviceMapper.ts — Mapeo RPC → ServiceResult
  camposPorCategoria.ts — Definición campos dinámicos por categoría (9 categorías)
  estadoDerivado.ts — REALIZADA/VENCIDA en render-time (PD1 sprint PRODUCTO-2)
  puedeCancelarPorVentana.ts — Ventana cancelación (F1/F2)
  emails/resolvers.ts — Resolvers fecha/donde compartidos entre templates + cron (ZB3)
  apiAuth.ts — verifySession (Bearer) + isAdmin + verifyInternalSecret
  sentryScrub.ts — beforeSend hook scrub PII (JWT/emails/RUT/cookies). R3.
  sentryServer.ts — flushSentryEvents helper para drenar cola antes de res.json(). Sprint sentry-flush.
  comunas.ts — Lista de comunas de Chile
```

## Convenciones de código

- **Imágenes del blog deben ser reales**: fotos de bancos gratuitos (Unsplash, Pexels, Pixabay), capturas reales de la plataforma, o fotos propias con autorización escrita. **Prohibidas**: imágenes generadas con IA, logos o marcas de agua visibles, personas con cara frontal reconocible, perros o gatos con rasgos artificiales. Regla aterrizada 2026-11-19 (sprint `blog-img-fix`) y actualizada 2026-11-20 PM (sprint `blog-img-unsplash`) cuando el PO decidió permitir Unsplash/Pexels/Pixabay tras la auditoría inicial que encontró 4/7 covers eran IA + 3/7 eran stock. La enmienda reemplaza el criterio restrictivo previo ("solo ilustraciones vectoriales propias del diseño o capturas reales") porque el blog es superficie SEO relevante y los bancos gratuitos ofrecen calidad visual superior sin violar las prohibiciones concretas (IA / marcas / caras / rasgos artificiales). Aplica a `lib/blogData.ts` (field `coverImage`) y a cualquier `<img>` dentro del `content` HTML/Markdown del post. Fallback cuando no hay imagen disponible: `coverImage: ""` + `coverIcon` Lucide (ej. `"Dog"`, `"Footprints"`, `"Heart"`) → render de placeholder gris con ícono (ver `pages/blog/[slug].tsx` + `pages/blog/index.tsx`, componente `CoverPlaceholder`). Atribución Unsplash: técnicamente no requerida pero recomendada; aceptable crédito en frontmatter interno sin render visible. Auditorías origen: `docs/auditorias/blog-imagenes-ia-20261119.md`.
- NO emojis en la UI web, en emails transaccionales ni en notifs push — solo iconos Lucide monocromáticos en interfaces renderizadas (en emails, texto plano o SVG inline, porque los clientes de email no renderizan Lucide). Alcance ampliado 2026-11-23 (sprint EMAILS-EMOJI-POLICY, PR cierre item 5 de Sprints Pre-Campañas): la regla original cubría solo `UI web`, pero audit B3 encontró 7 emojis en 4 templates de `components/Emails/` (WelcomeEmail 🐾, AprobacionProveedorEmail 🐾, NewMessageEmail 💬, NewEvaluationEmail 🎉🌟⭐). Decisión del PO: remover todos + extender la regla a emails para coherencia visual con la web. Los emails de Pawnecta llegan al inbox del user como superficie de identidad del producto — si la web no usa emojis, los emails tampoco. Aplica a: templates React Email, subjects, Preview text, body, push notifications (title + body). NO aplica a: contenido RRSS gestionado por el PO (Instagram, TikTok) — ver EVENTOS-MASCOTAS-ECOSISTEMA § división de responsabilidades.
- **Español chileno en todo el copy visible al usuario** (UI, emails, toasts, dialogs, placeholders, hints, error messages): **tú (nunca vos ni voseo)**. Imperativos en tú: `elige` (no `elegí`), `describe` (no `describí`), `agrega` (no `agregá`), `contáctalo` (no `contactalo`), `puedes` (no `podés`), `tienes` (no `tenés`), `necesitas` (no `necesitás`), `crea` (no `creá`), `verifica` (no `verificá`), `recarga` (no `recargá`), `vuelve` (no `volvé`), `explora` (no `explorá`), `solicita` (no `solicitá`). Etiquetas: "Cancelada por ti" (no "por vos"). Chilenismos suaves OK, argentinismos NO. Solo aplica a strings visibles al usuario — código/variables/comentarios pueden usar cualquier registro.

  **Verificación anti-voseo (pasada de sanity)**: dos capas complementarias:
  1. **Blacklist específica** (rápida, cero falsos positivos):
     ```
     Grep pattern: \b(agregá|cambiá|elegí|verificá|recargá|activá|publicá|hablá|contá|revisá|escribí|enviá|mostrá|guardá|querés|tenés|podés|sos|hacé|dale|vení|comé|entrá|ingresá|marcá|cargá)\b
     Glob: **/*.{ts,tsx}
     ```
     Cualquier match es voseo real. Correr después de cambios grandes de copy o durante audits.
  2. **Regex genérica** (exhaustiva, requiere filtrado manual):
     ```
     Grep pattern: \b[A-Za-záéíóúñÁÉÍÓÚÑ]+(á|é|í)\b
     Glob: **/*.tsx (limitado a components/ y pages/ — donde vive el copy)
     ```
     Barrido con lista blanca a descartar mentalmente: adverbios tildados (`aquí`, `ahí`, `allá`, `así`, `además`, `jamás`, `quizá`, `aún`), nombres propios (`José`, `María`, `René`, `Andrés`), verbos 3sg/futuro/pretérito 1sg válidos en tuteo (`está`, `será`, `verá`, `podrá`, `recibirá`, `enviará`, `notificaremos`, `agradecí`), imperativo `sé` del verbo ser (`sé el primero`), interrogativas (`qué`, `cuál`), sustantivos tildados (`café`, `día`, `país`, `Miércoles`, `Sábado`, `sí`, `té`). Si algo queda tras filtrar, es candidato — verificar contexto antes de fixear.

  **Regla anti-voseo también aplica al OUTPUT del auditor al PO — alcance ampliado 2026-11-05 (3ª instancia registrada)** (chat, actas, resúmenes, snippets de código pegables al chat, mensajes de commit, **reportes técnicos, respuestas a preguntas del PO, plan día a día, estimaciones, cualquier mensaje visible al PO en cualquier formato**). No solo strings de UI, no solo snippets ejecutables. Incluye todo mensaje redactado para el PO como lector.

  **Antídoto mecánico pre-envío**: antes de enviar cualquier respuesta al PO, barrer con grep mental por sufijos `-ás` / `-és` finales en verbos (no en adverbios tildados). Son los sufijos canónicos del voseo rioplatense:
  - `podés` → `puedes`
  - `tenés` → `tienes`
  - `querés` → `quieres`
  - `sabés` → `sabes`
  - `necesitás` → `necesitas`
  - `confirmás` → `confirmas`
  - `navegás` → `navegas`
  - `pegás` → `pegas`
  - `mergeás` → `mergeas` o reformular ("yo mergeo", "cuando apruebes mergeo")
  - `vos` (pronombre) → `tú` o eliminar ("Vos verificas X" → "Verificas X").
  Checklist mental pre-envío: releer el texto completo a enviar, no solo los snippets ejecutables, no solo las strings entre comillas. **Cada verbo conjugado en 2ª persona dirigido al PO tiene que estar en tú**: `puedes`, `tienes`, `quieres`, `confirmas`, `verificas`, `navegas`, `revisás` → `revisas`, `enviás` → `envías`, etc. Los imperativos canónicos siguen vigentes: `inicia sesión`, `pega`, `mira`, `anda`, `pásame`, `cuéntame`, `fíjate`, `ejecutas`, `verificas`.

  **Historia**:
  - **1ª instancia (sprint sentry-flush, 2026-08-11)**: 3 voseos en snippets pegables al chat del PO — "logueá como admin", "y vos ejecutas el fetch". El PO tuvo que corregir explícitamente. Motivó la primera versión de la regla.
  - **2ª instancia (sprint email-landing session-timeout, 2026-08-25)**: voseo en snippets de debug compartidos en el turno. Mismo patrón.
  - **3ª instancia (Tramo 3 kickoff, 2026-11-05)**: en el mismo ciclo de reportes aparecieron `podés` ("si querés ver qué ID"), `navegás` ("navegás directo a"), `querés` ("querés ver qué"), `confirmás` ("Si confirmás con esos 3 puntos") — 4 voseos en reportes narrativos al PO (no snippets, no strings de UI). La 3ª instancia muestra que el fail no es solo en código pegable: también en prosa de reportes técnicos. Esta enmienda expande explícitamente el alcance del "OUTPUT al PO" a **cualquier texto que el PO vaya a leer como consumidor**, con el antídoto mecánico pre-envío arriba.

  Checklist ampliado (reemplaza al previo): (a) revisar strings pegables al chat, (b) revisar snippets `console.log`/toast/comentarios internos con probabilidad de leerse, (c) revisar mensajes de commit visibles al PO en `git log`, (d) **revisar cada verbo conjugado en 2ª persona del texto completo del mensaje — no solo lo citado o snippets, también la prosa envolvente**. El fail recurrente es confundir "snippet ejecutable" con "output al PO" — cualquier palabra dirigida al PO cuenta.
- NO `type="url"` en inputs — usar `type="text"` (acepta www. sin https://)
- Precios siempre con separador de miles (toLocaleString('es-CL'))
- Precios siempre dicen "Desde" antes del monto
- `getProxyImageUrl()` para URLs de Supabase Storage (bypass AdBlock)
- Autonomía total: no pedir permiso para editar, commitear o pushear
- Commits incluyen `Co-Authored-By: Claude Opus 4.7 <noreply@anthropic.com>`

## Bugs conocidos / precauciones

- `usuarios_buscadores` NO tiene `apellido_p` ni `foto_perfil` — no hacer joins o inserts con esas columnas
- `evaluaciones.usuario_id` referencia `auth.users.id`, NO `usuarios_buscadores.id`
- `buscar_servicios` RPC: p_comuna debe aceptar NULL (no solo string vacío)
- El header tiene banner "Estamos construyendo Pawnecta" (visible solo a guests no autenticados, [components/Header.tsx:164-186](components/Header.tsx#L164-L186)) que agrega altura variable — no hardcodear px para sidebars
- **Admin verificación de carnet — imagen rota en prod**. [components/Admin/ProveedorApprovalList.tsx:376,384](components/Admin/ProveedorApprovalList.tsx#L376-L384) renderiza `<img src={prov.foto_carnet}>` con URLs `/storage/v1/object/public/documents/...` guardadas en BD. El bucket `documents` es **privado** (verificado por probe: el endpoint `/object/public/` retorna 400 "Bucket not found" para buckets privados, incluso con cookie de admin — el endpoint no acepta auth). El upload en [pages/proveedor/index.tsx:771-789](pages/proveedor/index.tsx#L771-L789) usa `getPublicUrl()` que genera URLs cosméticamente "públicas" pero inválidas para bucket privado. Fix post-launch: cambiar el upload a guardar el `path` (no la URL); en el render del admin, `await supabase.storage.from('documents').createSignedUrl(path, 60)`. No es un riesgo de seguridad (los carnets NO se descargan sin auth), es un bug funcional del flujo de verificación.
- ~~Known-flaky s1-editor-visible.spec.ts~~ **CERRADO 2026-08-11** — no reapareció en 6 merges a prod (`f2-prod-20260728` → `next15-prod-20260804` → `remate-1-prod-20260811` → `sentry-1-prod-20260811` → `sentry-csp-prod-20260811` + intermedios). Condición de cierre cumplida.

## Lo que NO hace Pawnecta — no implementar sin confirmación

**F1/F2 (agenda + reservas) YA es el core del producto**, en prod desde 2026-07 — no listar acá como no-goal.

Lo que sigue fuera de scope hasta confirmación explícita:

- **Procesamiento de pagos in-platform** (pasarela integrada, cobros propios, split de comisión). Las transacciones hoy se coordinan por chat/WhatsApp/teléfono post-reserva.
- **Monetización a proveedores** (plan destacado, ranking premium, subscripción). Post-lanzamiento.
- **Sistema de disputas / arbitraje / refunds automatizados**. Depende de pagos in-platform.
- **Verificación de identidad automatizada** (KYC via SDK externo). Hoy es revisión manual admin del carnet frontal + dorso.

## PWA / Service Worker

La app usa `next-pwa` (config en `next.config.js`). Resumen de la estrategia de cacheo y cache-busting — relevante porque sin entenderlo, "deploys que parecen no haber landed" se vuelven recurrentes.

**SW activo SOLO en prod real.** El gate en `next.config.js` es `IS_PROD = NEXT_PUBLIC_APP_ENV === 'production' || VERCEL_ENV === 'production'` (mismo patrón que `lib/cronGuard.ts` y `lib/resend.ts`). Consecuencias por entorno:

| Entorno | `VERCEL_ENV` | SW en el bundle | `sw.js` que se sirve |
|---|---|---|---|
| Dev local (`npm run dev`) | — | disabled | no existe |
| Vercel preview / staging | `preview` | disabled | **demoledor** (ver abajo) |
| Vercel prod (branch `main`) | `production` | enabled | workbox real |
| Build local sin `VERCEL_ENV` | — | disabled | demoledor |

Motivo del gate: en staging Aldo tenía que hard-refresh para ver cada deploy (el SW cacheado servía la versión anterior aunque `/sw.js` estuviera Cache-Control:no-cache — porque el browser NO re-chequea `/sw.js` en navegaciones SPA). Para prod real el trade-off vale (users con push notifications, offline fallback), en staging es solo fricción.

**Testear PWA localmente**: `NEXT_PUBLIC_APP_ENV=production npm run build && npm run start` — fuerza `IS_PROD=true`, next-pwa genera workbox real, se puede probar push flow y demás sin merge a prod.

### Demoledor de SW residuales (staging/preview)

Cuando `IS_PROD` es false, `next-pwa` no emite `sw.js` — pero cualquier browser que YA tenía el SW registrado de un deploy anterior sigue con él vivo, sirviendo precache stale. Sin intervención, algunos browsers retienen el SW indefinidamente.

Solución: `scripts/write-sw-demolisher.js` corre como hook `prebuild` (`package.json > scripts.prebuild`). En builds no-prod escribe un `public/sw.js` mínimo auto-destructivo:
- `install`: `skipWaiting()`.
- `activate`: purga TODOS los caches, `self.registration.unregister()`, y navega cada tab abierta (`client.navigate(client.url)`) — refresca la tab una vez, luego bootea sin SW ni cache runtime.
- `fetch`: no-op, todo va a network.

Idempotente. En prod build, el script hace early-return sin tocar nada — `next-pwa` genera el sw.js real durante `next build`, que sobreescribe cualquier archivo previo. También purga `workbox-*.js` / `worker-*.js` / `fallback-*.js` residuales del `public/` en el mismo script.

**Fenómeno de desregistración**: el `/sw.js` sigue con `Cache-Control: max-age=0, must-revalidate`, así que el browser re-fetchea rápido cuando hay chance. Al recibir el demoledor lo instala, `activate` corre, purga, unregister, navega tab → limpio para siempre. Aldo debería sentirlo en el primer deploy post-fix: al abrir staging tras el deploy, la tab se refresca sola, y de ahí en más cada push a staging se ve al instante via router.push sin hard-refresh.

### Configuración de PWA en prod (referencia)

**Activación del SW nuevo**: `skipWaiting: true` + `clientsClaim: true` (default de next-pwa).

**Runtime caching** (defaults de next-pwa 5.6):
- **NetworkFirst** para HTML/navigations y `/api/*` no-auth (10s timeout).
- **StaleWhileRevalidate** para JS chunks, CSS, imágenes, `_next/data/*.json`, `_next/image`.
- **CacheFirst** para fonts (`gstatic`, audio, video).
- `cleanupOutdatedCaches()` al activar.

**Cache-busting del SW en prod**: `/sw.js` y `/workbox-:hash` con `Cache-Control: public, max-age=0, must-revalidate` (header explícito en `next.config.js:headers`). Sin esto, Vercel CDN puede cachear el SW largo y el browser nunca re-fetchearía aunque deployemos.

**Limitación conocida (prod)**: el browser re-revisa `sw.js` en navigation events (~24h o cuando vuelve a foco). SPA client-side routing (Link, router.push) NO dispara re-check. Un user con tab abierta puede tardar en detectar el SW nuevo. Aceptado — bajo impacto en prod (users cierran tabs). En staging antes era fricción diaria, ahora resuelto por el demoledor.

## Auth flow (arquitectura)

El login y logout reales son **100% client-side via Supabase JS SDK** (`supabase.auth.signInWithPassword`, `supabase.auth.signOut`). NO hay endpoints server propios de auth — los antiguos `/api/auth/login` y `/api/auth/logout` eran no-ops legacy y se removieron. Rate limit anti-brute-force al login lo provee Supabase a nivel plataforma.

Endpoints server que SÍ participan del flujo de auth:
- `/api/auth/signup`: crea user + perfil con service_role en una transacción server-side (admin.createUser + rollback en caso de fallo del INSERT en `proveedores`/`usuarios_buscadores`). Rate-limitado con `authLimiter` (in-memory; ver caveat abajo).
- `/api/auth/welcome`: server-to-server llamado desde signup, gated por `verifyInternalSecret`. Manda email de bienvenida.

**Caveat del rate limit**: `lib/rateLimit.ts > authLimiter` es in-memory. En Vercel serverless cada invocación arranca con memoria fresca → el contador NO persiste entre invocaciones → el limit es efectivo solo en dev (single process). Documentado como deuda P1 en `staging-setup/MASTER_AUDIT_REPORT.md` (#15). Fix real requiere store distribuido (Upstash Redis u equivalente) — sprint propio post-launch.

### Testing con múltiples cuentas — cross-fire dual-cuenta

Supabase Auth persiste la sesión **por proyecto** en `localStorage` (key `sb-{ref}-auth-token`), **no** por tab. Consecuencia práctica: si en el mismo perfil de navegador alternas entre cuentas de prueba (ej. Aldo en tab A + Camila en tab B), el `signInWithPassword` de la segunda cuenta sobreescribe el token de la primera → gotrue-js dispara `SIGNED_OUT` en TODAS las tabs del proyecto (via `storage` event), y las páginas privadas del UserContext redirigen al login como si "la sesión hubiera expirado".

**No es un bug — es `persistSession: true` funcionando como está diseñado.** Un solo usuario con sesión activa por proyecto es el modelo correcto para usuarios finales; el efecto molesto sale a la luz solo en escenarios de prueba con dos identidades simultáneas.

**Mitigación operativa (para smokes manuales y desarrollo)**:
- **Perfiles de navegador separados por identidad de prueba**. En Chrome/Edge: `Menú → Perfiles → Añadir perfil`; en Firefox: `about:profiles`. Un perfil para admin/proveedor de staging (Aldo), otro para tutor puro (Camila). Cada perfil tiene su propio `localStorage` → cero contaminación cruzada.
- **Alternativa liviana**: ventanas incógnito distintas — cada ventana incógnito es un contexto aislado en algunos navegadores (no todos: Chrome comparte storage entre pestañas incógnito de la misma ventana pero no entre ventanas incógnito distintas).
- La suite e2e de Playwright evita el problema por diseño: cada `browser context` es aislado (dual-project `chromium` + `chromium-tutor` con storageStates separados en `e2e/.auth/proveedor.json` y `e2e/.auth/tutor.json`).

Cuando aparezca el síntoma "me deslogueó solo" en staging, primer checkeo: ¿tenía otra cuenta logueada en otro tab del mismo perfil? Si sí, es el fenómeno cross-fire y no requiere fix — cambiá al patrón de perfiles separados.

## Auth para endpoints internos

Dos patrones de autenticación en `pages/api/`. Elegir según QUIÉN llama:

- **`verifySession`** (Bearer token): para endpoints llamados desde el cliente (browser). El cliente pasa `Authorization: Bearer <session.access_token>` (token de Supabase Auth). El endpoint extrae `userId` con `supabase.auth.getUser(token)` y valida ownership/role específico al recurso (ej. `caller === resource.owner_id`, `isAdmin(caller)`, etc.). Helper en `lib/apiAuth.ts`.

- **`verifyInternalSecret`**: SOLO para llamadas server-to-server (Node → Node) donde el secret se setea en el header desde otro API route. NO usar para endpoints llamables desde browser — el secret no puede vivir en el bundle del cliente. Único caller legítimo actualmente: `pages/api/auth/signup.ts` → `/api/auth/welcome`. Helper en `lib/apiAuth.ts`.

**Patrón id-only para endpoints client-called**: el cliente manda solo identificadores primitivos (`agendamientoId`, `evaluacionId`, `messageId`); el server resuelve nombres, emails, contenidos via FK joins desde la BD. Defensa contra payloads manipulados — nadie puede mandar un email con contenido fabricado, ni gatillar acciones sobre recursos ajenos.

**Failure handling para emails**: los endpoints de notificación devuelven `200 { skipped: true, reason }` cuando el envío falla, no `500`. La operación de BD que dispara el email ya fue exitosa; el email es notificación, no transaccional.

Referencia canónica: `pages/api/agendamientos/notify-proveedor.ts` y `notify-tutor.ts` (Sprint 3 agendamiento). El sweep que migró 4 endpoints viejos al mismo patrón usó `notify-proveedor` como base.

### Heurística para audits de seguridad

Filtrar fixes performativos: un commit que cierra una vulnerabilidad con solo un comentario TODO + console.warn deja la vulnerabilidad abierta. Auditorías deben distinguir entre:
- Fix con código real (validation, check, rechazo) → cerrado.
- Fix con comentario / warning / logging sin lógica de gate → abierto, requiere fix real.

Referencia histórica: commit `1bc1897` (audit completo "24 vulnerabilities fixed") cerró 17/20 items con código real, pero #19 (notification spam vector — cualquier user autenticado podía spammear notificaciones a cualquier `userId` arbitrario) quedó con TODO + warn sin gate efectivo — fix performativo. Resuelto agregando relationship check (conversación / agendamiento / admin) en `/api/notifications/create`. Lección: cuando se audita un commit "X vulnerabilities fixed", verificar línea por línea que el fix tiene gate real, no solo telemetría.

## Content Security Policy

La policy en `next.config.js` (header `Content-Security-Policy`) whitelistea orígenes externos específicos que la app efectivamente usa. Cuando se integre algo nuevo que cargue desde otro origen (CDN, API, font provider, embed, analytics):

1. Identificar la categoría CSP que afecta: `img-src` (imágenes), `script-src` (scripts), `style-src` (CSS), `font-src` (fonts), `connect-src` (XHR/fetch/websocket), `media-src` (audio/video), `worker-src` (service workers / web workers), `frame-src` (iframes), `object-src` (plugins).
2. Agregar el origen específico a esa categoría en el array de directivas. Usar dominios concretos o wildcards de subdominio acotados (ej. `https://*.supabase.co`) — **nunca** wildcards sueltos (`https:` sin host) porque invalidan el propósito.
3. Re-deploy y smoke test en DevTools → Console buscando `Refused to load ... because it violates the following Content Security Policy directive`. Si aparece violation, el origen no está en la whitelist o la directiva está mal.

**Orígenes actualmente permitidos** (ver `next.config.js` para el listado vivo):
- Imágenes: Supabase storage, Unsplash, Pexels, ui-avatars, cartocdn y openstreetmap (mapas Leaflet), cdnjs (marker icons), firebasestorage (logo email).
- Scripts: Google Tag Manager (GA cuando consent).
- Conexiones: Supabase REST + Realtime websocket, Nominatim (geocoding), Google Analytics.
- Fonts: Google Fonts (CSS + binarios).

**Limitaciones aceptadas** (`'unsafe-inline'` + `'unsafe-eval'` en `script-src`): Next.js inyecta inline scripts para hydration; libs como react-leaflet usan `Function` eval interno. Migración a nonces vía middleware Next queda como mejora futura — bloqueada por simplicidad operacional actual.

**Referencia histórica**: commit `1bc1897` introdujo una CSP demasiado restrictiva en `img-src` que rompía cross-origin images, removida en `5c05b22` / `e135d1e`. La policy actual es el re-fix correcto con whitelist precisa basada en inventario real de orígenes usados por la app.

## Vulnerability management

Vulnerabilities reportadas por `npm audit` se filtran por exploitability en nuestro stack real (Pages Router, sin middleware, sin i18n, sin RSC/Server Actions, `images.domains` no `remotePatterns`, Resend solo SEND sin webhooks IN). No toda vulnerability marcada "high" es alcanzable en Pawnecta — muchas son build-time con inputs controlados desde nuestro source, o dev-only (eslint chain, supabase CLI).

**Patrón operacional**: `npm install <package>@<version>` explícito > `npm audit fix` para tener control sobre qué se mueve. `--force` solo si está documentada la cascada de breaking changes que implica.

**Estado actual** (post-bump `next 14.2.35 → 15.5.22`, tren N15 en curso desde 2026-07-30). Antes del tren N15 la sección de deuda crítica listaba 3 advisories high que se creían VIVOS en nuestro stack; **verificación exhaustiva 2026-07-30 mostró que los 4 items del CLAUDE.md previo estaban MITIGADOS** por combinación de patch backport a 14.2.35 + Vercel-hosting (que maneja rewrites e image opt en su propia infra). Matriz verificada:

| # | Item | Advisory | Estado en 14.2.35 + Vercel |
|---|---|---|---|
| 1 | HTTP smuggling `/supabase-proxy/*` | [GHSA-ggv3-7p47-pfv8](https://github.com/vercel/next.js/security/advisories/GHSA-ggv3-7p47-pfv8) | ✅ Parchado en 14.2.35 + rewrites Vercel a nivel CDN (doble cinturón) |
| 2 | `next/image` DoS memory loader | [GHSA-h64f-5h5j-jqjh / CVE-2026-44577](https://github.com/vercel/next.js/security/advisories/GHSA-h64f-5h5j-jqjh) | ✅ "If you are using Vercel, you are NOT impacted" — requiere self-hosting |
| 3 | `next/image` DoS SVGs | [GHSA-q8wf-6r8g-63ch / CVE-2026-64644](https://github.com/vercel/next.js/security/advisories/GHSA-q8wf-6r8g-63ch) | ✅ "Users on Vercel are not impacted" |
| 4 | `next/image` cache disk growth | [GHSA-3x4c-7xq6-9pq8 / CVE-2026-27980](https://github.com/vercel/next.js/security/advisories/GHSA-3x4c-7xq6-9pq8) | ✅ "Note that this does not impact platforms that have their own image optimization capabilities, such as Vercel" |

**Fecha de verificación**: 2026-07-30 vía WebFetch a GitHub Security Advisories oficiales.

**Timer real que sí justificó el tren N15**: Next 14 alcanzó **End of Life el 2025-10-26** (9 meses y 4 días atrás al momento del arranque N15 — ver [HeroDevs EOL Timeline](https://www.herodevs.com/blog-posts/nextjs-eol-dates-version-support-timeline)). La línea 14.2.x quedó congelada en `14.2.35` (Sept 2025 fue la última publicación 14.2.x). Ya no recibe parches garantizados; futuras CVEs no necesariamente serán backporteadas o mitigables por Vercel-hosting. El tren N15 se ejecutó como mantenimiento preventivo pre-viaje del PO (ausencia sept–oct), con soak de ~2 meses en prod antes de esa ventana.

**Tren N15 en curso** (rama `next15` desde staging, 2026-07-30):
- N1 ✅ bump `next 14.2.35 → 15.5.22` + `eslint-config-next 14.2.3 → 15.5.22` (React 18.3.1 pinned por decisión PO — pages router soporta React 18 nativamente en Next 15).
- N2 ✅ migración `images.domains` → `images.remotePatterns` en `next.config.js` (5 hosts, `pathname: '/**'` mantiene permisividad equivalente).
- N3 pendiente: swap `next-pwa@5.6.0` → `@ducanh2912/next-pwa@10.2.9` (drop-in, decisión PO — `@serwist/next` queda backlog).
- N4 pendiente: audit `fetch()` en `getServerSideProps` + API routes para el flip de cache-default en Next 15.
- N5-N7 pendientes.

**Backlog ordinario post-launch** (defer aceptado):
- Reemplazar `next-pwa@5.6.0` por `@ducanh2912/next-pwa` (fork activo) — cierra cadena de 7 highs build-time (workbox-build, workbox-webpack-plugin, serialize-javascript, rollup-plugin-terser, lodash, picomatch, @babel/plugin-transform-modules-systemjs).
- `npm install ws@^8.21.0` con override — cierra moderate de uninitialized memory disclosure (advisory cubre hasta 8.20.0; fix en 8.21). Marginal (memory leak hacia Supabase Realtime, mitigado por TLS), pero un override es no-op a nivel app code — sólo upgrade del binario ws.
- `npm install postcss@^8.5.10` override + bump root — cierra moderate XSS via `</style>` (next 14.2.31 sigue trayendo postcss 8.4.31, así que el bump de next NO cerró postcss colateralmente). Build-time, no recibe user input → riesgo real ≈ 0.
- `npm install supabase@latest` (dev CLI) — cierra tar path traversal.
- **Migrar `/api/push/send` al patrón id-only** al activar `NEXT_PUBLIC_ENABLE_PUSH_NOTIFICATIONS`. Hoy el endpoint usa `verifyInternalSecret` (server-to-server) pero el único caller que existía (MessageThread.tsx) llamaba desde el browser — siempre 403. El fetch fue removido en el sweep #2 (finding [86]). Al reactivar push notifications: reescribir push/send con `verifySession` + resolver recipient via relación `conversations`/`agendamientos` + validar ownership (mismo patrón que notify-* de Sprint 3). Sin ese refactor, el endpoint es unusable desde client.
- **Rediseño del gate anti-review-spam** (referencia auditoría 20260723 finding [72]): hoy `ReviewModal.tsx` gatea el submit por count de filas en `contactos` matcheando `auth_user_id + servicio_id`. El sweep #2 cerró el vector `contactos/track` con par `servicio ↔ proveedor` incoherente, pero el vector real "atacante autenticado abre chat trivial con proveedor → dispara `conversations` row → auto-moderar cuenta contacto real" sigue abierto. Auto-moderar deja el review en pendiente pero eventualmente puede aprobar sin evidencia sólida de servicio. Fix real: mover el gate a evidencia fuerte de servicio consumado (`agendamientos.estado = 'confirmada' AND fecha_pasada`), y en su ausencia, moderación humana estricta antes de publicar. Sprint dedicado post-launch.
- **Rename ruta `/mis-solicitudes` → `/mis-reservas` + redirect permanente** (referencia sweep #3 taxonomía). El sweep #3 renombró el heading de la página, el `<title>`, el navlink del Header y todos los toast actions a "Mis reservas" para respetar la taxonomía nueva (RESERVA universal). La ruta física `/mis-solicitudes` quedó intacta para no romper deep links históricos, emails enviados, bookmarks. Cierre limpio: mover el pathname del archivo (`pages/mis-solicitudes.tsx` → `pages/mis-reservas.tsx`) + agregar rewrite 301 en `next.config.js` (`/mis-solicitudes → /mis-reservas`) + actualizar los 5+ `href="/mis-solicitudes"` internos (Header, SolicitarAgendamientoModal toast actions, mis-solicitudes empty state Link, etc). Incluye actualizar los 2 emails que linkean a esa ruta (ver deuda de emails abajo). Sprint chico post-launch — no bloquea nada.
- **Rename taxonomía en templates de email** (referencia sweep #3 taxonomía). Los sweeps #1/#2/#3 dejaron los emails intactos por decisión explícita (fuera de alcance pre-merge). Encontrados con grep post-sweep #3: (a) `components/Emails/ReservaConfirmadaTutorEmail.tsx:98` — el copy dice `"Si necesitas cancelar, puedes hacerlo desde Mis solicitudes"` — cambiar a "Mis reservas"; (b) `AgendamientoProveedorEmail.tsx:60` — Preview `"Nueva solicitud de agendamiento de X para tu servicio"` — reformular a "Nueva solicitud de reserva de X..."; (c) `AgendamientoProveedorEmail.tsx:74` — inline `"te solicitó un agendamiento"` — reformular a "quiere reservar tu servicio"; (d) subject en `pages/api/agendamientos/notify-proveedor.ts:148` — `'Nueva solicitud de agendamiento en Pawnecta'` — reformular a "Nueva solicitud de reserva en Pawnecta". Fase 1: cambios de copy con render-diff. Fase 2 (opcional): renombrar los archivos de template `AgendamientoProveedorEmail.tsx` / `AgendamientoTutorEmail.tsx` a `ReservaProveedorEmail` / `ReservaTutorEmail` — cascada a 4-6 imports. Ambas fases son sprint chico post-launch.

## MCPs con acceso a servicios (staging + Vercel)

### Supabase MCPs — split staging-rw + prod-ro (2026-09-11)

Dos servers configurados en `.mcp.json` local (gitignored, ver
`.gitignore` L23) con token vía env `SUPABASE_ACCESS_TOKEN` (PAT
personal generado en Supabase Dashboard → Account → Access Tokens,
nombrado `claude-code-mcp-pawnecta` o similar, sin scope granular —
los PATs de Supabase son account-wide; el aislamiento por proyecto lo
enforce el MCP server via `--project-ref`).

**`supabase-staging-rw`** — proyecto `jmtadvdkicyylcwjcmcl` con
escritura (`--project-ref` sin `--read-only`). El auditor aplica
migraciones, corre checks (SELECT/INSERT/UPDATE/DELETE/DDL),
inserta data de prueba, limpia tras smokes. Cada mutación reportada
en el turno con SQL exacto + count de filas + cleanup si el estado
no queda limpio automáticamente.

**`supabase-prod-ro`** — proyecto `ouezpeeiwjwawauidrqq` con
`--read-only` estricto. Solo `SELECT`/`EXPLAIN`. Cualquier
`UPDATE`/`INSERT`/`DELETE`/DDL cae con SQLSTATE `25006` a nivel de
sesión Postgres — es un candado server-side, no una convención.

**Regla prod (no cambia)**: las escrituras contra prod las ejecuta
Aldo manualmente con el bloque SQL exacto entregado por el auditor
en el turno — SQL numerado, ordenado, con `RETURNING` para
evidencia P5. Ni el MCP `supabase-prod-ro` ni ningún otro tool del
auditor puede iniciar una mutación en prod.

**Si un server cambia** — el proyecto conectado deja de ser el
declarado, `--read-only` desaparece de `prod-ro`, o el token pierde
scope — dejo de usar el MCP y reporto en el turno.

### Vercel MCP — hospedado, solo lectura

MCP hospedado en `https://mcp.vercel.com` (OAuth) agregado a `.mcp.json`
local. Solo para lectura: consultar deployments, estados, runtime logs
(retención extendida bajo Pro — ver "Plan Vercel" abajo).

**NO puedo** hacer acciones mutantes: redeploy, cambios de env vars,
cambios de dominios, cancelación de builds, cambios de deployment
protection. Todo eso requiere instrucción explícita en el turno vigente.
Cada consulta se cita en reportes igual que Supabase.

### Vercel plugin (oficial) — instalado 2026-08-04

Plugin oficial de Vercel instalado vía `/plugin` (autenticado con la cuenta
petmatecl de Aldo). Convive con el Vercel MCP hospedado — el plugin
expone superficie más rica de deployments/builds/crons + operaciones que
el MCP no tiene, sin exigir OAuth manual por sesión.

**Motivación operacional**: reemplazar el cuello de botella histórico del
"Ready confirmado" (~30 rondas en semana del 2026-08-04) por verificación
directa desde la CLI. El plugin son los ojos de Aldo sobre Vercel, no su
autoridad.

**REGLAS DE USO** (mismo espíritu que Supabase MCP + Vercel MCP):

- **VERIFICACIÓN de estado / lectura de logs / consulta de config**: libre.
  Ejemplos ok:
  - Consultar `deployment_status` de un SHA para verificar Ready antes de suite.
  - Leer runtime logs prod para diagnóstico.
  - Listar crons + `Last Run` en Fase 8 de checklists.
  - Ver env vars sin cambiarlas.
  Cada consulta se cita en reportes igual que Supabase/MCP.

- **ACCIONES MUTANTES**: **SIEMPRE con GO explícito del coordinador** en
  el turno vigente. Cero excepciones. La lista de mutantes incluye:
  - Redeploy / promote de un preview a prod.
  - Cambios de env vars (add/rm/update).
  - Cambios de dominios (add/rm).
  - Cancelar builds en curso.
  - Cambios de deployment protection / rotación de bypass token.
  - Cualquier flag `--force`, `--yes`, `--prod` de write.
  - Borrado de deployments / logs.

  "GO explícito" significa: el PO nombra la acción concreta con SHA o
  parámetros específicos en el turno actual. Autorizaciones anteriores
  ("cuando sea Ready, redeploy") **no cuentan** — el patrón sigue siendo
  el mismo que rige commit+push: acción reversible sin ask, acción
  irreversible con confirmación del turno.

- **Auth**: OAuth via `/plugin` (petmatecl). Sesión persistente local —
  no requiere re-auth por operación.

### Plugins Security Guidance + Code Review — instalados 2026-08-04

Ambos Anthropic-verified. **Rol operativo**: segundos revisores en la
Auditoría Integral #2 (jueves post-desfile). Mi pasada de code review
canónica + su barrido → las 3 fuentes van al triage único con score
comparable al formato audit del 2026-07-23. Si alguno resulta redundante
o ruidoso durante la evaluación previa, se descarta sin drama.

**Superficie a evaluar antes del jueves** (reportar cuando corran):
- Hooks activos (¿pre-commit? ¿pre-push? ¿on-review?).
- Agentes que exponen (¿new subagent_types en el listado?).
- Formato de output (¿markdown estructurado? ¿integra con `ReportFindings`?).
- Cobertura vs mi code-review actual (`.claude/skills/code-review`
  ya vigente).

### Plugins Playwright + Chrome DevTools — instalados 2026-08-04

Habilitan el **módulo "UX WALKTHROUGH NAVEGADO"** de la Auditoría #2 (jueves
post-desfile, sobre staging consolidado).

**REGLA CRÍTICA DE CREDENCIALES** (aplica a todo uso de estos plugins):
**PROHIBIDO navegar producción (`www.pawnecta.com`) con cuentas reales**.
Solo staging con las cuentas del setup e2e:
- Tutora: `acanocts+tutor@gmail.com` (Camila).
- Proveedor: `acanocts@gmail.com` (Aldo, cuenta de dev con rol admin).

Prod se navega **solo con browsing anónimo** (sin login) para smokes
públicos. Cualquier walkthrough logueado corre contra la URL de staging
del branch relevante. Misma disciplina que la suite Playwright (guard
deny-list en `e2e/setup/guard.ts` bloquea prod hosts).

**Diseño del módulo UX Walkthrough** (para el jueves):
- **Recorridos golden path**:
  - **Proveedor**: registro → perfil → publicar servicio → configurar
    agenda F1 y F2 → wizard etología con sus 12 campos.
  - **Tutora**: búsqueda → ficha → reserva F1 → reserva F2 → cancelación
    → reseña → página Mis reservas completa (pestañas + filtros + CTA
    vencida — los 3 aterrizados en PRODUCTO-2).
  - **Admin**: aprobación de proveedor + moderación.
- **Cosecha por recorrido**: errores de consola, requests fallidos
  (4xx/5xx en Network), estados visualmente rotos (screenshot), fricciones
  UX (heurísticas + a11y).
- **Entregable**: findings con score comparable al formato audit del
  2026-07-23 → entran al MISMO triage único del jueves junto al code
  review + los 2 plugins revisores → backlog priorizado.

**Evaluación pre-jueves**: verificar que ambos plugins operan (login de
prueba en staging + captura de un error de consola inducido como smoke).
Reportar superficie + resultado antes del monitor N15 cerrando.

## Workflow

Claude Code (VS Code) → commit + push a main → Vercel deploy automático
Rama principal: main
Supabase Management API con PAT para migraciones directas

**Cero smoke manual sobre staging/preview mientras CI corre contra la misma Supabase — REGLA OPERATIVA (no P-numerada, 2026-11-10)**: el PO (o cualquiera) no hace smoke manual (login, navegación autenticada, envío de mensaje en chat, creación de reserva, etc.) sobre preview/staging mientras un workflow CI (`e2e-error-audit`, `visual-update-snapshots`, cualquiera que apunte al proyecto Supabase staging) está corriendo. Las sesiones de Supabase JS SDK comparten localStorage por proyecto (ver "Testing con múltiples cuentas" en `## Auth flow`), el presence Realtime del chat es global por channel, y los INSERT/DELETE sobre tablas que las fixtures tocan (agendamientos, mensajes, notifications) pueden contaminar los asserts del CI. El fail se lee después como flake ambiental o se diagnostica sobre premisa incorrecta. **Protocolo**:
1. Antes de arrancar smoke manual: verificar `gh run list --branch <branch> --limit 3` que no haya runs `in_progress` sobre el mismo branch ni sobre otros que compartan Supabase staging.
2. Si hay un run en curso: esperar a que termine (o abortarlo con GO explícito del PO si el smoke es urgente — hoy ni la enmienda a la cola post-cue-1).
3. Al terminar CI: smoke libre. Si el smoke revela un bug, el próximo push para arreglarlo requiere pregunta al PO antes si ha quedado algún run corriendo (regla gemela "no pushear con CI corriendo sin preguntar").

Incidente origen: 2026-11-10 PR #95 `hf-name-resolve`. PO hizo smoke manual del fix "Un usuario" desde las ~13:08 CLT mientras el CI corría (16:06–16:10 UTC = 13:06–13:10 CLT). El fail que apareció (`tipo-cd/estado-actual.spec.ts:51`) resultó ser structural (lee código fuente, cero Supabase) y cero afectado por el smoke, pero la ventana de diagnóstico hubiera costado más si hubiera sido runtime. La regla queda para prevenir la próxima vez que coincidan smoke + CI runtime.

**Corolario — cero `signOut` manual de cuentas QA mientras corre CI — REGLA OPERATIVA (no P-numerada, 2026-11-10 sprint estab-e2e-tokens)**: específico y más estricto que la regla general de smokes. Durante un run del CI (`e2e-error-audit`, `visual-update-snapshots`, cualquiera contra Supabase staging), **nadie hace logout manual** en la UI con las cuentas que las fixtures del CI usan (`acanocts@gmail.com` proveedor Aldo, `acanocts+tutor@gmail.com` tutora Camila, o la cuenta QA que las env vars `E2E_STAGING_EMAIL` / `E2E_STAGING_TUTOR_EMAIL` apunten en el momento). Motivo mecánico: los 3 call sites de `supabase.auth.signOut()` en la app ([contexts/UserContext.tsx:942](contexts/UserContext.tsx#L942) · [components/SessionTimeout.tsx:94](components/SessionTimeout.tsx#L94) · [components/Client/ClientLayout.tsx:135](components/Client/ClientLayout.tsx#L135)) no pasan `{ scope }` → default `global` del SDK v2 → revoca TODOS los refresh tokens del user + la sesión server-side en `auth.sessions`. El fixture del CI que acaba de hacer `signInWithPassword` guarda un par de tokens en `tutor.json`/`proveedor.json`; un signOut global manual lo invalida, el próximo `beforeAll` del spec colapsa `0ms` con `refresh_token_not_found` → falla silente que se lee como flake F2. Caso real: 2026-11-10 PR #95 iter 4 (`eb23d71`), fail en `f2-3/s10-a11y-kbd.spec.ts:103` con `refresh_token_not_found` del tutor, 18 min después del setup del CI. Protocolo: si necesitás hacer logout manual, esperá a que el CI termine; o cerrá la ventana del navegador en vez de usar el botón "Cerrar sesión" (cerrar la ventana no dispara `signOut`, solo pierde el handle local — la sesión server-side y los tokens del CI siguen vivos). Mitigación estructural post-lanzamiento: ítem BACKLOG `SIGNOUT-SCOPE` propone migrar los 3 call sites a `{ scope: 'local' }` + considerar botón "Cerrar sesión en todos los dispositivos" como opción explícita. El fixture del CI tiene un fallback de re-login con password desde sprint estab-e2e-tokens (2026-11-10) — cubre la mayoría de casos pero no todos (si el signOut global ocurre justo entre `signInWithPassword` y el primer uso del cliente, el password login nuevo lo recupera; si hay rate-limit o el signOut manual se dispara repetido, puede fallar en cascada).

**Criterio de cierre de commit — REGLA PERMANENTE (P1)**: `npm run build` local debe salir con **exit 0** antes de cualquier `git commit` que toque `.ts` / `.tsx`. `tsc --noEmit` por sí solo NO alcanza: `next build` corre además ESLint con reglas duras (`react-hooks/rules-of-hooks`, `react/*`) que rompen el build en Vercel pero **no aparecen en `tsc`**. Incidente que originó esta regla: dos sweeps consecutivos (`d218b70`, `275cf2e` — 24-07-26) fallaron el build silente por hooks tras un `if (!isOpen) return null`; los tsc locales dieron verde, las suites e2e también (porque corrían contra el deploy anterior aparentando verde), y staging quedó ~3h atrás del código. `npm run build` local hubiera atrapado el error en el primer commit.

**P1 enmienda — encadenar `npx tsc --noEmit && npm run build` cuando el commit toca archivos fuera del tsconfig de la app (`e2e/**`, `scripts/**`, fixtures, tests unit) — REGLA PERMANENTE (P1.2, 2026-11-18)**: `next build` NO corre `tsc` sobre archivos que están fuera del `include` del `tsconfig.json` de la app — típicamente `e2e/**` (specs y fixtures), `scripts/**` (CLIs utilitarios), tests unit fuera de la raíz Next. El CI de Vercel tampoco: el build de Next solo valida lo que la app importa. **Pero el workflow GitHub Actions `ci.yml` corre `npx tsc --noEmit` como step separado contra el tsconfig completo** — ese step SÍ valida los archivos externos. Consecuencia: un error de tipos en `e2e/specs/*.spec.ts` o `e2e/fixtures/*.ts` **pasa el build local y falla el CI**. Patrón canónico pre-push:

```bash
npx tsc --noEmit > /tmp/tsc.log 2>&1 || { echo "TSC FAILED"; tail -20 /tmp/tsc.log; exit 1; }
npm run build > /tmp/build.log 2>&1 || { echo "BUILD FAILED"; tail -20 /tmp/build.log; exit 1; }
# Solo si ambos pasaron: git commit + push.
```

O más estricto con `&&` + single-line:

```bash
npx tsc --noEmit && npm run build > /tmp/build.log 2>&1 && git commit -m "..." && git push
```

Aplica en TODO commit que toque archivos fuera del `include` del tsconfig de la app, no solo cuando se está "trabajando en specs". Si no estás seguro de qué se toca, el `tsc --noEmit` cuesta ~10-15s — vale el seguro.

Incidente que originó la enmienda (sprint nav-mensajes, PR #118, 2026-11-18): el spec `e2e/specs/nav-mensajes/dropdown.spec.ts` llamaba `getSupabaseAdmin()` sin `await`; el helper devuelve `Promise<SupabaseClient>`, así que el `.from(...)` reventaba por "Property 'from' does not exist on type 'Promise<...>'". `npm run build` local pasó exit 0 porque Next no tsc-checkea `e2e/**`. El CI step `Type check: npx tsc --noEmit` capturó el error en 12 segundos. El fix fue trivial (agregar `await`), pero el PR quedó rojo con la inercia típica del ciclo CI → push → espera → CI → verde. P1 cubre el build; P1.2 cubre el superset tsc-completo que el CI aplica.

**P1 enmienda — verificar que la rama contiene el HEAD actual de `main` antes de cada push a un PR — REGLA PERMANENTE (P1.3, 2026-11-18)**: antes de cualquier `git push` que empuje a un branch con PR abierto (o a punto de abrirse), verificar con `git fetch origin main && git merge-base --is-ancestor origin/main HEAD` que la rama ya contiene el último commit de main. Si el comando retorna != 0 (main avanzó desde que se creó/pushó la rama), **actualizar la rama primero con `git merge origin/main --no-edit`** (preferido sobre rebase, para no forzar push sobre un PR abierto). Solo después tsc + build + push.

Patrón canónico pre-push:

```bash
# 1. Verificar que la rama contiene HEAD de main.
git fetch origin main
if ! git merge-base --is-ancestor origin/main HEAD; then
  echo "[pre-push] main avanzó — mergeando origin/main en la rama"
  git merge origin/main --no-edit || { echo "MERGE CONFLICT — resolver manual"; exit 1; }
fi
# 2. tsc + build (regla P1 + P1.2).
npx tsc --noEmit && npm run build || { echo "BUILD/TSC FAILED"; exit 1; }
# 3. Push.
git push
```

Sin este chequeo, el preview Vercel del PR corre con el contenido de la rama (sin los commits de main posteriores a su creación) → specs/features que dependen de esos commits fallan por "código no existe en el deploy", y la causa real se ve como flake/regresión sobre algo que debería estar funcionando. CLAUDE.md § "Verificación de que un deploy tiene un SHA específico" cubre el principio general (verificar contra efecto visible); P1.3 lo aplica preventivamente antes del push.

Incidente que originó la enmienda (sprint pii-ssr-strip, PR #119, 2026-11-18): la rama `pii-ssr-strip` fue creada desde `main @ 0e4b4e4` (antes del merge #118 nav-mensajes a main). Mientras yo trabajaba en local esperando el GO del merge #118, main avanzó a `52d3e80` con 4 commits nuevos (incluyendo Header con hook `useUnreadMessagesCount` + entrada "Mensajes"). Al pushear `pii-ssr-strip` sin rebase/merge, el preview del PR #119 corrió con el Header **pre-#118** (sin entrada Mensajes) → el spec `e2e/specs/nav-mensajes/dropdown.spec.ts` esperaba `getByTestId('nav-mensajes-entry')` que no existía en ese deploy → 3 tests fallando (T2, T3, T4). El `error-context.md` del fail mostró el dropdown abierto con sesión real pero sin la entrada — causa estructural inequívoca, no flake ni timing. Primera hipótesis del auditor (cold start Vercel) + del PO (revocación de sesión por scope global) ambas erradas; el trace del artifact la descartó en minutos. **Lección de proceso (adicional a P1.3)**: fallos idénticos y repetidos sobre los mismos tests NO se clasifican como flake sin abrir antes el trace del artifact. El reflejo correcto post-fail es: (a) `gh run download` + abrir `error-context.md`, (b) comparar con el estado del preview, (c) solo entonces proponer hipótesis.

**P1 enmienda — output completo del build, no solo exit code, cuando se agrega una biblioteca nueva — REGLA PERMANENTE (P1.1)**: `npm run build` con exit 0 NO alcanza cuando el sprint agrega o modifica la config de una biblioteca externa (SDK, plugin, framework, adapter). El SDK puede emitir warnings críticos en stderr (deprecations, config incompleta, hooks requeridos, permisos faltantes) que NO cambian el exit code pero indican que la feature no funciona en runtime. Regla operativa: (a) capturar el output COMPLETO del build a archivo (`npm run build > /tmp/build.log 2>&1`), no `tail -N`; (b) grep sobre el archivo por `warning|deprecat|action required|instrumentation|missing|required` **más el nombre del SDK/lib que se está tocando** (`@sentry`, `@stripe`, `@openai`, etc.); (c) reportar cada match en el chat como parte del cierre del sprint, junto con la acción tomada (fix aplicado, ignorado con justificación, o deuda anotada). Aplicar en TODO sprint que toque una lib nueva o modifique la config de una existente — no solo al agregar. Incidente que originó la enmienda: R3 SENTRY-1 promovido a prod en 3 iteraciones (`sentry-1-prod-20260811`, `sentry-csp-prod-20260811`, `sentry-flush-prod-20260811`) sin `instrumentation.ts` que Next 15 requiere para inicializar el SDK server. El warning `[@sentry/nextjs] Could not find a Next.js instrumentation file. An instrumentation file is required for the Sentry SDK to be initialized on the server` venía en stderr desde el primer build. Se perdió por leer solo `tail -3` del output. Otro warning del mismo sprint decía literalmente `ACTION REQUIRED` — el build llevaba semanas pidiendo cosas que nadie leía. 3 iteraciones y ~4 horas de debugging fueron el costo del atajo. Con el pass sobre output completo, el bug estructural se hubiera detectado en el primer merge.

**Ejecución de checklists contra prod — REGLA PERMANENTE (P2)**: toda ejecución manual de un checklist (merge a prod, hotfix con migration, rollback) se reporta **por fase**, con los outputs pegados de cada verificación de esa fase. **Nunca como confirmación agregada** ("hice todo, pasó"). Cada fase del checklist tiene su ítem de verificación (SELECT que retorna N, response HTTP, snapshot de policy, output de `git rev-parse origin/main`); ese output es el evidence del cierre de la fase — sin él, la fase no está cerrada. Incidente que originó esta regla: el 24-07-26 se reportó "MERGE F2 COMPLETADO" y al preparar el acta se descubrió con `git ls-remote origin` que `origin/main` seguía en `91d72b4` (pre-F2, 22-07) y ninguna migration se había aplicado en prod — el reporte agregado había ocultado que las Fases 1-3 nunca se ejecutaron contra prod. Detectable en 1 comando (`git ls-remote`); prevenible con reporte por fase (Fase 1.1 → SELECT retorna 1 fila, Fase 2 → `git ls-remote origin main` = <sha>, etc.). Ver `ACTA_CIERRE_F2.md > Incidente #2`.

**Cambios de env vars en Vercel — REGLA OPERATIVA (P4)**: tras editar cualquier env var en Vercel Dashboard → Settings → Environment Variables (rotación, agregado, cambio de scope), verificar:
1. **Timestamp "Updated"** en la fila del env var — debe reflejar la edición reciente. Si dice fecha vieja, el Save no persistió (bug UI de Vercel observado; recargar página y re-guardar).
2. **Redeploy explícito** del último commit del branch afectado. Los env vars nuevos NO se aplican al deploy actual hasta redeploy — el bundle se sirve con el snapshot de env que tenía al momento del build.
3. **Smoke inmediato**: hit al endpoint que consume el env con el valor nuevo. Si sigue fallando auth/config, el fix no aterrizó.

Incidente que originó esta regla: rotación de `CRON_SECRET` (Preview) el 2026-07-28 para el dryRun R3 del tren Recordatorios. La fila mostraba "Updated Jul 9" pese al Save aparente en UI. Post re-guardado con timestamp actualizado + redeploy, ambos endpoints (`invitacion-resenas` viejo + `recordatorio-reserva` nuevo) autenticaron limpio.

**Branch destino en commits con instrucción explícita — REGLA PERMANENTE (P3)**: si la instrucción especifica branch destino (ej. "commit + push a staging", "hotfix directo a main"), verificar `git branch --show-current` **ANTES** del `git commit` y abortar si no coincide. Comando defensivo canónico:
```bash
git branch --show-current | grep -qx <branch-esperada> || (echo "ABORT: no en <branch-esperada>" && exit 1)
```
Incidente que originó esta regla: 28-07-26, commit del acta de cierre F2 pedido "a staging" cayó en `main` porque local había quedado en main desde el merge fast-forward previo. El desliz se detectó en el output del `git push` (`[main 97fd425]` en vez de `[staging ...]`); se corrigió con `git push origin main:staging`. Sin regresión funcional (docs sin runtime impact), pero disparó un deploy prod innecesario. El guard hubiera fallado en 0 segundos y evitado el desvío.

**Evidencia por fase de un checklist en ejecución — REGLA PERMANENTE (P5)**: cuando un checklist de merge está en curso (`MERGE_*_PROD_CHECKLIST.md`), la evidencia de cada fase completada se **commitea al archivo del checklist en el repo** en el momento de completarla — casilla `[x]` marcada + bloque `**Ejecución <fecha>**:` con los outputs esenciales pegados (SHA, wall time, conteos, verificaciones, MCP queries). El acta vive en git como fuente de verdad; el chat es solo coordinación (efímero, se pierde). Sin este anclaje, un reset del contexto o una falla de red puede dejar la ejecución sin trazabilidad reconstruible. Incidente que originó esta regla: durante N7 Fase 2 del tren N15 (2026-07-31), el output de la suite 41/41 contra preview `next15` con whitelist activa fue reportado solo en el chat; el PO tuvo que pedir re-acreditación en el turno siguiente porque no encontraba la evidencia atada al checklist. Aplica a cualquier `MERGE_*_PROD_CHECKLIST.md` en ejecución activa, no solo el tren de turno.

**Al re-crear una función/RPC con DROP+CREATE siempre adjuntar los GRANT EXECUTE al final del bloque — REGLA PERMANENTE (P6.2, 2026-11-19)**: `CREATE OR REPLACE FUNCTION` **con la misma signature** preserva los privilegios; `DROP FUNCTION` seguido de `CREATE FUNCTION` (o cualquier re-creación que PostgreSQL trate como objeto nuevo porque la signature cambió, incluso al agregar una columna a `RETURNS TABLE`) **pierde todos los GRANT previos** y la nueva función queda solo con el `EXECUTE` del owner (`{postgres=X/postgres}`). Resultado observable: `supabase.rpc(...)` desde el cliente devuelve `42501 permission denied for function` para los roles `anon`/`authenticated` que antes podían llamarla; el bundle sigue igual, la tabla sigue igual, pero el flow queda roto sin señal local porque los tests e2e corren con cuentas autenticadas que tienen permisos amplios vía RLS (no RPC). Regla operativa: al final de **TODA** migration que haga `DROP FUNCTION IF EXISTS ... ; CREATE [OR REPLACE] FUNCTION ...;` incluir explícitamente el bloque:

```sql
GRANT EXECUTE ON FUNCTION public.<nombre>(<tipos>) TO anon, authenticated;
```

Con los tipos de parámetros exactos (en orden, coincidiendo con la signature nueva). Verificar con `SELECT proname, proacl::text FROM pg_proc WHERE proname='...' AND pronamespace='public'::regnamespace;` que `proacl` incluya `anon=X/postgres,authenticated=X/postgres` tras aplicar la migration — el método positivo-conocido del corolario P8 10ª (ver abajo) aplicado a privilegios: una fila sola con el owner postgres (`{postgres=X/postgres}`) es **evidencia inequívoca del fail**, no "default razonable".

Incidente que originó la regla (sprint fix-explorar-ux, 2026-11-19): migración `20260731_buscar_servicios_agenda_activa_fix.sql` aplicada a prod la tarde del 2026-11-19 hizo `DROP FUNCTION IF EXISTS public.buscar_servicios(...); CREATE OR REPLACE FUNCTION public.buscar_servicios(...) RETURNS TABLE(... tiene_agenda_activa boolean) ...` — el DROP perdió los GRANTs, el CREATE no los re-puso. Consecuencia en prod: `/explorar?categoria=cuidado` (y toda otra URL de explore sin filtro o con filtro) devolvió "No se pudieron cargar los servicios" para usuarios deslogueados durante ~4 horas, hasta que el PO ejecutó manualmente `GRANT EXECUTE ON FUNCTION public.buscar_servicios(text, text[], text, integer, integer, text, numeric, numeric, text, text, text[], text[]) TO anon, authenticated;` en SQL Editor. Migraciones anteriores como `200_add_texto_to_buscar_servicios.sql` SÍ incluían el GRANT (líneas 118-121), pero el fix de agenda-activa lo omitió. Deuda: revisar migrations/*.sql de los últimos 3 meses para encontrar otros DROP+CREATE sin GRANT que puedan haberse aplicado en silencio — ninguna RPC más está afectada hoy (verificado contra `pg_proc.proacl` las 3 RPCs expuestas al cliente: `registrar_proveedor`, `display_name_sql`, `display_name_text` tienen GRANT a anon), pero la deuda queda listada en BACKLOG.

**Verificación de nombres de columna contra `information_schema` antes de entregar SQL — REGLA PERMANENTE (P6)**: cualquier migration/SQL que referencie columnas de tablas existentes debe validar los nombres contra `information_schema.columns` vía MCP staging (o SQL Editor manual) **ANTES de entregar el archivo para ejecución**. Cero confianza en memoria, en grep de otros archivos, o en asunciones de nomenclatura patrón. Los nombres de columna difieren entre tablas semánticamente relacionadas (`agendamientos.duracion_min` snapshot de reserva vs `servicios_publicados.duracion_slot_min` config del slot); grepear el nombre en un archivo puede llevar a la tabla equivocada. Además, el tipo (nullable/NOT NULL) importa para los semáforos — un `NOT NULL` colado en un `IS NOT NULL` es siempre-true (redundancia lógica que enmascara bugs).

**Extensión a queries de investigación ad-hoc (2026-08-25, 3ª instancia de slip en un día)**: la regla P6 aplica NO solo a migrations que se van a ejecutar contra prod, sino a **cualquier SQL que el auditor entrega al PO para copiar/pegar en Studio, incluyendo queries de investigación read-only**. Cuando el auditor está por escribir SQL para una tabla y "sabe" el nombre de una columna por proximidad semántica (`categoria_slug` cuando existe `categoria_id`, `email` cuando existe `email_publico`, etc.), ejecutar el `SELECT column_name FROM information_schema.columns WHERE table_name='X'` **PRIMERO**, no como fallback tras el fail del PO. Es la misma superficie de error del corolario P8 11ª (atribución sin verificar) aplicada a schema knowledge — el auditor confía en memoria de nombres cuando tiene MCP disponible para verificarlos gratis. Incidentes en un solo día (2026-08-25): (i) query mascotas duplicadas Etología con `categoria_slug` — real es `categoria_id` uuid FK a `categorias_servicio.id`. PO tuvo que escribir la query correcta con el JOIN correcto. Predicho "0 servicios Etología en prod" empíricamente confirmado por el PO — pero el mecanismo de verificación que le entregué al PO falló, otra vez P8 5ª (verificación reventa mientras verificado sí funciona). Regla operativa refinada: **si el auditor escribe SQL con un nombre de columna que NO acaba de leer de `information_schema` en el turno vigente, es hipótesis de nombre, no hecho**. Marcar explícito como "verificar antes de ejecutar" o ejecutar el `information_schema` inline como primer bloque del SQL.

Comando canónico vía MCP:
```sql
SELECT column_name, data_type, is_nullable
  FROM information_schema.columns
 WHERE table_schema='public' AND table_name='<tabla>'
   AND column_name IN ('<col1>', '<col2>', ...);
```

**⚠️ Excepción crítica agregada 2026-08-14** — P6 solo cubre nombres de **columna** vía `information_schema.columns` (que es visible al rol MCP con SELECT). Para verificar **constraints, indexes, triggers, permisos, secuencias**, `information_schema` es UNSAFE con el rol read-only del MCP — filtra por privileges y puede reportar `[]` para objetos que sí existen (ver corolario P8 abajo con incidente 2026-08-14 sprint bug1-fks: reporté "cero FKs" cuando había 41). **Regla ampliada de P6**:
  - Columnas + tipos + nullable: `information_schema.columns` sigue OK (mismo query que P6 declara).
  - Foreign keys / delete rules: `pg_constraint` con `contype='f'` + join `pg_class`/`pg_namespace`/`pg_attribute`.
  - Índices: `pg_index` con join `pg_class`.
  - Triggers: `pg_trigger`.
  - Privileges de rol: `has_table_privilege(rol, tabla, 'REFERENCES')` etc.
  - **Regla operativa nueva**: si la verificación fundamenta una conclusión de severidad alta o va a decidir el alcance de un sprint, contrastar por segunda vía (query paralela desde SQL Editor de Supabase Studio con rol `postgres`, que ve todo) antes de reportar. Toma 10 segundos y descarta el sesgo de privileges del MCP.

Incidente que originó esta regla: PR1 sprint PRODUCTO-1 (2026-07-31). La migration `20260731_buscar_servicios_agenda_activa.sql` referenció `s.duracion_min` en el RPC `buscar_servicios` — nombre inexistente en `servicios_publicados` (real: `duracion_slot_min`). PL/pgSQL NO valida columnas al CREATE — el DROP+CREATE aplicó ok (V1 pasó), pero cualquier ejecución del RPC reventó con `ERROR 42703 column s.duracion_min does not exist`. Explorer de staging/previews caído en su path RPC hasta el fix (`20260731_buscar_servicios_agenda_activa_fix.sql`). Bug secundario detectado en el mismo diagnóstico: `min_noches` es NOT NULL en el schema, así que `IS NOT NULL` era siempre-true — semáforo redundante. Los dos bugs se hubieran evitado con una query de 5 segundos contra `information_schema` antes de escribir el SQL.

**SQL prod requiere escritura real del caso de uso en staging + comparación de esquema contra prod — REGLA PERMANENTE (P6.3, 2026-12-01)**: toda migration prod entregada al PO para apply debe incluir, en el reporte o acta que la acompaña:

1. **Escritura real del caso de uso en staging** — no conteo de columnas/policies/indexes. Un bloque SQL o smoke secuencial que ejerza los paths productivos: INSERT con todos los CHECKs activos sobre el valor nuevo que la migration habilita, SELECT como `anon` (via `SET LOCAL ROLE anon`) y como `authenticated` con `set_config('request.jwt.claims', ...)` para el owner, DELETE cascade cleanup. Capturar resultado (filas retornadas, valores, cleanup OK) en el reporte.

2. **Comparación de esquema contra prod** vía `supabase-prod-ro` — listar al menos: `pg_constraint WHERE contype='c'` (CHECK), `pg_policies` (RLS), `pg_trigger WHERE NOT tgisinternal` (triggers user-defined), `information_schema.role_table_grants` (grants). Diff explícito contra staging. Si hay divergencia → hallazgo separado documentado antes de entregar la migration.

**Rationale**: las verificaciones por conteo (columnas/policies/indexes) solo prueban que el DDL aplicó. Un CHECK constraint, un FK, un trigger, o un RLS policy pueden invalidar el **próximo INSERT** del caso de uso sin que la migration dé error. La única manera de capturar eso ANTES de prod es ejercitar el INSERT real en staging.

**Antídoto operativo pre-entrega**:
- Script SQL de smoke staging que crea data del caso de uso + lee como cliente + borra. Si falla → ajustar bloque + re-smoke.
- Query comparativa `pg_constraint`/`pg_policies`/`pg_trigger`/`role_table_grants` staging vs prod en el reporte.

**Caso canónico que originó la regla**: sprint Tiendas opción A v1 (2026-12-01). La migration incluía un índice parcial `WHERE tipo_entidad='tienda'`, pero `proveedores.tipo_entidad` en prod tiene CHECK `IN ('persona_natural','empresa')`. La migration habría aplicado sin error — pero el primer INSERT real de una tienda habría reventado con `23514 check_violation`. **El bug no se detectó en staging porque la verificación solo contó columnas, no INSERT**. Staging y prod tienen el mismo CHECK → el error era de verificación, no divergencia de esquema. El PO rechazó el SQL + exigió esta regla permanente. Rediseño v2 (`tipo_perfil` separado) entregado tras smoke real: INSERT 3 tiendas (fisica/virtual/ambas) + 6 vínculos categoría + SELECT como anon via `proveedores_publicos` (3 rows) + SELECT como dueño via RLS (1 row del propio) + DELETE cascade (0 restantes). Ver [docs/bitacora/incidentes-20261201.md § Rechazo del SQL Tiendas opción A v1](docs/bitacora/incidentes-20261201.md).

**Sub-regla P6.3b — Reemplazo de views en prod requiere `pg_get_viewdef` prod + preservar opciones con `WITH` explícito (addendum 2026-12-01 PM)**: toda vista que se reemplace en producción con `CREATE OR REPLACE VIEW` debe (a) **copiar la definición desde `pg_get_viewdef(view_regclass, true)` ejecutado en producción** (no staging, no repo — pueden diverger silenciosamente); (b) **inspeccionar reloptions previas** vía `SELECT reloptions FROM pg_class WHERE relname='<view>' AND relnamespace='public'::regnamespace` + **preservar explícitamente** cualquier opción con la cláusula `WITH (option = value)` en el bloque del CREATE OR REPLACE. `CREATE OR REPLACE VIEW ... AS SELECT ...` **sin WITH resetea** las opciones al default — regresión silenciosa que puede cambiar la semántica de la vista (ej. default `security_invoker=true` en PG15+ hace que la vista corra con los privilegios del caller → anon necesitaría GRANT directo sobre la tabla subyacente + pasar RLS → breaking para vistas públicas tipo `proveedores_publicos`).

Comando canónico pre-apply:
```sql
-- 1. Definición EXACTA para copiar en el bloque:
SELECT pg_get_viewdef('public.<view>'::regclass, true);
-- 2. Opciones (preservar en WITH):
SELECT reloptions FROM pg_class
 WHERE relname='<view>' AND relnamespace='public'::regnamespace;
```

Incidente que originó la sub-regla: Tiendas v2 2026-12-01 PM. La vista `proveedores_publicos` en prod tenía `['security_invoker=false']` (confirmado via supabase-prod-ro). Mi primer bloque incluía `CREATE OR REPLACE VIEW ... AS SELECT` sin `WITH` → al aplicar habría reseteado la opción, cambiando la semántica RLS. PO lo detectó en revisión pre-apply y exigió el fix explícito. Aplicado con `CREATE OR REPLACE VIEW public.proveedores_publicos WITH (security_invoker = false) AS SELECT ...`; verificado post-apply prod: `reloptions` preservado.

**Fecha del tag anotado ≠ fecha del commit apuntado — REGLA OPERATIVA (no P-numerada, 2026-08-20)**: para timestamps de deploy en actas y evidencia P5, usar `git for-each-ref --format='%(creatordate:iso)' refs/tags/<tag>` (fecha del objeto tag, la que se registra cuando se ejecuta `git tag -a ...`). **NO usar** `git log --format=%ci -1 <tag>` — devuelve la fecha del **commit** al que apunta el tag, que puede ser días antes si hubo ventana entre el commit final y el merge+push. Instancia P8 de manual sobre gestión de sprints: comando corre, no falla, devuelve un valor plausible que no es lo que se declaró medir. Incidente que originó la regla: acta de badge-f1 (2026-08-20) — con el método incorrecto habría quedado registrando el deploy a prod 2 días antes de que ocurriera (`d0cffb2` commit del 2026-08-18 18:29 vs tag creado 2026-08-20 11:51). Aplicar en toda `ACTA_*.md` con timestamp de deploy y en cualquier auditoría que ordene por fecha de release.

**`SET LOCAL role='service_role'` NO se propaga al schema `auth` — COROLARIO OPERATIVO (adición 2026-08-20)**: la regla del `SET LOCAL role='service_role'` documentada más abajo aplica al schema `public` (bypass de triggers `_guard_fn`), pero es **contraproducente para operaciones sobre `auth.users` u otras tablas del schema `auth`**. El SQL Editor de Supabase Studio corre por default como `postgres` (superuser); ese rol tiene DELETE/UPDATE completos sobre `auth.users`. `service_role` es rol de aplicación que Supabase mantiene con **menos privilegios sobre `auth.*`** para reducir superficie de errores desde código app (los signup/updateUser/deleteUser de la API `admin.*` van por un canal internal que sí puede). Al hacer `SET LOCAL role='service_role'` bajamos de superuser a rol de app y quitamos el permiso. Matriz operativa:

| Objetivo del SQL | Schema | Rol correcto en SQL Editor |
|---|---|---|
| Bypass trigger `proveedores_guard_fn` para UPDATE de `estado`, `roles`, etc. | `public.proveedores` | `SET LOCAL role='service_role'` |
| Bypass triggers `certificaciones_guard_fn`, `evaluaciones_guard_fn`, `servicios_publicados_guard_fn` | `public.<tabla>` | `SET LOCAL role='service_role'` |
| DELETE / UPDATE de `auth.users` (por email, cleanup smoke, etc.) | `auth.users` | Sin `SET LOCAL` — quedarse en `postgres` |
| Consultas SELECT sobre `auth.users` para joins | `auth.users` | Sin `SET LOCAL` (SELECT permitido en ambos) |
| Mixto (UPDATE public + DELETE auth en la misma transacción) | mixto | Dos bloques separados, uno con SET LOCAL, otro sin |

Incidente que originó el corolario: cleanup S4-bis post-smokes F1 (2026-08-20). El DELETE de `auth.users` (email del proveedor smoke) con `SET LOCAL role='service_role'` en el mismo bloque falló con `42501: permission denied for table users`. Aldo lo resolvió sacando el SET LOCAL — cero cambio a la operación, solo restaurar `postgres` como rol activo. Cascade posterior verificada, cero filas huérfanas en `proveedores`, `certificaciones`, `contactos`, `evaluaciones`, etc.

**UPDATE manual desde SQL Editor sobre columnas protegidas por triggers `_guard_fn` — REGLA OPERATIVA (no P-numerada, 2026-08-18)**: cuatro tablas del schema tienen triggers user-defined que rechazan mutaciones a columnas sensibles desde roles no privilegiados: `proveedores.proveedores_guard_fn`, `certificaciones.certificaciones_guard_fn`, `evaluaciones.evaluaciones_guard_fn`, `servicios_publicados.servicios_publicados_guard_fn`. En `proveedores` (el más relevante), las columnas bloqueadas son `estado`, `roles`, `rut_verificado`, `aprobado_at`, `aprobado_por`, `motivo_rechazo`, `codigo_referido`, `auth_user_id`, `id`, `created_at`. `verificacion_estado` tiene guardia parcial: owner puede transicionar solo entre `sin_enviar` ↔ `pendiente`; `aprobado`/`rechazado` es admin-only. Cualquier `UPDATE` desde el SQL Editor de Supabase Studio (que corre por default como `authenticated`) falla loud con `ERROR 42501: proveedores.<col> can only be changed by admin or service role`. Todos los triggers hacen bypass explícito para `service_role` y admin (via `is_admin() = TRUE`).

**Fix operativo**: envolver el bloque con `SET LOCAL role = 'service_role';` dentro de la transacción. Ejemplo canónico:

```sql
BEGIN;
SET LOCAL role = 'service_role';
UPDATE public.proveedores
   SET estado = 'aprobado', aprobado_at = NOW(), aprobado_por = NULL
 WHERE estado = 'pendiente'
   AND (es_ejemplo IS DISTINCT FROM true)
RETURNING nombre, apellido_p, estado;
COMMIT;
```

`SET LOCAL` es scoped a la transacción — al `COMMIT`/`ROLLBACK` el rol vuelve al default automáticamente. **NO usar** `SET SESSION role` (deja rol elevado hasta cerrar sesión). Incidente que originó la regla: migration `20260818_auto_aprobar_7_pendientes.sql` del sprint badge-f1 (2026-08-18). El bloque original no contemplaba el trigger; Aldo lo resolvió agregando `SET LOCAL role = 'service_role';` durante la corrida — 7 proveedores aprobados correctamente. **Verificación previa obligatoria antes de cualquier migration futura que toque columnas sensibles**: `SELECT pg_get_functiondef('public.<tabla>_guard_fn'::regproc);` para el listado actualizado (el schema del trigger puede cambiar). Aplica también a F1b (RUT-gate) — el endpoint server-side ya usa service_role vía `SUPABASE_SERVICE_ROLE_KEY`, entonces cero problema, pero cualquier prueba manual en SQL Editor requiere el SET LOCAL.

**Rerun autónomo acotado a infra inequívoca — ENMIENDA A P11 (2026-09-11)**: para PRs que **NO tocan código productivo relacionado** con el fail, y cuya evidencia del fail es **inequívocamente de infraestructura de terceros** (Cloudflare 5xx, SSL handshake failure, runner caído, DNS_PROBE_FINISHED_NXDOMAIN, Supabase 525/502/504 wall-to-wall), el auditor puede **relanzar UNA vez** (`gh run rerun --failed`) sin pedir GO explícito, siempre que reporte la evidencia + el `run_id` en el turno. Si vuelve a fallar con el mismo patrón, **escala al PO** y no relanza más — puede ser problema estructural (staging saturado, ventana de incident del proveedor) que amerita fix del ambiente, no polling. Si el PR **sí toca código productivo** relacionado con lo que falla, la regla P11 completa vuelve a aplicar: cero rerun sin GO. Incidente que originó la enmienda: PR #18 (L1 wrap-up, 2026-09-11) — docs-only + 2 SQL files no aplicados por CI. Playwright fail 5m58s con `supabase.co | 525: SSL handshake failed` wall-to-wall en el log. Cero código productivo → GO explícito del PO relajó P11 para este subset de fails. Regla anterior queda intacta como default para casos ambiguos o PRs con código.

**Refinamiento operativo — ENMIENDA P11 ampliada (adición 2026-11-10 sprint home-verdad-1-3)**: la enmienda anterior se aplica solo para **infraestructura inequívoca** (ECONNRESET, timeouts de red, 5xx de Vercel o Supabase, SSL handshake failure, DNS fallido). **Todo lo demás — fallas de assertion, visuales, auth, lógica de negocio — sigue siendo diagnóstico + aviso al PO, sin rerun autónomo.** Límite operativo: **máximo un rerun autónomo por PR** (la enmienda no habilita múltiples reruns; el segundo fail del mismo patrón infra escala al PO siempre, sin excepción). Cada rerun autónomo activado se anota en el acta del sprint (o en el body del PR si no hay acta dedicada) con: (a) run_id del fail original, (b) mecanismo exacto citado del log (una línea), (c) verificación cross-run de que el spec pasó en runs recientes del mismo workflow, (d) resultado del rerun (verde → merge, rojo → escalada al PO). Incidente que originó el refinamiento: PR #96 (del-cuenta-decis docs-only, 2026-11-10) — Playwright suite F2 fail en `f2-recordatorios-cron/all.spec.ts:112` con `apiRequestContext.get: read ECONNRESET` 30s timeout. PR cero código productivo, 4 runs verdes previos del mismo spec en las 5h anteriores. PO autorizó rerun único (GO explícito al principio por conservadurismo tras diagnóstico), luego ajustó la regla para re-habilitar el rerun autónomo del subset infra, con los límites de este refinamiento. Rerun pasó verde a los 4m8s. Merge aterrizado `1d66ab1`.

**Fallo en spec pre-existente que el PR no toca — AMPLIACIÓN P11 (2026-09-11)**: cuando el CI del PR devuelve rojo con **un solo test fallando** y ese test pertenece a un spec **pre-existente que el PR no toca**, la enmienda de rerun autónomo NO habilita rerun ni merge automático. En su lugar habilita un **diagnóstico de 10 minutos con artifacts**: descargar `test-results/*/error-context.md` + `test-failed-*.png` + `trace.zip`, verificar (a) BD del recurso que el spec necesita para descartar fixture silent-fail, (b) hipótesis específica del PO si dio una (ej. reloj/timezone/borde de ventana), (c) posibles regresiones del propio PR sobre el flow del spec fallado. **Si el diagnóstico muestra flake de fixture (setup no dejó BD/state esperado)**, se corrige el fixture en el mismo PR. **Si muestra bug productivo latente que el PR no toca**, se anota como deuda separada + escala al PO para decisión (rerun manual, merge con override P11 documentado, o pausa para investigación aparte). **Si en 10 minutos no se logra determinar**, se escala al PO con la evidencia recopilada — cero rerun autónomo, cero merge con rojo sin GO. Incidente que originó la ampliación: PR #20 (pan-1-def3 hotfix, 2026-09-11) — post fix def3 con 3 tests propios verdes, 1 fail restante en `e2e/specs/f2-3/s7-cancelacion-fuera-ventana.spec.ts` (spec pre-existente, PR no toca cancelación F2). Diagnóstico via artifacts + BD confirmó fixture OK (reserva insertada con estado=confirmada) y descartó hipótesis reloj/borde; el fail fue `card not visible` con panel /mis-reservas en "Cargando tus reservas..." indefinido — stall del fetch cliente, no determinable en 10 min sin dedicarle sprint aparte. Escalado al PO para decisión.

**Fixmes uno por uno con diagnóstico propio en el acta — ENMIENDA P11 (adición 2026-09-24)**: cuando un run del CI devuelve **múltiples fails** (>1 test) y varios son pre-existentes que el PR no toca, la ampliación P11 anterior aplica **a cada test individualmente**, nunca en lote. Reglas operativas:
- **Fixme es uno por uno, con diagnóstico propio en el acta**. Cada `test.fixme` con etiqueta `[b3-discovered-<YYYY-MM-DD>]` viene con su comentario multi-línea (hipótesis + link a artifact + estado del intento) + su fila propia en la tabla `docs/sprints/bloque-j-4.md > B3 discovered fixmes`. Cero fila colapsada "los siguientes 4 tests…".
- **Nunca en lote por "el PR no toca eso"**. Que un PR no toque la superficie no es evidencia de que el fail sea flake — puede ser regresión indirecta (env var nueva, migration lateral, fixture cross-file). Cada test necesita su propia justificación causal antes del fixme.
- **Antes de cualquier fixme, verificar si el spec pasa en los últimos runs verdes** (`gh run list --workflow <name> --status success --limit 5 --json databaseId,headBranch,headSha,createdAt`). Si el test **pasaba** en runs verdes recientes de PRs no relacionados → **no es deuda histórica: es regresión o ambiente, y el diagnóstico individual decide cuál**. La distinción importa porque cambia la acción: regresión del PR actual (o de un merge lateral) requiere fix del código productivo o del test, no fixme; ambiente (concurrencia cross-PR, saturación Supabase, race timing) sí es candidato a evidencia en `bloque-j-4.md > CI-CONCURRENCY` y decisión de tolerar/aplicar concurrency estructural. La evidencia va al acta como run_ids concretos + branches donde pasó. Si el test **también falla** en algún run verde reciente (por definición no fue "verde" — hay que revisar `--status failure`), la hipótesis de flake se debilita → escalar diagnóstico más profundo antes del fixme.
- **Si tras la verificación los N tests pasan en runs verdes recientes**: NO se aplica fixme en lote — se anota el episodio en el acta `bloque-j-4.md > CI-CONCURRENCY` con los run_ids como evidencia de flakiness cross-PR, se escala al PO con la lista + evidencia, y se espera la decisión sobre si aplicar CI-CONCURRENCY estructural antes de merge o si tolerar el flake con override P11 explícito (justificado en el PR).

Incidente que originó la enmienda: PR #90 (chat-open-error, 2026-09-24) — run `36040364041` con 8 fails, 1 propio + 7 pre-existentes (4× `pan-1/def3-bell-user-context`, 1× `launch-l1/toast-dup-regresion`, 2× `tipo-b/lote-4-admin-notificaciones`). Verificación cross-run: los 7 pasaron en los 5 runs verdes previos del workflow (`sentry-boundary @ a99fe8c/bc367ad/d41ce1a`, `cue-1-fix @ a469b5a`, `button-unif-doc @ 7d39d4a`). El auditor había propuesto fixme en lote con "el PR no toca esas superficies" como justificación — el PO rechazó: cada test necesita diagnóstico propio o evidencia empírica de flake cross-run antes del fixme.

**Nunca `| tee` sin `set -o pipefail`, y bumps de dependencia que cambien requisitos de runtime se verifican contra el Node de Vercel antes de mergear — REGLA PERMANENTE (P12, 2026-09-17)**: dos disciplinas ligadas por el incidente que las originó.

Primero: **cero `| tee` (o cualquier pipe) en un step de GitHub Actions sin `set -o pipefail` al inicio del `run:`**. Sin `pipefail`, el exit code del pipe es el del último comando (habitualmente `tee`, siempre 0), y un test que falla queda enmascarado — el step aparece verde aunque la suite tenga rojos. Regla P11 no puede enforcer con este workflow. Canónico:

```yaml
run: |
  set -o pipefail
  npx playwright test ... 2>&1 | tee /tmp/salida.log
```

Excepción única: pipes donde `|| true` es intencional (ej. `--update-snapshots` que debe generar baselines aunque los tests fallen la primera vez). Ahí el `|| true` documenta la intención en el propio `run:` — no es el mismo caso.

Segundo: **cualquier bump de dependencia que cambie requisitos de runtime (versión de Node, versión mínima de navegador, WebSocket nativo, extensiones binarias) se verifica contra la versión efectiva del runtime en producción antes de mergear**. "Vercel usa el default" no basta — cada bump obliga a confirmar (a) la versión de Node del proyecto en Vercel Dashboard → Settings → Node.js Version, (b) grep del changelog del paquete por "requires Node X" o "requires WebSocket". Cuando la app no declara `engines` en `package.json` ni tiene `.nvmrc`, Vercel usa el default vigente al momento del deploy — que cambia sin aviso.

Incidente que originó la regla (2026-09-17 sprint bloque-h H-1 + vistas-doble): el H-1 lock regen llevó `@supabase/supabase-js` de 2.84.x → 2.109.0 dentro del rango `^2.84.0` del `package.json`. En 2.109 el `realtime-js` exige WebSocket nativo, que Node 20 no tiene. Consecuencia: `Error: Node.js 20 detected without native WebSocket support` en `fixtures/supabase.ts:79` → **19 tests F2 fallaron + 22 skipped en el PR #60**, pero el `tee` del step enmascaró el exit code → step "success" con conclusion=success → merge autónomo con CI verde falso. **Producción NO afectada** (Vercel default es Node 22, con WebSocket nativo — endpoint probe empírico `/api/servicios/{uuid}/slots` respondió HTTP 404 semántico tras `createClient` + query real). Solo CI (Node 20 pin) rompió, y el PO tuvo que pedir el probe explícito para descartar afectación prod.

Fix inmediato aplicado: (a) `set -o pipefail` en los 2 steps `| tee` del `e2e-error-audit.yml`, (b) pin `@supabase/supabase-js@~2.84.0` (patch-only, evita re-bump automático), (c) audit de PRs mergeados con F2 rota en silencio (ventana 2026-09-17: 4 PRs, solo 1 con código productivo — vistas-doble #60). Subir a Node 22 en CI queda como sprint separado (también cambia runtime de prod si eventualmente Vercel actualiza su default — se hace con calma). Regla escrita en el mismo commit del hotfix para que la próxima persona que agregue un `| tee` a un workflow lo vea antes de mergear.

**Specs `estado-actual` por grep sobre el código fuente afirman comportamiento, no comentarios — REGLA OPERATIVA (no P-numerada, 2026-09-17)**: los tests structural que graban un fix sobre el source con `readFile` + `expect(source).toMatch(pattern)` deben (a) excluir comentarios del match — un `pattern` que matchea un literal dentro de un JSDoc explicativo, un `//` inline, o el propio bloque de contexto que el sprint dejó como registro histórico, se rompe sin señal si alguien reformatea el comentario mañana; (b) preferir afirmar sobre el comportamiento observable (call site del helper que existe, prop pasada, componente renderizado) cuando sea posible, y solo caer al grep de literal cuando el ambiente structural no permite un smoke runtime real. Un test que se rompe por un JSDoc no protege nada — solo agrega ruido y presiona a que "el próximo refactor" borre el comentario para no romper el test, invirtiendo el flujo (el test dicta el comentario, no al revés).

Antídoto operativo al escribir un spec `estado-actual`: (1) si podés grep del call site real (`useX(...)`, `<Componente prop=`, `emit('evento')`, `fetch('/api/...')`), preferilo — es lo que un usuario del código consume; (2) si necesitás grep de literal, aplicalo sobre el source con comentarios stripped (`source.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^[ \t]*\/\/[^\n]*$/gm, '')`) antes del `.toMatch(pattern)`; (3) si el `pattern` es un identificador de sprint (`Sprint xxxxx-yyyy (2026-XX-XX)`) o un tag de fix (`// FIX-BUG-N`), tenés un test que auto-borra su propia utilidad al primer refactor de comentarios — reemplazalo por assertion sobre el efecto que ese sprint aterrizó.

Incidente que originó la regla (sprint tests-desactual PR #62, 2026-09-17): 8 tests structural del bloque C-D-E marcados `test.fixme` porque el pattern buscaba un literal que solo existía en un JSDoc o comentario `//` explicativo del sprint donde el fix aterrizó — el fix productivo YA estaba en prod, pero el comentario que citaba el literal fue reformateado en un refactor posterior y rompió el test. El fix del PR fue "strip comments before matching" — solución sintomática. La regla acá evita la reincidencia: no escribir specs que dependan del texto de un comentario para pasar.

**Nunca mergear con un check rojo — REGLA PERMANENTE (P11)**: incluso cuando el fallo parece ambiental (flake CI, timeout Supabase, cold preview, saturación cross-PR), **primero se arregla el ambiente, después se mergea**. Los flakes que se ignoran hoy son los que mañana esconden una regresión real — un check en rojo mergeado con "es flake" pierde la señal para siempre; el próximo rojo idéntico se lee igual y nadie mira si esta vez sí era bug. El costo operativo de "arreglar el ambiente" es una décima del costo de una regresión que entró silenciosa. Regla mecánica: **cero merge autónomo con un solo check no verde**; el auditor propone el fix del ambiente (concurrency, timeout justificado con incidente, retry policy, etc.) y espera GO del PO antes de aplicar. Incidente que originó la regla: PR #15 (L1-1 · sprint launch-l1, 2026-09-09), Playwright fail persistente en 4 reruns por `beforeAll` timeout en `f2-3/*` — causa: contención cross-PR sobre Supabase staging (múltiples PRs corrían en paralelo con concurrency por-ref). El auditor propuso 3 opciones (aumentar timeout / mergear con 3 verdes + 1 flake / workers=1) — el PO rechazó las 3 y aterrizó Opción D: `concurrency: { group: 'e2e-staging', cancel-in-progress: false }` a nivel workflow → serializa runs cross-PR contra staging → problema estructural resuelto en un commit + regla escrita para futuros sprints.

**Verificar fecha contra evidencia antes de gatillar ventanas temporales — REGLA PERMANENTE (P7)**: cuando una decisión depende de que una ventana temporal se haya cumplido (monitor 48h, deadline programado, "esperar N horas desde X"), verificar la fecha REAL contra evidencia CONCRETA antes de declarar la ventana cumplida — no inferir del contexto operativo ni asumir el día de la semana. Evidencia válida: (a) día explícito confirmado por el PO en el turno vigente, (b) timestamps de git (`git log --format=%ci -1 <sha>`), (c) captura de dashboard con timeline visible, (d) el `system-reminder` de fecha del entorno si está presente. Cuando la fecha del sistema da solo `YYYY-MM-DD` (sin día de la semana), **calcular explícitamente** con un comando en vez de asumir. Incidentes que originaron esta regla: (i) 2026-07-25 tren F2, reporté "ventana 24h cumplida" un turno antes del cierre real; (ii) 2026-08-04 monitor N15 Fase 8, reporté "hoy jueves 6-ago" cuando era martes 4-ago noche — la ventana 48h estaba a ~44h de cerrar. Ambas prevenibles con un `date` command o consulta explícita al PO antes de gatillar el flujo dependiente. Costo del error: falso arranque de flow crítico que exige rollback mental del PO.

**Ante un resultado negativo, verificar primero que el método detecta un positivo conocido — COROLARIO P8 (adición 2026-08-18, 10ª instancia del meta-patrón)**: los resultados negativos ("cero matches", "cero filas", "dashboard vacío", "sin issues", "sin logs", "sin errores") son **estructuralmente ambiguos** — pueden significar (a) ausencia del problema o (b) ausencia de medición. El default cognitivo es leer (a), pero solo (a) es evidencia; (b) es fallo silente del método. Un resultado positivo se autovalida (algo apareció, alguien lo generó); un resultado negativo no prueba nada por sí solo. **Regla operativa**: antes de aceptar un resultado negativo como conclusión, probar el método con un caso positivo conocido — si el grep no encuentra X, verificar que sí encuentra algo que existe; si la query no retorna filas, verificar que retorna algo con un filter más laxo; si el dashboard está en 0, generar 1 evento controlado y ver que aparece. Es el mismo antídoto (d) del corolario P8 5ª instancia (assertion PL/pgSQL — probar el bloque con un caso donde SÍ deba fallar) **generalizado a todo tipo de verificación**. Incidentes que originaron el corolario acumulando 10 instancias en 3 días: migration `IF NOT EXISTS` retornando "sin cambios" leído como "ya estaba en el estado deseado" (P8 3ª — realidad: matcheó por nombre, semántica divergente); MCP `information_schema.table_constraints` retornando `[]` leído como "cero FKs" (P8 4ª — realidad: rol sin REFERENCES privilege); Upstash dashboard "Total Commands: 0" leído como "Redis no ejecutó" (P8 8ª — realidad: latency de reporte free tier + TTL 60s); Sentry dashboard "cero issues rate-limit" leído como "no hay fallos" (P8 7ª — realidad: gate a production silencia preview); `grep AlertCircle` retornando 0 matches leído como "fix aterrizó en prod" (P8 10ª — realidad: patrón escapado con espacio de más que no matcheaba el HTML formatted, detectado por auto-aplicación en el mismo turno de merge Ola 2 B3 2026-08-18). **Ancla cognitiva**: la primera línea del smoke que reporta "cero X" debe estar precedida por una línea que reporte ">0 Y_conocido" con el mismo método — si Y_conocido también da 0, el método está roto, no el sistema. Ese par de líneas hace que un smoke sea auditable: sin él, un resultado negativo es acto de fe.

**No construir lógica de sesión sobre eventos del SDK cuya semántica no esté garantizada por contrato — REGLA OPERATIVA (no P-numerada, 2026-08-25)**: cuando la corrección funcional depende de "el SDK dispara evento X solo cuando pasa Y", si la relación X↔Y **no está garantizada por documentación oficial contract-level**, no la uses como pilar de lógica productiva. Los events de los SDK de terceros (`onAuthStateChange`, `onSnapshot`, `onmessage`, etc) suelen tener semántica más amplia que el nombre sugiere, y el proveedor puede cambiar comportamiento entre versiones minor sin ruido (patrón que llamamos anteriormente "assumption drift" del SDK). Si necesitás la correlación X↔Y para un feature, generá tu propia señal desde una acción **explícita e intencional del usuario** (submit de un form, click en un botón específico, POST exitoso a un endpoint) y expone un helper que se llama desde esos puntos. Cero dependencia del comportamiento del SDK que puede cambiar mañana sin aviso.

Antídoto operativo antes de escribir código que subscribe a un event del SDK:
1. Buscar la definición oficial del event en la docs del proveedor (no en un ejemplo de blog).
2. Enumerar TODOS los momentos donde el SDK puede disparar ese event (no solo los que "esperás").
3. Si algún momento no matchea la lógica que querés implementar, el event NO es la señal correcta — buscar una señal propia disparada por acción del user.

Incidente que originó la regla (sprint email-landing session-timeout fix, 2026-08-25):
`components/SessionTimeout.tsx` agregó subscribe `onAuthStateChange` para resetear el marker de inactividad en `SIGNED_IN`. Hipótesis: "solo login genuino dispara SIGNED_IN, re-hidratación es INITIAL_SESSION". La docs de Supabase v2.84 lista `INITIAL_SESSION` como event separado, entonces el filtro `event === 'SIGNED_IN'` parecía correcto. **Pero Supabase JS también dispara `SIGNED_IN` en cada F5 con sesión activa** (refresh silente al mount, comportamiento no documentado en superficie). Consecuencia: cada carga de página reseteaba el marker → **timeout de inactividad desactivado en toda la app** (silent kill de una capacidad de seguridad). Detectado por PO con smoke específico "positivo conocido" (marker viejo + F5 debe expulsar). Sin ese smoke habríamos aterrizado en prod con sesiones eternas.

**Fix estructural**: eliminar el subscribe, reemplazar por helper `resetInactivityTimer()` (en `lib/sessionTimeout.ts`) llamado desde 4 sitios de intención inequívoca del usuario:
- `pages/login.tsx` post-`signInWithPassword` success.
- `pages/register.tsx` post-signup wizard success.
- `pages/email-confirmado.tsx` cuando `user` cambia de null a poblado **Y** ` freshAuthTokenSeen === true` (doble-guard para no disparar por re-hidratación de sesión sin token en URL).
- `pages/completar-registro.tsx` post-POST success.

Cero dependencia de events del SDK, semántica honesta ("el user acaba de autenticarse activamente"), y la próxima versión del SDK puede cambiar sin afectar el guard.

**Meta-lección del sprint**: dos fixes consecutivos del mismo sprint cayeron en el mismo antipatrón — el original `sessionReady` que dependía del `SIGNED_IN` listener local (loader pegado), y el `fix 2` que dependía del `SIGNED_IN` como marker de intención (timeout desactivado). Ambos asumían semántica no verificada del mismo event. La regla queda como red para futuros sprints — cualquier PR que introduzca `onAuthStateChange` subscribe con lógica condicional por event debe justificar por qué esa condición es semánticamente estable, o cambiar a señal propia.

**Una pantalla de estado no debe afirmar una causa que no verificó — REGLA OPERATIVA (no P-numerada, 2026-08-25, patrón del día con 3 instancias)**: los mensajes de error/tránsito en la UI deben **describir el efecto observable** ("Este enlace ya no sirve", "Cerramos tu sesión") **no la causa inferida** ("expiró", "por inactividad") — a menos que la causa esté empíricamente confirmada en el path exacto que llevó a la pantalla. Cuando un mismo destino cubre múltiples causas (destino compartido entre `path_A_verified_cause` + `catch fallback with unknown cause`), el copy debe ser causa-neutral. Afirmar una causa específica que no aplica al 100% de los caminos que aterrizan ahí es misinformación al usuario en el momento exacto donde necesita orientación clara — mismo antipatrón que la sala de espera post-F1 que decía "tu solicitud está en revisión" cuando nadie estaba revisando.

Es el corolario P8 11ª aplicado al copy de UI: no afirmar sin verificar. Cuando el auditor está por escribir una frase del tipo "por X razón hicimos Y", contrastar la razón contra los paths reales que aterrizan en esa pantalla. Si algún path aterriza ahí por otra razón, el copy es misinformación en ese subset — reescribir causa-neutral o separar pantallas.

Antídoto operativo antes de escribir copy de error/tránsito: (a) mapear todos los paths que aterrizan en la pantalla (grep `router.push('/path')` + `router.replace('/path')` + `window.location.href = "/path"` en el codebase); (b) para cada path, escribir la causa real que dispara; (c) si hay > 1 causa distinta, escribir el copy sobre el EFECTO observable común, no sobre las causas específicas; (d) si querés preservar una causa específica en algún path, separar el destino en 2 pantallas distintas o pasar un query param que discrimine.

**3 instancias del sprint email-landing 2026-08-25** (mismo día, mismo antipatrón aplicado a 3 pantallas distintas):

- **"El enlace expiró"** cuando el link estaba consumido (no vencido). Supabase Auth devuelve `error_code=otp_expired` para AMBOS casos — misinformación afirmaba "duran un tiempo limitado, regístrate de nuevo" a users que solo debían hacer login. Fix: colapsar a "Este enlace ya no sirve" + copy causa-neutral que menciona ambas posibilidades sin afirmar cuál pasó (commit 0fa0ead).
- **"Procesando token..."** cuando el token ya estaba procesado hacía segundos. Loader pegado indefinido porque `sessionReady` state esperaba un event que se perdió en race. UI comunicaba "trabajando" cuando el sistema ya había terminado. Fix: eliminar `sessionReady`, derivar de `user` del UserContext, kill-switch defensivo 4s con copy que AFIRMA lo que el sistema garantiza (email_confirmed_at server-side pre-render) (commit c8296a1).
- **"Periodo de inactividad"** cuando pasaron 29 segundos post-signup. Guard `SessionTimeout` catch incondicional redirigía a `/security-logout` ante cualquier throw de `getSession()` con copy que afirmaba inactividad — cero verificación de la causa real. Fix: catch no-expulsivo (log Sentry + return silente), exclusión de rutas de auth transit, subscribe SIGNED_IN para resetear marker, + copy `/security-logout` reescrito causa-neutral "Cerramos tu sesión / Por seguridad cerramos tu sesión. Vuelve a entrar para continuar." (commit del sprint session-timeout fix).

En los 3 casos: el sistema funcionó correcto por dentro, la pantalla mintió sobre lo que pasó, el user tomó decisiones sobre información errónea. El patrón cuesta abandono real de usuarios (7 legacy en pantalla "sala de espera"; 15 huérfanos "nunca confirmaron" que quizás recibieron loader pegado o error engañoso). Regla aterrizada aquí como caso canónico para evitar la 4ª instancia.

**Pantallas de tránsito async llevan kill-switch temporal con CTA manual — REGLA OPERATIVA (no P-numerada, 2026-08-25)**: cualquier pantalla que depende de un evento asíncrono externo (SIGNED_IN de Supabase Auth, respuesta de un endpoint, hidratación de un context, notificación de un servicio de terceros) para transicionar a su estado siguiente debe tener **red de seguridad temporal** — un `setTimeout` (~4-5s) que fuerza un estado terminal alternativo con acción manual si el evento no llega. Sin kill-switch, cualquier fallo del evento (race donde se disparó antes del suscribe, listener perdido por remount, SDK que consume silente sin señal) deja al usuario en un limbo indefinido — el patrón "producto funcionando por dentro, comunicando lo contrario". El fix de la causa raíz elimina el race conocido; el kill-switch garantiza que el próximo race desconocido no vuelva a colgar la UI. Es defensa en profundidad, no reemplazo del fix.

**Diseño canónico**:

```tsx
const [timedOut, setTimedOut] = useState(false);
useEffect(() => {
    const t = setTimeout(() => setTimedOut(true), 4000);
    return () => clearTimeout(t);
}, []);

// Render:
// isWaitingForEvent && timedOut → <FallbackScreen>  (heading que AFIRMA
//   el efecto que ya sucedió server-side + CTA manual "Ir a login" o
//   equivalente. NO usar "debería" ni "puede que" — afirmar con datos
//   verificados server-side, no con hipótesis sobre el estado UI).
// isWaitingForEvent → <LoadingScreen>
```

**Regla de copy del fallback**: el mensaje del fallback debe **afirmar** el efecto que ya sucedió, no dudar. Si Supabase Auth valida el token server-side antes de redirigir a la landing (email_confirmed_at poblado), el copy dice "Tu cuenta ya está activa", no "Tu cuenta debería estar confirmada". El "debería" transmite duda al usuario justo cuando necesita certeza — y el estado real es el de éxito, no de incertidumbre. Verificar contra la BD si tenés dudas de qué está garantizado por el sistema antes de decidir el copy — no escribir hipótesis defensivas cuando hay dato empírico disponible.

**Regla de verificación del kill-switch**: nunca dejar un `setTimeout` en producción sin **probar empíricamente** que dispara — el patrón P8 aplicado a UI. Método canónico para bloquear la señal esperada y forzar el timeout: Chrome DevTools → Network → `Request blocking` con pattern del host que provee la señal (ej. `*.supabase.co/*` para bloquear Auth REST). Signup fresco, click al link, contar los 4s exactos, verificar que aparece el fallback. Sin ese smoke inducido, el kill-switch es acto de fe — puede reportar OK sin funcionar y nadie se entera hasta que la causa raíz vuelva.

Incidente que originó la regla: sprint email-landing loader fix (2026-08-25). `pages/email-confirmado.tsx` tenía `useState sessionReady` que dependía de un `SIGNED_IN` event capturado por listener local — el SDK global de Supabase disparaba el evento ANTES del mount del componente + suscribe del listener. Race perdido → `sessionReady` quedaba en `false` indefinido → loader pegado 60+ segundos hasta hard refresh. El fix causa raíz eliminó `sessionReady` completo (usar `user` del UserContext como señal), pero el kill-switch defensivo (4s → fallback "Tu cuenta ya está activa") aterrizó en el mismo commit para cubrir cualquier otro race que emerja a futuro (SDK version bump, nueva ruta OAuth, cache stale de service worker). Copy verificado: `SELECT email_confirmed_at FROM auth.users WHERE email='<smoke>'` — poblado siempre pre-render, entonces afirmar es correcto empírico, no hipótesis.

**Refactor de union type que renombra literales → grep exhaustivo del literal viejo obligatorio antes del commit — REGLA OPERATIVA (no P-numerada, 2026-08-25)**: cuando un refactor cambia los valores literales de un union type TypeScript (ej. `'expired' | 'invalid' | 'unknown'` → `'used_or_expired' | 'unknown'`), el `Edit` tool con `replace_all: true` **NO garantiza cobertura de todas las ocurrencias del literal viejo**: replazca cada match exacto del `old_string`, pero si el literal aparece en contextos con espaciado/comentarios/casos ligeramente distintos (ej. dentro de una regex, en una string interpolada, en otro `failWith(..., 'invalid')` con distinta indentación), quedan intocados y el output "All occurrences replaced" es engañoso — solo cambió las N que matcheaban el patrón exacto, no todas las N reales. Obligatorio post-refactor: `grep -nE "'literal-viejo-1'|'literal-viejo-2'" <archivo>` **antes** del build. Si el grep devuelve match, hay residuos que TypeScript va a rechazar. **Combinar con la regla P1.1 abajo** (build + grep encadenados con `&&` antes del commit).

Incidente que originó la regla: sprint email-landing hotfix (2026-08-25) colapsó `errorKind: 'expired' | 'invalid' | 'unknown'` → `'used_or_expired' | 'unknown'` en `pages/email-confirmado.tsx`. 3 commits necesarios para completar el hotfix por residuos incompletos: (1) `1c9666d` dejó una ocurrencia sin tocar → TS error L164; (2) `b7c1691` arregló L164 pero dejó L181 sin tocar → TS error L181; (3) `0fa0ead` cerró tras grep exhaustivo. Los 2 primeros commits pushearon con `npm run build` exit 1 porque el `git commit` no estaba encadenado (ver regla siguiente). Costo: 3 pushes, 2 builds rojos en preview, ~15 min extra.

**Encadenar `npm run build && git commit` cuando build es prerequisito de correctitud — REGLA OPERATIVA (no P-numerada, 2026-08-25)**: cuando el build es parte del criterio de correctitud del commit (regla P1.1 del proyecto: `npm run build` exit 0 antes de cualquier `git commit` que toque `.ts`/`.tsx`), la ejecución bash **debe encadenarse con `&&`** — no dejarlos como comandos separados. Bash sin `&&` respeta el exit del comando anterior solo si el shell falla; con exit code non-zero pero sin trap, el siguiente comando corre igual. Un `npm run build > /tmp/log 2>&1` seguido de `git add ... && git commit ...` en el mismo one-liner ejecuta el commit **incluso si el build falló** — se pushea código roto.

Patrón canónico correcto:

```bash
npm run build > /tmp/build.log 2>&1 && { grep -iE "warning|deprecat" /tmp/build.log | ...; git add ...; git commit -m "..."; } || { echo "BUILD FAILED — abort commit"; tail -20 /tmp/build.log; exit 1; }
```

O más simple y robusto:

```bash
npm run build > /tmp/build.log 2>&1 || { echo "BUILD FAILED"; tail -20 /tmp/build.log; exit 1; }
# ... solo si llegamos acá, build pasó — continuar con grep + commit
git add ... && git commit -m "..."
```

Incidente que originó la regla: mismos 3 commits del sprint email-landing hotfix (2026-08-25). Los primeros 2 pushearon con exit 1 del build. Aplicar en toda operación con `git commit` post-build. **Complementa** la regla P1.1 (que dice "build antes de commit") con la mecánica bash que la hace inviolable.

**Antes de emitir una atribución causal (X explica Y), verificar contra el positivo conocido — COROLARIO P8 (adición 2026-08-20, 11ª instancia del meta-patrón — generalización a análisis, no solo smoke)**: el corolario P8 10ª ("resultado negativo → verificar el método con positivo conocido") se aplicaba a **verificaciones instrumentales** (grep, query, dashboard). Se generaliza acá a **atribuciones causales en reportes narrativos**: cuando el auditor escribe "X explica Y" (bug root explica huérfanas, config rota explica caída, race condition explica flakiness), antes de darlo por bueno debe verificar la correlación temporal/estructural contra los datos de Y — no confiar en la plausibilidad de X. Una atribución plausible que no se contrasta cae en el mismo P8: enunciado ejecutado (auditor lo escribió), sin efecto real (no se midió), y una tercera parte (PO, lector futuro) puede tratarlo como hecho establecido a los 3 meses.

**Regla operativa**: para toda atribución causal en respuestas al PO o docs (`ACTA_*.md`, `REPORTE_*.md`, comentarios de commit largos), obligar la línea de contraste antes de emitir: "según los datos, X y Y correlacionan así: {distribución/timestamps/counts}". Si la correlación no se sostiene o no se puede verificar, decir explícitamente **"hipótesis, sin verificar"** o eliminar la atribución. La reticencia a hacerlo suele indicar que la evidencia no está — ese momento es la señal para no escribir la atribución.

Incidente que originó el corolario (2026-08-20, diagnóstico P0 `%20` post-smokes F1): el auditor atribuyó las 15 huérfanas "nunca confirmaron" del rango dic-2025 → mar-2026 al bug del `%20` en Site URL de Supabase Auth prod. Doble error contra evidencia disponible en el mismo turno: (a) contradicción con la propia evidencia del auditor — el mecanismo del `%20` pasa por `admin.generateLink`, agregado en commit `fad1875` (12-mar-2026); casi toda la ventana atribuida (dic-2025 → 11-mar-2026) es **anterior al mecanismo mismo**; (b) datos empíricos del PO: los 15 no-confirmados están **repartidos parejo por mes** (dic:1, ene:6, feb:4, mar:4), sin salto en marzo cuando el mecanismo del `%20` entró en escena. Si el `%20` fuera la causa, el patrón esperable sería 0 antes del 12-mar + salto post; el patrón observado es lo opuesto (mayoría pre-mar). El PO tuvo que hacer explícito el error y traer la distribución mes a mes que el auditor no consultó antes de escribir la atribución. Costo del error: **atribución causal falsa que, si aterrizaba a docs, se leería como hecho establecido a los 3 meses cuando nadie recuerde que fue inferencia**.

**Antídoto específico**: cuando el auditor emite "explica" / "por eso" / "causa de" / "root de", *antes* de escribir la frase, pausa mental para preguntarse (a) ¿tengo la distribución temporal/estructural del efecto Y para contrastarla?; (b) ¿el mecanismo X existió durante toda la ventana de Y?; (c) si Y es un conjunto (huérfanas, caídas, casos), ¿revisé su composición o extrapolé desde 1-2 casos vistoso? Si alguna de las tres es "no", la atribución es hipótesis, no explicación. Docs registran hechos verificados o hipótesis rotuladas — no plausibilidades sin marcar.

**Verificación de que este error no aterrizó a `.md`**: grep 2026-08-20 sobre patrones de la atribución (`15 huérfan`, `%20 histór`, `DNS_PROBE`, `pawnecta.com%20`) en `**/*.md` → 0 matches. Método positivo confirmado con `badge-f1` que sí aparece 14 veces en `ACTA_BADGE_F1.md`. La atribución falsa quedó solo en la respuesta al PO de ese turno; cero riesgo de que se lea como hecho establecido en el repo. Documentado acá como caso canónico de aplicación futura.

**Antes de clasificar un issue de Sentry (o cualquier telemetría de usuario), cruzar el `user.id` — y cuando el id falta, el navegador/dispositivo — contra las cuentas del PO y las cuentas de prueba conocidas — COROLARIO P8 (adición 2026-09-25, 12ª instancia del meta-patrón — generalización de "verificar contra positivo conocido" al ORIGEN de la evidencia)**: los corolarios previos verifican que el mecanismo de medición funcione (10ª) y que la atribución causal esté sostenida por los datos (11ª). Este corolario cierra el eslabón anterior: **verificar quién generó la evidencia antes de clasificarla como señal del sistema**. Un cluster de events en Sentry (o hits en GA4, o filas en un dashboard de errores) puede estar 100 % explicado por el propio equipo probando el sistema — el auditor, el PO, las cuentas E2E de la suite Playwright. Si el auditor lee ese cluster como "usuarios reales afectados" y clasifica el issue como BLOQUEA/CONVIENE productivo, gasta sprint en un problema que puede no existir en la base de usuarios reales, y peor, la clasificación se aterriza a docs (BACKLOG.md, actas) como hecho establecido.

**Aclaración operativa ampliada (adición 2026-09-25, mismo turno)** — la regla "cero código productivo de prueba en producción" **aplica también a páginas y rutas gateadas por entorno**. Una página `pages/foo.tsx` con `getServerSideProps` que responde `notFound:true` cuando `NEXT_PUBLIC_VERCEL_ENV === 'production'` sigue siendo código desplegable en el bundle productivo: la ruta compila, el archivo se sirve, y el gate depende de una env var que puede mal-setearse (rotación de config, staging con la env de prod, deploy accidental sin la env var → ruta activa donde no debería). Además invita a añadir superficie que solo el equipo consume — antipatrón para un producto de terceros. **La verificación en staging (o en el pipeline) se hace con specs, fixtures o tests unitarios**, nunca con código desplegable condicional. Cuando el patrón que se busca verificar es "el componente productivo hace X cuando ocurre Y", el test correcto es unitario: mockear las dependencias externas del componente (SDK, router, contexto) y llamar al método directo (`componentDidCatch`, callback, handler), no montar una ruta que dispare Y en runtime real. Cuando el patrón es "el usuario ve Z al hacer W" y Z ya ocurre en producción con un bug real conocido, la verificación end-to-end es reproducir el bug real tras el fix (positivo natural), no fabricar un throw sintético en una ruta gated. **Incidente que originó la aclaración (mismo sprint sentry-boundary 2026-09-25)**: la primera propuesta del auditor para verificar el fix del `componentDidCatch → Sentry.captureException` fue `pages/staging/error-boundary-smoke.tsx` con `throw new Error(...)` gated por `NEXT_PUBLIC_VERCEL_ENV`. El PO detectó la contradicción con la regla existente antes del GO y forzó la corrección: eliminar la ruta + spec e2e, reemplazar por [components/ErrorBoundary.test.tsx](components/ErrorBoundary.test.tsx) (patrón g1-*, mock `@sentry/nextjs` vía `require.cache`, corre bajo `ci.yml > typecheck-and-build`). El positivo real en prod queda ligado al flujo del incidente (`chat → back → /usuario`) que el PO reproduce post-merge — bug real en el codebase, cero throw sintético desplegado. **Regla operativa**: antes de aterrizar la clasificación de un issue Sentry en un acta o entrada de BACKLOG, ejecutar el cruce contra los `user.id` conocidos del equipo. En este proyecto: `aff2a90d…` = PO desktop Windows Chrome, `0c2ab509…` = PO Android Chrome, más las cuentas Playwright (`E2E_STAGING_EMAIL`, `E2E_STAGING_TUTOR_EMAIL`, cuentas efímeras del BELL-150 stress con prefix `bell-150-stress-*`). Cuando el `user.id` de un event coincide con uno del equipo → **NO** es "usuario real"; es evidencia de dev/QA. Cuando el issue tiene `userCount=0` (Sentry sin `setUser`), usar la señal secundaria disponible: browser/device fingerprint (`Chrome Mobile 152 Android 15` = mobile del PO) + horario (fuera del rango típico de usuarios reales en Chile) + ruta (rutas admin/staging = típicamente equipo). Si el cruce da inconcluso, marcar la clasificación como "hipótesis, sin verificar" hasta poder identificar el origen. **Incidente que originó el corolario**: sprint prelaunch CUE-1 (2026-09-15) + cue-1-fix (2026-09-22) + sentry-boundary (2026-09-25). Durante dos semanas el issue `JAVASCRIPT-NEXTJS-7` (`user_context_stuck`) fue clasificado en BACKLOG como "CUE-1 BLOQUEA · 32 events reales en 7 días" — el sprint `cue-1-sentry-user` (#82, 2026-09-24) puso `Sentry.setUser({id})` para poder atribuir, y al cruzar los `user.id` post-#82 el único que aparecía era `aff2a90d…` = el propio PO probándose desde desktop. Los 5 events adicionales del cluster hydrate exhausted / login_role_lookup_failed (issues -5/-8) resultaron también del PO desde `0c2ab509…` = su móvil Android con red intermitente. Cero usuarios reales afectados en 28 días de monitoreo. Costo del error: dos semanas de sprint activo por evidencia que era el operador probándose a sí mismo — el fix estructural del watchdog (PR #85) resultó ser el correcto pero por la razón equivocada (fix real del stale closure, no del "cuelgue estructural en usuarios reales"), y F1+F2 (AbortController + fallback) se ejecutaron hasta B2 antes de descartarse como "no aplican" cuando el análisis de user.id llegó tarde. **Antídoto operativo**: en el kickoff de cualquier sprint motivado por telemetría Sentry, la primera línea del reporte al PO es "issue X tiene N events; cruce de `user.id` contra cuentas conocidas: [X del PO desktop / Y del PO móvil / Z anónimo / A cuenta de prueba / B usuario real desconocido]"; **la clasificación (BLOQUEA/CONVIENE/monitoreado) NO se emite antes de ese cruce**. Si el cruce no se puede hacer (por `userCount=0` sin `Sentry.setUser`), el primer entregable del sprint es agregar `setUser` — el sprint pausa a la espera de datos atribuibles. Aplica a Sentry, GA4 (client_id vs cuentas de prueba), Vercel Analytics, cualquier dashboard donde un cluster de eventos disparen un sprint.

**Preferir señales síncronas del propio sistema por sobre dashboards de terceros con latencia o retención corta — COROLARIO P8 (adición 2026-08-14 noche, 8ª instancia del meta-patrón)**: cuando la verificación de que "algo ocurrió" está mediada por un dashboard externo con reporte agregado (Upstash "Total Commands", GA4 Realtime, Vercel Analytics, Sentry Issues), ese dashboard **no distingue entre tres estados**: (a) el evento no ocurrió, (b) ocurrió pero aún no fue agregado por la latencia interna del proveedor, (c) ocurrió y ya expiró por TTL / retención corta. Los tres se ven idénticos: "cero". Sin distinguirlos no se puede sacar conclusión firme del sistema observado. La única forma de evitar el pantano es exponer, desde el propio sistema en el momento de la request, una señal que solo puede existir si el efecto ocurrió — y verificar esa señal síncrona en vez del dashboard. **Ejemplos canónicos**: `X-RateLimit-Backend` header en el response del limiter (fue el aporte del sprint A4 fase 2 — resolvió en 1 request lo que dos turnos de análisis del dashboard Upstash no pudieron); `X-Cache: HIT|MISS` de CDN; `X-Sentry-Id` header en response para saber que la captureException emitió ID no cero; `RETURNING` de un DELETE para ver las filas afectadas en la misma corrida. Incidente que originó el corolario (2026-08-14 smoke A4 preview): el PO leyó "dashboard Upstash Total Commands: 0" como "Redis no ejecutó" — sin considerar que el free tier agrega comandos con delay + las claves TTL 60s expiran antes de que uno mire. Realidad post-diagnóstico: Upstash SÍ ejecutó (evidencia por firma del Retry-After = fixedWindow alineado al reloj UNIX + `X-RateLimit-Remaining` bajando 4→3→2→1→0 entre requests, comportamiento imposible sin estado compartido). **Regla operativa nueva**: cuando el diseño de un smoke depende de "consultar un dashboard externo para verificar efecto", agregar EN EL MISMO SPRINT una señal síncrona (header, campo de response, log de la propia request) que exhiba el efecto sin depender del dashboard. Los dashboards son útiles como visor persistente para el operador, no como assertion de verificación en un smoke.

**Verificación de que un deploy tiene un SHA específico — REGLA OPERATIVA (no P-numerada)**: para confirmar "el deploy que responde en esta URL es el commit X y no un commit anterior", **NO** comparar `BUILD_ID` local con `BUILD_ID` que sirve el server. Next.js genera el `buildId` (`.next/BUILD_ID`) con nanoid random en cada `next build` — dos builds del mismo commit git dan buildIds distintos, así que comparar prueba solo "es el mismo build binario" (raro), no "es el mismo git SHA". **Método válido**: consultar un endpoint o contrato que solo exista en el SHA nuevo. Si el server responde con el contract nuevo, el deploy es de ese SHA o posterior; si responde 404 / con el contract anterior, el deploy es del previo. Es la misma lógica de P8 aplicada al deploy — **verificar contra un efecto que solo puede existir si el commit se aterrizó en runtime**, no contra una señal que se compone lateral al efecto. Ejemplos: endpoint API nuevo del sprint (GET → 401/200 si existe, 404 si no); header response que solo emite el código del SHA nuevo; campo de response con schema extendido. Incidente que originó la regla: sprint A4 (2026-08-14) — mi poll de background por `BUILD_ID` local vs prod timeouteó a los 5 min porque **el método era estructuralmente inválido** (`next build` en Vercel produce buildId distinto al de mi `next build` local), no porque el deploy hubiera fallado. La verificación funcional correcta (GET `/api/admin/rate-limit-status` → 401 = endpoint feature-nuevo existe = deploy es 1decaee o posterior) confirmó el deploy en 1 segundo. Alternativa opcional para hacerlo determinístico: setear `generateBuildId: () => process.env.VERCEL_GIT_COMMIT_SHA || nanoid()` en `next.config.js` — no lo hicimos porque el método del endpoint feature-nuevo funciona sin cambio a la config.

**~~SQL Editor de Supabase NO mantiene transacciones entre ejecuciones separadas — COROLARIO P8 (adición 2026-08-14 noche, 6ª instancia del meta-patrón)~~** — **AFIRMACIÓN RETIRADA 2026-09-01 (sprint default-privs)**. El texto original se preserva en el bloque siguiente como registro histórico, pero **no debe citarse como regla del proyecto**.

- **Fecha original**: 2026-08-14 noche, agregada tras 1 incidente aislado (A2 prod, cleanup `es_ejemplo=true`).
- **Retracción verbal previa**: 2026-08-27, sprint `admin-visibilidad` — el PO observó que separa corridas rutinariamente sin ver ROLLBACK silente. La retracción verbal no aterrizó al documento; el corolario siguió vivo en CLAUDE.md hasta que reapareció como fundamento de diseño en el sprint `default-privs` ronda 2 (2026-09-01), donde el PO forzó la corrección.
- **Sustento ausente**: 1 solo incidente registrado, sin verificación repetida ni contraste con workflow habitual. La observación empírica del PO (múltiples separaciones exitosas de corridas sin rollback silente) **nunca se refutó con datos**.
- **Instrucción al lector futuro**: si necesitás saber cómo se comporta el SQL Editor de Supabase con corridas separadas, **medilo** en tu proyecto/versión con un caso simple (`BEGIN;` + `SELECT 1;` en corrida 1 + query de verificación en corrida 2 — chequear si la transacción de la primera persiste). NO citar este bloque como regla. Ver también entrada BACKLOG "Auditoría de los corolarios P8 de CLAUDE.md" (sprint default-privs 2026-09-01, prioridad media).
- **Texto original retractado (preservado para no borrar historial)**: "cada botón 'Run' abre su propia transacción implícita y hace COMMIT/ROLLBACK al terminar la corrida. Un `BEGIN;` en una corrida y un `COMMIT;` en otra NO forman una única transacción — el `BEGIN;` de la primera corrida cierra en ROLLBACK al finalizar esa ejecución, y el `COMMIT;` de la segunda no tiene transacción abierta que persistir. `RETURNING` de un `DELETE` en la primera corrida devuelve las filas correctamente (parece exitoso) pero la transacción hace ROLLBACK silencioso al terminar la corrida. Regla operativa: `BEGIN;` + `DDL/DML` + `COMMIT;` deben ir en un único bloque enviado con un único click de Run. Nunca separar corridas."

**El mecanismo de verificación puede fallar mientras la operación verificada está bien — COROLARIO P8 (adición 2026-08-14 tarde, 5ª instancia del meta-patrón)**: cuando una migration o smoke incluye un bloque de assertion post-operación, verificar SEPARADAMENTE que el bloque de assertion mismo funciona. En un caso registrado (correctiva FKs prod, sprint bug1-fks, 2026-08-14), el DDL principal aplicó correcto (3 CASCADE → RESTRICT), pero el bloque de assertion `DO $$ ... FOREACH SLICE 1 IN ARRAY esperado ...` reventó con `ERROR 42P01: relation 'actual_rule' does not exist` en prod (staging había pasado con el mismo SQL — hipótesis: parser inconsistente con `text[][]` + `FOREACH SLICE`, o el delimiter `$$` tratado distinto entre sesiones del SQL Editor Supabase). Lo que confirmó el estado real fue una **query manual del PO**, no el mecanismo diseñado específicamente para eso. **Patrón meta**: el mecanismo de verificación falló mientras la operación verificada estaba bien — 5ª instancia del día (Sentry `sent:true`, GA4 log extensión, migration `IF NOT EXISTS` no-op, MCP `information_schema` vacío, ahora assertion `DO $$` reventando). Antídoto operativo: (a) preferir `pg_catalog` sobre `information_schema` en assertion blocks (mismo motivo que el corolario MCP siguiente); (b) usar `FOR r IN (VALUES ...) AS t(col1, col2) LOOP` idiomatico en vez de `FOREACH SLICE` sobre arrays multidim; (c) variables PL/pgSQL prefijadas con `v_` para eliminar edge cases de parser; (d) probar el bloque de assertion en staging con **al menos un caso donde SÍ deba fallar** (ej. una FK esperada que NO existe todavía) para confirmar que RAISE EXCEPTION se dispara — sin ese test negativo, no sabemos si el "verde" es "OK" o "fallo silente del propio verificador".

**MCP read-only y `information_schema` — sesgo por privileges — COROLARIO P8 (adición 2026-08-14)**: las verificaciones de schema hechas con el rol read-only del MCP (`supabase_read_only_user`) tienen un sesgo conocido: **`information_schema` oculta objetos sobre los que el rol no tiene privilegios**. Documentado en PostgreSQL cap. 34: las vistas `information_schema.table_constraints`, `information_schema.table_privileges`, `information_schema.role_column_grants`, etc., filtran filas por privileges del rol consultante. `supabase_read_only_user` tiene SELECT + BYPASSRLS pero **no REFERENCES/USAGE/etc.**, entonces las FKs / algunas grants / algunos triggers quedan invisibles en `information_schema`. **Para cualquier afirmación sobre existencia o ausencia de constraints, índices, triggers, permisos o secuencias, usar `pg_catalog` (`pg_constraint`, `pg_index`, `pg_trigger`, `pg_class`, `pg_attribute`) en vez de `information_schema`, o contrastar ambos**. `pg_catalog` es catálogo de sistema sin filtro por permisos — cualquier rol autenticado ve el estado real. **Instrucción operativa**: si una consulta vía MCP fundamenta una conclusión de severidad alta, contrastarla por una segunda vía antes de reportarla (SQL Editor de Supabase Studio corre con `postgres`/`supabase_admin` y ve todo — un `SELECT COUNT(*)` toma 10 segundos y descarta el sesgo). Incidente que originó el corolario: 2026-08-14 sprint bug1-fks — reporté "cero FKs en 12 tablas del proyecto → SEVERIDAD ALTA sistémico BD" basado en `information_schema.table_constraints` que devolvió `[]`. Realidad verificada por PO desde SQL Editor: **41 FKs en el schema public**. Todas las 10 FKs "nuevas" del sprint YA existían con esos nombres exactos → migration `20260814_fks_habilitantes.sql` fue NO-OP completo. **Costo del error**: sprint entero motivado por premisa falsa. Deuda técnica listada erróneamente en BACKLOG (removida post-mortem). Diagnóstico de bug relacionado (C1 400 ConversionMetrics "por FKs missing") también erróneo — causa real era FK mismatch en el embed (`!sitter_id(proveedores)` cuando FK apunta a `auth.users`). Cuarto instancia del día del meta-patrón "una verificación corrió, devolvió resultado, nadie lo contrastó contra la realidad" — precedentes Sentry `sent:true`, GA4 log extensión, migration `IF NOT EXISTS` no-op silencioso. **Vacío no es lo mismo que cero**: cuando una consulta devuelve nada, primera hipótesis es que la consulta está mal (rol, permisos, filter, syntax), no que el dato no existe.

**Verificar contra el sistema del producto, no contra tooling de dev — COROLARIO P8 (adición 2026-08-14)**: la verificación del efecto observable debe hacerse contra la **superficie del sistema en producto** (dashboard oficial, endpoint del proveedor, BD del propio sistema, respuesta HTTP real), NO contra **herramientas de desarrollo, extensiones de navegador o interceptores intermedios** que agregan capas de interpretación. Un log de tooling puede reportar un fallo que no existe, igual que puede ocultar uno que sí — su lectura del sistema pasa por su propia estructura interna, que puede diverger del comportamiento real observable en el producto. Antes de perseguir un diagnóstico basado en output de tooling, verificar primero la señal equivalente en la superficie del propio sistema: si son inconsistentes, el tooling puede ser el equivocado. Incidente que originó el corolario: **GA4 diagnóstico 2026-08-14** — 3 iteraciones (`ga4-fix @ 3fb1ad5` + rondas de análisis del SW cross-origin + análisis de la estructura interna del gtag) perseguidas contra el log `Sending event "X" to undefined` de la extensión Chrome **GA Debugger**. Verificado post-mortem descargando el bundle del script GA (497 KB de `googletagmanager.com/gtag/js?id=X`): la string `"Sending event"` **NO existe** en ese código. El log venía de la extensión, que inspecciona la estructura interna `destinationId` del gtag (distinta del `tid` que se envía en `/g/collect`) y reporta `undefined` cuando esa clave interna está vacía — **aunque los eventos SÍ lleguen a GA4 y se procesen correctamente**. La verificación decisiva era `Reports → Realtime → eventos por nombre` (superficie del producto GA4): mostró 5 hits de `registro_proveedor_iniciado` en 24h + los 3 tests manuales llegando. GA4 nunca estuvo roto. **Costo del error**: 3 iteraciones + ~3 horas persiguiendo un bug inexistente + un fix (`ga4-fix`) que arreglaba algo que no fallaba y hubo que revertir (`ga4-revert`). **Antídoto operativo**: cuando `X.debug` / `Y.log()` / `extensión.output` diga "algo falla", el próximo paso NO es investigar por qué X falla — es verificar en la superficie del producto (dashboard oficial, endpoint público, reporte usuario final) si el efecto real ocurre. Solo si ahí también falla, entonces investigar el pipeline técnico. Aplica a Sentry dashboard (Issues tab), GA4 (Realtime + Reports), Resend (Emails Delivered tab), Supabase (Table Editor / SQL), Vercel (Production URL). El tooling de dev es asistente de debug, no sistema de verdad.

**Smoke debe ejercitar el camino del usuario Y verificar el efecto observable, no la señal del emisor — REGLA PERMANENTE (P8)**: cuando una funcionalidad tiene más de un camino de ejecución (cliente / servidor / edge) o el envío de un side-effect atraviesa un sistema externo (Sentry ingest, Resend delivery, Supabase RPC, webhook downstream), el smoke debe (a) ejercitar el camino que los usuarios finales ejercen en producción, no una ruta interna alternativa por ser fácil de instrumentar; y (b) verificar el efecto en el sistema observado (evento en dashboard, email en Delivered, fila en BD, response del downstream), no la señal que devuelve la propia librería que estás probando. Un smoke que falla ambas — o cualquiera — produce **falsa confianza**: es peor que no tener smoke porque cierra la investigación cuando el sistema falla silente en el path real. Pregunta de diseño canónica antes de escribir cada assertion: **"si esta assertion pasa, ¿qué es exactamente lo que quedó probado?"** — si la respuesta es "que la librería aceptó la llamada" o "que la función interna no tiró", no alcanza; la assertion debe ser sobre un efecto que un usuario o un operador podría auditar independientemente. Incidentes que originaron la regla (ambos R3 SENTRY-1, 2026-08-11): **Falla A (camino)** — el smoke `/api/admin/sentry-smoke` corría server-side (Node.js sin CSP) y reportaba `sent:true` correctamente; los eventos client-side estaban 100% bloqueados por CSP durante ~30 min hasta que el PO abrió DevTools en /admin y detectó "Refused to connect". El SDK server nunca pasa por CSP, así que el smoke era ciego al path que importaba. Fix: 3 tests en `e2e/specs/sentry/gate.spec.ts` cubren `bundle → CSP → network → gate` (`sentry-csp @ ccee68c`). **Falla B (señal)** — post-fix CSP, el fetch pegable devolvía `{sent:true, eventId:"<uuid>"}` pero el evento no aparecía en el dashboard Sentry. `Sentry.captureException()` es síncrona y devuelve un eventId sintético inmediato — el envío HTTP al ingest es async y buffered. Sin `await Sentry.flush(timeoutMs)` antes de `res.json()`, la Vercel function termina con la cola sin drenar y el envelope se pierde sin error. El smoke medía "la librería devolvió eventId" (señal del emisor) en vez de "el evento aparece en el dashboard" (efecto observable). Fix: `await Sentry.flush(2000)` en el handler via `lib/sentryServer.ts:flushSentryEvents()` (helper compartido) + assertion smoke sobre `flushed:true` en response + verificación end-to-end del evento real en dashboard.

**El callback de `onAuthStateChange` corre DENTRO del lock de auth — REGLA PERMANENTE (P10)**: nunca hacer llamadas asíncronas al cliente Supabase dentro del callback de `onAuthStateChange`. El SDK ejecuta ese callback mientras tiene tomado su lock interno de auth. Cualquier query que necesite el access token — que son todas las de datos — va a intentar re-adquirir ese mismo lock, quedar encolada, y esperar a que termine el callback que está esperando a la query. Deadlock circular. No lanza excepción, no falla la request, no aparece nada en consola: la UI queda cargando para siempre.

Si hay que hacer trabajo asíncrono en respuesta a un evento de auth, diferirlo fuera del lock:
```js
setTimeout(() => { if (!mounted) return; hacerElTrabajo(session); }, 0);
```

El `setTimeout` es lo que rompe el ciclo. Un guard de identidad que evite re-ejecutar cuando el usuario no cambió es útil para ahorrar trabajo, pero **NO protege del deadlock**: es optimización, no arreglo. Si se saca el diferido dejando el guard, el bug vuelve por cualquier otro camino.

**Dos señales de que estás frente a este problema**:
- El mismo código funciona en una invocación y cuelga en otra. Revisá si una corre después del lock (por ejemplo vía `getSession().then(...)`) y la otra dentro del callback.
- Cuelgan **TODAS** las queries, no una. Si fuera RLS o una tabla puntual, colgaría esa sola.

**Reemplazar la implementación del lock no alcanza**. El SDK mantiene su propio estado de reentrada (`lockAcquired` / `pendingInLock`) independiente del lock que se le pase, así que un lock no-op evita otros problemas (Web Locks huérfanos) pero deja el deadlock intacto.

Esta regla es de la misma familia que la que ya teníamos por SessionTimeout (2026-08-25): **no construir lógica sobre eventos del SDK cuya semántica no esté garantizada por contrato**. Acá el agravante es que el evento `SIGNED_IN` se dispara también para sesiones ya existentes, no solo en logins genuinos.

**Caso de origen**: sprint `deadlock-fix`, 2026-08-28. Ver [ACTA_DEADLOCK_FIX.md](ACTA_DEADLOCK_FIX.md) para el diagnóstico completo (6 hipótesis, stack trace verificado contra `node_modules/@supabase/auth-js/dist/main/GoTrueClient.js` v2.84.0, y los 3 tests de aceptación con números literales — T1a 339 ms, T1b 102 ms vs control negativo 20 000 ms, T3 header Admin verde).

**Pedir al PO que relaje una protección del repositorio requiere indicar alcance + PRs afectados + hora de reactivación propuesta, y se reactiva al terminar ESE PR específico, no la cola — REGLA PERMANENTE (no P-numerada, 2026-12-03)**: cuando el auditor necesita que el PO desactive temporalmente un rule del ruleset `main protection` (ej. `require_extra_approval_for_unattributed_changes`), un required status check, o cualquier otra protección del repo, el pedido al PO **debe incluir**:

1. **Alcance exacto** del rule/protección a relajar (nombre del rule + ruleset + cómo verificar via `gh api repos/.../rulesets/<id>`).
2. **Lista nominal de PRs afectados** que requieren la relajación — solo esos PRs. Resto de la cola de merges NO depende.
3. **Causa raíz** por la que esos PRs la requieren (ej. commit del bot `github-actions[bot]` sin atribución).
4. **Hora estimada de reactivación** = cuando CIERRE el último PR de la lista. NO "al terminar la cola completa de merges del día" — reactivación atada al PR específico, no al batch operacional.
5. **Plan post-reactivación** para que el próximo PR afectado NO vuelva a requerir la relajación (ej. amend commit con identidad real + force-push, o PAT fine-grained del PO, o GitHub App dedicada).

**Protocolo operativo tras GO del PO**:
- El auditor hace merge solo de los PRs listados mientras la regla esté apagada.
- Apenas cierre el último PR de la lista → Telegram al PO vía `notify-telegram-po.yml` con `urgency=decision` pidiendo reactivación inmediata. Telegram justificado por ser bloqueador de una acción que solo el PO puede hacer.
- Si durante la ventana aparece otro PR que también necesita la relajación → se discute como caso aparte, no se asume cobertura automática.

**Incidente origen**: sprint `home-mask` 2026-12-03 — PR #275 BLOCKED por rule `require_extra_approval_for_unattributed_changes` (commit `6352717` del bot `visual-update-snapshots`). Primer pedido del auditor fue ambiguo ("cola de merges completa"); el PO corrigió en el turno siguiente aclarando que la relajación se ata al PR afectado, no a la cola, y exigió esta regla como permanente. Aplicado inmediatamente post-#275 + fix slider-cat amend `a74a98e` para que el PR restante afectado NO necesite la regla apagada — reactivación solicitada al PO vía Telegram apenas confirmé que cero PRs quedan en la lista.

**Todo cambio a CLAUDE.md que amplíe o prorrogue la autonomía del auditor requiere GO explícito del PO antes del merge, aunque sea docs-only — REGLA PERMANENTE (no P-numerada, 2026-11-27)**: cualquier PR que modifique CLAUDE.md para (a) crear una nueva regla que permita al auditor actuar sin GO en un escenario antes no cubierto, (b) extender la fecha de vigencia de una regla temporal existente, (c) ampliar el alcance de una regla temporal (nuevas firmas, nuevos tipos de fail, nuevos endpoints), o (d) relajar una condición operativa que antes exigía confirmación PO, **requiere mensaje explícito del PO en el turno vigente aprobando ese cambio**. El PR puede prepararse autónomo + pushear a una rama, pero el **merge espera al GO**. Aplica incluso a PRs docs-only, incluso cuando el auditor cree que el cambio es evidente o minor. Rationale: la autonomía del auditor es un parámetro operacional cuyo tuning le corresponde al PO, no al auditor. El auditor puede proponer el cambio con texto redactado y evidencia, pero no auto-aprobárselo vía un docs-push rápido. **Incidente que originó la regla**: PR `authtoken-rule-ext` (2026-11-27) extendió la regla temporal de rerun autónomo AUTH-TOKEN-PERSIST a 2026-12-04 — el auditor preparó el texto correcto pero mergearlo sin GO explícito del PO habría sido una auto-ampliación de autonomía. El PO autorizó el merge de ese PR con mensaje explícito y escribió esta regla permanente al mismo tiempo. Checklist mental pre-push de un PR que toque CLAUDE.md: "¿este cambio me da más autoridad para actuar sin pedir?" → sí → esperar GO.

**Ningún push directo a main, ni docs-only — REGLA OPERATIVA (no P-numerada, 2026-09-22)**: todo cambio a `main` entra por Pull Request con checks verdes. **Cero excepción por "es solo docs" / "es sólo config del CI" / "es 1 línea"**. Cada push a `main` dispara deploy automático de prod en Vercel (aunque sea `.md` — el build de Next corre igual y sirve un SHA nuevo); el flujo PR + checks es la única puerta con evidencia auditable de que el cambio pasó por gate. Durante el **congelamiento de prod (Tramo 2 del plan-lanzamiento-nov-2026, 2026-09-29 al 2026-10-27)** esta regla incluye docs — cero excepción. **Incidente que originó la regla**: commit `f0955d3` (2026-09-22) — auditor pusheó docs-only directo a main (cierre F2-3-CLEANUP + regla operativa de verificaciones) saltándose el flujo PR. El PO detectó el desvío en el turno siguiente y confirmó dos consecuencias: (1) disparó deploy de prod en Vercel sin gate; (2) rompió el patrón PR-only. **Refuerzo estructural**: la protección de rama `main` en GitHub debe bloquear direct push (ver "Ajuste de branch protection" abajo) — sin ese candado a nivel plataforma, la regla depende solo de disciplina del auditor y falla en el primer despiste. Antídoto operativo mientras el candado no está: **antes de cualquier `git push` con `main` como upstream, verificar `git branch --show-current` NO devuelve `main`** — si devuelve `main`, abortar y crear rama nueva (`git checkout -b <slug>`) para PR.

**Ajuste de branch protection (para aplicar por PO en `Settings → Branches → Add branch ruleset` o `classic branch protection rule` sobre `main`)**:
- Rule name: `main protection`.
- Target branches: `main`.
- **Require a pull request before merging** ✅ (REQUIRED).
  - Sub-checkbox recomendado: "Dismiss stale pull request approvals when new commits are pushed".
- **Require status checks to pass** ✅ — habilitar y agregar como required:
  - `typecheck-and-build`
  - `Playwright suite error-audit`
  - `Playwright suite F2`
  - `Vercel` (deployment)
  - Sub-checkbox: "Require branches to be up to date before merging".
- **Block force pushes** ✅ (REQUIRED; evita `git push --force main`).
- **Restrict deletions** ✅ (evita `git push origin --delete main`).
- **Restrict pushes** ✅ o equivalente que **bloquee direct push a main desde cualquier actor** — solo aceptar PR merges. En GitHub Rulesets moderno esto es "Restrict pushes"; en classic branch protection es "Restrict who can push to matching branches" + lista vacía.
- Bypass: dejar en "Nadie" o solo PO como bypass explícito para emergencias (hotfix Sentry — ver excepción del Tramo 2). El auditor NUNCA en bypass.

Verificación previa post-ajuste: `git push origin main` desde una copia limpia debe rechazar con `protected branch hook declined`. Si permite el push, la protección no está aplicada correctamente y hay que revisitar.

**El reporte de cierre responde punto por punto las verificaciones pedidas antes del merge — REGLA OPERATIVA (no P-numerada, 2026-09-22)**: cuando el PO pide verificaciones específicas antes de mergear (formato "confirma que 1) ..., 2) ..., 3) ...", "control negativo antes/después", "cita el ref del proyecto", etc.), el reporte de cierre del sprint **responde cada punto textualmente, en el mismo orden, o dice explícitamente por qué no puede responderlo**. Un reporte de cierre que omite ítems pedidos **no cierra el sprint** — el PO tiene que volver a pedirlos, se pierde el rastro auditable de la evidencia entregada, y se erosiona la confianza en el criterio "verde con verificación" (que es el que autoriza el merge en primer lugar). Antídoto operativo: antes de dar por cerrado un sprint que llegó con verificaciones pedidas, releer el turno donde el PO las enumeró y **construir la respuesta como lista numerada mirror del pedido**. Si un ítem del pedido no se puede responder (dato no capturado, verificación no ejecutada), decirlo explícitamente — cero relleno "de memoria" ni reconstrucción inferida. Incidente que originó la regla: cierre F2-3-CLEANUP (2026-09-22 PR #78), el PO había pedido 4 verificaciones antes del merge (ref del proyecto, predicado exacto, control negativo antes/después, clasificación de residuos restantes). El auditor entregó las respuestas en un turno intermedio antes del merge, pero el **mensaje de cierre post-merge omitió los 4 puntos** — asumió que "ya estaban dichos" antes. El PO tuvo que pedir explícitamente que se aterrizaran en el acta del sprint, marcando la regla para futuros cierres. La aplicación en cierres posteriores es escritura en la propia acta del sprint (`docs/sprints/<sprint>.md`), no solo en el mensaje del chat — el chat se pierde, la acta queda.

**Rerun autónomo único por AUTH-TOKEN-PERSIST — REGLA RETIRADA 2026-11-27 tras fix estructural mergeado** (sprint `authtoken-f2-fix`). Causa raíz confirmada via artifacts de los 2 fails canonical del día (traces de PR #237 attempt 1 run 46011548176 + PR #238 attempt 1 run 46015088597): el DOM capturado al fail mostraba la UI "Deployment is building" de Vercel, no la app — el workflow GitHub Actions disparaba Playwright antes de que Vercel completara el build del preview. La hipótesis SIGNED_IN remount P10 (productiva) quedó **descartada**: no hay implicancia para usuarios reales. Fix: step `Wait for preview to be APP-Ready (blocking)` en `.github/workflows/e2e-error-audit.yml` + `.github/workflows/visual-update-snapshots.yml` que polea el preview URL hasta que el body contenga el marker `Pawnecta` y NO contenga `Deployment is building` (helper compartido en `.github/scripts/wait-for-preview-ready.sh`, max wait 10 min). Mientras persista el retry 3× + fallback server-side Supabase ya existente en `e2e/setup/authenticate.ts`, el reintentos autónomo deja de ser necesario. Evidencia completa + análisis: [docs/sprints/auth-token-persist-fix-estructural-plan.md](docs/sprints/auth-token-persist-fix-estructural-plan.md) § 3.3 Fase 1.5. **A partir del merge de este sprint**: cualquier fail de `authenticate as proveedor` / `tutor` escala al PO sin excepción. Historial del slip del 2026-11-24 y las 2 extensiones intermedias en [docs/bitacora/incidentes-20261127.md](docs/bitacora/incidentes-20261127.md).

**P11 — ampliación 2026-11-19 (3 reglas operativas del escalamiento de CI)** — aterrizadas tras la confusión del PR #120 iter 2 donde el auditor escaló mal el rerun autónomo citando una saved memory (`feedback_p11_rigor.md`) que no aplicaba a timeouts/cold start:

1. **Alcance exacto de P11 que cubre rerun autónomo**: P11 cubre tests con **historial verde reciente** (≥1 run del mismo spec SUCCESS en los últimos 5 runs del workflow) que se caen por **timeout o cold start** (fail con firma `TimeoutError` / `networkidle`-exceeded / `page.waitForURL`/`locator.waitFor` en specs cuya mediana reciente es <3s y el fail actual es >10s). **NO cubre**: pruebas que fallan por fixture o data pre-existente (RLS, columns rename, FK missing, state residual de otra corrida), por regresión real del PR (código del PR toca el flow del test), ni por regresión de código ajeno al PR (bug del main reciente). Si el fail no calza timeout/cold start en un test que fue verde reciente, es escalamiento al PO, no rerun autónomo. La saved memory `feedback_p11_rigor.md` aplica estrictamente a fixture/data pre-existente, no a timeout/cold start.

2. **Antes de pedir decisión al PO en un escalamiento de CI**, el reporte debe traer, **para cada fail individual**:
   - **Historial de las 3 corridas anteriores del mismo spec** (`gh run view <id> --log | grep <spec:line>`), con status + tiempo.
   - **Mensaje de error exacto** (`Error details` del error-context.md, 1-3 líneas), no paráfrasis.
   - **Clasificación** en una de 4 clases: `timeout/cold start` (cubre P11), `fixture/data pre-existente` (feedback_p11_rigor aplica, pausa + sprint aparte), `código del PR` (regresión del PR, fix propio), `otra` (describir hipótesis + evidencia).
   Sin estos 3 datos para cada fail, la pregunta al PO no se puede responder bien — el PO tiene que pedirlos de vuelta, se pierde un turno, y aumenta el riesgo de clasificar mal (ej. llamar "fixture/data" a un timeout de login genuino, como pasó en #120 iter 2).

3. **Formato del reporte de rerun**: cuando el auditor ejecute un rerun bajo P11, reportar en el mismo turno la línea literal **"rerun autónomo P11 iter N, consumido"** donde N es el número de rerun que lleva ese PR (siempre 1 por regla del límite, pero explicitar deja el contador cerrado). Incluir `run_id` nuevo + estado (`queued`/`in_progress`). El PO cuenta cuántos reruns quedan sin preguntar.

Incidente que originó la ampliación: PR #120 pii-chat-nombre iter 2 (2026-11-19) — 2 fails `[chromium] c4-login-redirect.spec.ts:45` (16.4s TimeoutError page.waitForURL, verde en runs 44182875198/44165411783 en 2.1-2.6s) + `[chromium] pan-1/def3-bell-user-context.spec.ts:89` (16.3s TimeoutError locator.waitFor, verde en los mismos runs en 1.8-2.2s). El auditor escaló citando `feedback_p11_rigor.md` ("cero rerun autónomo por fixture/data pre-existente") sin aplicar que P11 sí cubre el caso timeout/cold start — el PO corrigió, autorizó el rerun y pidió la aclaración de las 3 reglas.

**Describes con `beforeAll` que escriben a BD compartida van en `.serial` por defecto — REGLA PERMANENTE (no P-numerada, 2026-11-19)**: cualquier spec Playwright cuyo `test.beforeAll` (o `beforeEach` de scope de archivo) INSERT/UPDATE/DELETE a la BD compartida de staging/prod — por ejemplo `conversations`, `favoritos`, `agendamientos`, `messages` — DEBE envolver el describe outer con `test.describe.serial(...)` **en vez de** `test.describe(...)`. Motivo: `playwright.config.ts` del proyecto corre con `fullyParallel: true` + `workers: 2` en CI. Los tests del mismo archivo se distribuyen entre workers; cada worker arranca su propio proceso Node + ejecuta su propio `beforeAll` y `afterAll`, operando contra la MISMA BD. Si los test records tienen keys por (user_id, entidad_id, conv_id) o constraints UNIQUE, el worker B hace `DELETE` + `INSERT` sobre los records del worker A → carrera → al correr el test downstream del worker A, los registros ya fueron borrados/recreados por el otro worker → assertion falla sin motivo del código productivo. `.serial` fuerza ejecución secuencial de **todos** los tests del describe en el mismo worker → un solo `beforeAll` + un solo `afterAll` + cero race. Precedente ya aplicado en 5 specs del repo: [e2e/specs/chat-open-error/regresion.spec.ts:47](e2e/specs/chat-open-error/regresion.spec.ts#L47) (conversations), [e2e/specs/cue-1-fix/a1-lock-sub-experiments.spec.ts:72,102,139,198](e2e/specs/cue-1-fix/a1-lock-sub-experiments.spec.ts#L72) (lockers + experiment setup). Incidente que originó la regla: PR #120 iter 3 (2026-11-19 sprint pii-chat-nombre) — tras refactor para agregar AUTH-PII-03 con 2 describes nested, el describe outer quedó sin `.serial`. CI ejecutó 3 tests entre 2 workers → `beforeAll` corrió 2× → el `afterAll` del worker que terminó AUTH-PII-03 primero borró `favoritos` que el otro worker necesitaba para AUTH-PII-02 → `Error: No se encontró "Estefania"` 2s después. Verde empíricamente en iter 2 (sin 2 describes); regresión introducida por el refactor. Timeline confirmatoria en logs CI: 14:46:55 ✓ AUTH-PII-01 → 14:46:57 ✓ AUTH-PII-03 (afterAll del worker borra) → 14:46:59 ✘ AUTH-PII-02 (fav ya no existe).

**Meta-regla de aterrizaje documental 2026-11-19**: cuando el diagnóstico de un fallo encuentra un patrón conocido en el repo (regla, convención, precedente) que **no se aplicó al escribir el código del sprint**, la regla se escribe o actualiza en CLAUDE.md **en el mismo push que aplica el fix**, no en un sprint doc-only posterior. Aplicado hoy ya en 3 iteraciones consecutivas del PR #120: (i) regla P11 ampliación (3 subpartes, aterrizadas al pushear el fix del query param favoritos); (ii) enmienda AUTH-TOKEN-PERSIST con firma `"Method Not Allowed"` (aterrizada al pushear iter 2); (iii) esta regla `.serial` (aterrizada en iter 4 junto con el fix del test outer). Rationale: escribir la regla en el mismo push cierra el ciclo "patrón conocido + aplicarlo correctamente la próxima vez" en el commit auditable. Un PR docs-only posterior se puede olvidar o postergar; el momento del aterrizaje de la regla es el momento del fix.
**SQL con `service_role` fuera de los fixtures del CI requiere GO explícito del PO por turno — REGLA PERMANENTE (no P-numerada, 2026-11-19)**: cualquier operación (`INSERT`/`UPDATE`/`DELETE`/DDL) que use el cliente service_role del MCP `supabase-staging-rw` (o cualquier otro bypass RLS) **fuera del contexto de un fixture del CI que ya corre en cada run** — por ejemplo smokes de diagnóstico, data ad-hoc para reproducir un bug, cleanup manual que no esté en un `afterAll` existente — requiere **GO explícito del PO en el turno vigente**, aunque sea en staging. La regla cubre: (a) el patrón donde el auditor "prepara" un bloque SQL de cleanup sin pedido (incidente de este mismo día, SQL cleanup de convs huérfanas que el PO retiró), (b) INSERTs ad-hoc para reproducir un fail de CI (como el smoke PII-CHAT-NOMBRE verification del picker F2), (c) cualquier DDL que no esté en `migrations/*.sql` versionado. Los INSERTs que los fixtures del CI ya corren en `beforeAll` (ej. `crearServicioCuidadoConF2` de `e2e/fixtures/servicio-cuidado-listo`) SÍ son parte del CI y no requieren GO cada vez — lo que requiere GO es el auditor ejecutándolos a mano fuera del CI. **Caducidad del GO**: cada GO cubre una operación acotada en un turno; si el auditor necesita operaciones distintas o adicionales, pide nuevo GO. Incidente que originó la regla: PR #120 pii-chat-nombre 2026-11-19 — el PO retiró un bloque SQL de cleanup de convs huérfanas que el auditor preparó sin pedido ("hace 15 minutos dije textual 'las dos conversaciones vacías quedan donde están, no borres nada'"). Para el smoke de verificación del picker F2 (crear servicio F2 temporal + blackout + cleanup) el PO dio GO explícito puntual + pidió que esta regla quede escrita en CLAUDE.md.

**PR docs-only (`.md` únicamente) puede aprobar rerun autónomo único ante cualquier fallo CI — REGLA OPERATIVA (no P-numerada, 2026-11-12)**: cuando el `git diff` del PR contra base solo toca archivos `.md` (cero `.ts/.tsx/.js/.yml/.json` runtime), el auditor puede ejecutar **un rerun autónomo único** (`gh run rerun --failed`) ante cualquier fail CI, sin GO explícito del PO. Debe anotarse en el acta del sprint (o en el cuerpo del PR si no hay acta dedicada): `run_id` del fail original + mecanismo exacto citado del log + resultado del rerun (verde → merge, rojo → escalada al PO). **Límite**: UN solo rerun autónomo por PR. El segundo fail escala al PO siempre, sin excepción. Rationale: PRs docs-only cambian cero runtime, por lo que cualquier fail es ambiental o flake pre-existente (no regresión del PR). El cost de un segundo diagnóstico manual del PO supera al cost ya mitigado (código cero riesgo de reversión). El resto de la enmienda P11 (rerun autónomo solo para infra inequívoca en PRs con código) sigue vigente — esta regla amplía SOLO para PRs docs-only. Antecedente: PR #109 `cls-rules` (2026-11-12) docs-only, fail `setup-tutor` post-SUCCESS attempt 1 + cascada pan-1; rerun autónomo autorizado por PO en el turno + ejecutado + verde + merge. Refinamiento al vuelo + regla escrita en el PR siguiente (`home-carrusel`).

**Todo fix de rendimiento se mide en el preview ANTES del merge — REGLA OPERATIVA (no P-numerada, 2026-11-12)**: cualquier PR cuyo propósito declarado es mejorar una métrica medible (LCP, CLS, TBT, FCP, Perf score, transfer size, etc.) debe ejecutar Lighthouse contra la **URL del preview Vercel con bypass** antes del merge, mediana de 3 runs mínimo, y comparar vs baseline relevante (prod o preview anterior). El merge espera al verde de esa verificación pre-merge. Si la mediana post-fix no mejora la métrica declarada — o la empeora — **no se mergea**: se re-diagnostica o se reemplaza por otro approach. Prohibido mergear un fix de rendimiento con la esperanza de medir después: el "después" puede llegar con la métrica empeorada y el deploy ya está en prod (regresión visible a users antes de rollback).

Antídoto operativo:
1. Preview READY con el fix.
2. Lighthouse mediana 3 contra `https://<preview>?x-vercel-protection-bypass=<token>` (mismo preset que baseline: desktop + mobile throttled, mismo URL del servicio/página target).
3. Extraer la métrica declarada + CLS + LCP como regression check.
4. Si mejora → GO merge + Lighthouse post-merge en prod como confirmación empírica.
5. Si no mejora o empeora → **no mergear**. Diagnosticar `rootCauses` del `layout-shifts` audit (CLS) o `largest-contentful-paint-element` audit (LCP) antes de proponer otro fix.

Incidente que originó la regla: PR #107 `cls-ficha` (2026-11-12). Hipótesis inicial: CLS 0.112 en ficha-desktop era por transición `loading → empty` de `ReviewSummary`. Fix: `min-h-[240px]` en ambos estados. **El fix fue mergeado y aterrizado en prod SIN medición previa en preview**. Lighthouse post-merge mostró CLS subió a **0.1394** — el fix empeoró el problema. Root cause real (identificado post-mortem leyendo `subItems.items[].cause` del audit `layout-shifts`): **"Media element lacking an explicit size on Pawnecta"** apuntando al logo del footer con `w-auto` + `loading="lazy"`. El `min-h-[240px]` aumentó el área afectada (impact_fraction × distance_fraction) sin tocar el causante → score subió. Costo del error: PR correctivo #108 `cls-footer` + reversión + post-mortem. Si la medición en preview hubiera ocurrido ANTES del merge de #107, el aumento del CLS se habría detectado en 2 min y el fix no habría entrado nunca a prod. Ver `docs/auditorias/lighthouse-20261112/reporte-post-perf-ficha.md § CLS`.

**Convención complementaria ya vigente**: Lighthouse post-merge en prod sigue siendo obligatoria como confirmación empírica del impacto (declarada en el plan de lanzamiento). La regla nueva **no la reemplaza**, la **antecede**: el gate pre-merge impide aterrizar regresiones; la medición post-merge empírica documenta el impacto real + detecta drift entre preview y prod (cold start Vercel, cache CDN).

**Una sola respuesta final por tarea — CONVENCIÓN OPERATIVA (no P-numerada)**: cuando el PO delega una tarea, entregar **una sola respuesta al terminar**, no estados parciales mientras se ejecuta. Nada de "voy avanzando", "esperando el preview", "reporte parcial mientras compila". Trabajar hasta terminar todo el alcance y entregar el resultado en un solo bloque ≤10 líneas. Excepción legítima: si algo bloquea de verdad y requiere una decisión del PO para continuar, decirlo en una línea y detenerse — eso sí es válido. Los avances intermedios generan ruido, se cortan a media frase (una respuesta puede morir en un dato sin completar), y obligan al PO a hacer de cartero entre la ventana del auditor y su propio siguiente turno. Origen de la convención: turno del 2026-08-11 durante el sprint sentry-flush, donde varios reportes intermedios ("D8 verificado contra git log real:") murieron a media frase y el PO tuvo que pedir explícitamente que se completara. Aplica también dentro de tareas encadenadas: si el PO dice "haz A, B, C en orden", el reporte va al final con las 3 partes, no una respuesta por cada A/B/C.

**Longitud de nombres de rama — CONVENCIÓN OPERATIVA (no P-numerada)**: los hostnames de preview de Vercel se construyen como `<project>-git-<branch>-<team>-projects.vercel.app`. Con proyecto = `pawnecta-landing-mvp` (20 chars) + `-git-` (5) + `-petmatecls-projects` (20) = **45 chars fijos** consumidos antes de contar la rama. El límite DNS de un label es **63 chars** (RFC 1035 §2.3.4) → **presupuesto real para el nombre de rama = 18 chars**. Ramas más largas producen un hostname > 63 → el DNS del preview **no resuelve** (`nslookup` retorna `Unspecified error`, `curl` da HTTP 000 sin error obvio). Vercel deploya la build igual (visible en dashboard) pero el hostname público nunca se emite — la banda de "preview URL" queda inaccesible sin trazo obvio del por qué.

**Regla práctica**: nombres de rama ≤ **18 caracteres**. Contar antes de `git checkout -b`. Preferencias:
- Sprints / batches: `sentry-csp`, `sentry-1`, `remate-1`, `producto-2`, `zonab-1`, `perf-1` — todos ≤ 12 chars ✅.
- Hotfixes: `sentry-csp` en vez de `sentry-1-hotfix-csp` (19 chars → hostname 64 chars, ROTO).
- Si el contexto necesita más chars, usar códigos: `hf-sentry-csp` en vez de `hotfix-sentry-csp`.

Incidente que originó la regla: rama `sentry-1-hotfix-csp` (19 chars → subdominio 64 chars) el 2026-08-11 aterrizó el build pero el hostname preview nunca se emitió; 8 minutos de polling con HTTP 000 antes de detectar el root cause vía `nslookup`. Fix: rename a `sentry-csp` (10 chars → subdominio 55 chars → resuelve OK).

**Checklist obligatorio al crear rama nueva — ANTES del primer `git push`**:
1. `echo -n "<nombre-propuesto>" | wc -c` (o contar mental si es evidente ≤ 12 chars). Presupuesto: **≤ 18 chars**.
2. Si excede 18: renombrar la rama local ANTES de pushear (`git branch -m <nombre-propuesto> <nombre-corto>`) — cero commits, cero PR, cero CI-rojo por DNS truncation. Bajar el costo del incidente a segundos.
3. Si ya se pusheó y CI dio rojo por `ERR_NAME_NOT_RESOLVED` en el setup Playwright, aplicar el flow de rename operativo: crear rama corta desde el head actual, push, PR nuevo con misma descripción + enlace al anterior, cerrar PR viejo sin merge con comentario que apunte al nuevo. Ver PR #89 → #91 (2026-09-24) como caso canónico: rama `incidente-usuario-fix` (21 chars) reventó el CI, rename a `hf-usuario-fix` (14 chars) resolvió sin tocar código.

Incidentes registrados de esta violación: (a) `sentry-1-hotfix-csp` 2026-08-11 (19 chars, 8 min polling). (b) `incidente-usuario-fix` 2026-09-24 (21 chars, 2 failed + 143 did not run del setup Playwright, PR #89 cerrado y reabierto como #91). La segunda instancia motivó agregar el checklist obligatorio de conteo pre-push como paso operativo formal — la regla estaba escrita explícita y se ignoró.

**Pedidos directos del PO se leen PRIMERO al armar cualquier alcance — PRÁCTICA OPERATIVA (no P-numerada)**: cuando se arma cualquier menú de "¿con qué seguimos?", el alcance de un sprint/sweep, o el ordering de la deuda técnica para un batch, **primer paso obligatorio** = leer `BACKLOG.md > PEDIDOS DIRECTOS DEL PO` (sección al tope del archivo). Los ítems de esa sección tienen **prioridad por defecto** sobre deuda técnica equivalente — solo se relegan si hay bloqueo técnico explícito o el propio PO reasigna el orden. Cuando un pedido explícito de Aldo aparece en un turno (verbal o en instrucción de sprint), **migrar de inmediato** a esa sección con fecha del pedido y estado (`abierto` / `asignado a <sprint>` / `en curso <sha>` / `cerrado <fecha> <sha>`), no dejarlo en actas o secciones técnicas profundas donde pueda enterrarse. Incidente que originó esta práctica: pedido del PO del 2026-07-31 (íconos específicos por campo en "Información del servicio") quedó enterrado en la sección `## Deuda técnica / pulido` de `BACKLOG.md` como ítem `[P3]` y NO llegó a ejecutarse pese a 4 sprints + Auditoría #2 + Sweep #1 intermedios — el PO tuvo que reclamarlo explícitamente el 2026-08-07 para que aterrizara al Sweep #2. Sección creada 2026-08-07 con puntero desde el ítem original que se mantiene para trazabilidad. Aplica también a nitpicks textuales del PO que aparezcan durante reviews/walkthroughs — migran a esa sección antes de asignarse a batch, no directo a "deuda light".

## Database migrations

Las migrations SQL viven en `migrations/*.sql`. Se aplican manualmente al proyecto Supabase vía Management API o PSQL ad-hoc — NO hay supabase CLI con migrations versionadas integrado.

**Flow para una migration nueva**:
1. Crear archivo en `migrations/<nombre_o_fecha>_<descripcion>.sql` con el DDL completo.
2. Aplicar manualmente a prod (`ouezpeeiwjwawauidrqq`) y staging (`jmtadvdkicyylcwjcmcl`).
3. Commitear el archivo al repo.

Mantener fidelidad prod ↔ staging es manual. Cualquier migration aplicada a un proyecto debe aplicarse al otro para que staging refleje prod.

**Convenciones útiles**:
- Usar `IF NOT EXISTS` / `OR REPLACE` / `DROP ... IF EXISTS` donde sea posible — migrations idempotentes pueden re-ejecutarse sin romper.
- DDL destructivo (DROP TABLE, DROP COLUMN, TRUNCATE) requiere comentario explícito al inicio del archivo explicando el blast radius y la verificación previa (ej. "0 filas confirmadas").
- Numeración no es estrictamente cronológica: archivos viejos usan `NN_descripcion.sql`, recientes usan `YYYYMMDD_descripcion.sql`. Ambos patrones conviven.

## Staging environment

**Reescrita 2026-09-09** para reflejar el flujo real vigente desde el tren F2 (julio 2026). El flujo previo "cambios estructurales pasan por staging primero" quedó obsoleto — la práctica real es PR-a-main con Vercel Preview como el entorno de prueba, y la rama `staging` mantiene un rol pasivo (mirror de `main` + apunta al proyecto Supabase staging para tests e2e).

**Branches**:
- `main` → deploy automático a producción (`pawnecta.com`).
- `staging` → mirror de `main`; deploy automático a la URL `pawnecta-landing-mvp-git-staging-*.vercel.app`. Su razón de existir es hostear una URL estable apuntada al proyecto Supabase staging (BD de pruebas) para la suite e2e y para smokes ad-hoc que necesiten data no-prod.

**Flow real**:
1. Feature branch desde `main` (ej. `sprint-X`, `tipo-b-lote-N`, `ci-Y`).
2. Push del branch → Vercel construye preview automático (`pawnecta-landing-mvp-git-<branch>-*.vercel.app`). El preview apunta a la misma Supabase que declaran las env vars del branch — hoy prod para cambios de código puro, staging cuando el branch necesita explicitar Supabase distinto (raro, requiere override manual en Vercel).
3. Validar en el preview: la suite e2e corre contra ese preview via `PLAYWRIGHT_BASE_URL`; smokes manuales del PO también.
4. PR contra `main`. Los 4 checks (Vercel deployment, Vercel Preview Comments, `typecheck-and-build`, `Playwright suite error-audit`) corren automáticamente. Con los 4 verdes + review pasado → merge (`gh pr merge <n> --merge --delete-branch`).
5. `main` autodeploya a producción.
6. Sincronizar `staging` con `main` **cuando corresponda** (housekeeping o antes de una corrida e2e que necesite paridad total con prod): `git checkout staging && git merge main --ff-only && git push origin staging`. Es fast-forward puro porque `staging` no genera commits propios en este flujo.

**Diferencias entre entornos** (todas siguen vigentes):
- Supabase: prod (`ouezpeeiwjwawauidrqq`) vs staging (`jmtadvdkicyylcwjcmcl`). El apuntamiento de un preview a uno u otro depende de las env vars efectivas en Vercel para ese branch — por default los previews de branches nuevos toman las env vars de Preview scope, que HOY apuntan a Supabase staging (verificar en Vercel Settings → Environment Variables si cambia).
- Emails: prod manda real; staging + previews redirigen todos a `AUDIT_INBOX` con subject prefijado `[STAGING] (orig: <email>) ...` (lógica en `lib/resend.ts`).
- Crons (`vercel.json` los schedulea en cualquier deploy con el archivo): solo ejecutan en producción. Gated por `skipIfNonProd()` en `lib/cronGuard.ts` — chequea `NEXT_PUBLIC_APP_ENV === 'production' || VERCEL_ENV === 'production'`. En staging + previews responden `{ skipped: true, env }` sin tocar BD.
- VAPID keys (push notifications): propias en cada environment para no cross-contaminate subscriptions.
- Auth SMTP de Supabase: staging debe usar defaults Supabase (`noreply@mail.supabase.com`), no custom SMTP apuntando a Resend con dominio de prod. Verificar en dashboard staging `Auth → SMTP Settings`.

**Schema sync prod ↔ staging**: manual via Management API dumps o SQL Editor. Documentado en `staging-setup/STAGING_PROJECT.md` (file local, no committeado). Cualquier migration aplicada a prod debe replicarse en staging para que la suite e2e y los smokes sean fieles.

**Hotfixes directos a `main`**: mismo flujo que el resto — feature branch → PR → merge. La única regla extra es que un hotfix urgente puede ir en un branch de vida corta (`hf-<slug>`) con review acelerado del PO, pero nunca commit directo a `main` sin PR. El sync `staging → main` que la doc vieja mencionaba como "conflicto por hotfixes" ya no aplica: `staging` no lleva commits propios.

### Plan Vercel

**Actualizado 2026-08-04**: proyecto en **Pro plan** (motivación: velocidad + lanzamiento). Antes estaba en Hobby.

Diferencias operativas vs. Hobby (referencia [docs/cron-jobs/usage-and-pricing](https://vercel.com/docs/cron-jobs/usage-and-pricing) verificada 2026-08-04):

| Aspecto | Hobby (antes) | Pro (ahora) |
|---|---|---|
| Precisión cron | Per-hour (±59 min) — "ventana flexible 1h" | Per-minute — dispara al minuto exacto declarado |
| Frecuencia mínima cron | Once per day | Once per minute |
| Cron jobs por proyecto | 100 | 100 |
| Retención runtime logs | ~1h | Extendida (~30 días para runtime logs — verificar en dashboard) |

**Consecuencias directas**:
- **Crons ahora disparan a la hora exacta** declarada en `vercel.json`. El schedule `0 22 * * *` del cron de Recordatorios (`/api/cron/recordatorio-reserva`) ejecuta a **22:00 UTC en punto** — no en la ventana 22:00-22:59 UTC de antes. Verificar en Vercel Logs con timestamp exacto para confirmar la mejora.
- **Retención de logs extendida** — las instrucciones históricas del tipo "capturar antes de X hora por retención 1h" quedan **relajadas**. La captura sigue siendo buena práctica (evidencia P5) pero deja de ser urgente por ventana temporal.
- **Contingencia heredada de R5** (límite Hobby de crons diario) ya no aplica — los crons con frecuencia mayor a diario (ej. cada hora, cada 15 min) son ahora viables. Ver BACKLOG "Cron 1h antes del servicio" (habilitado por este upgrade).

**Regla para actas y checklists nuevos**: no anclar deadlines de observación a la retención de logs Hobby. Cuando un checklist herede el patrón viejo ("capturar antes de HH:MM"), relajarlo al actualizarlo.

### Continuous Integration

GitHub Actions (`.github/workflows/ci.yml`) corre en cada push a `main`/`staging` y en PRs a `main`:
- `tsc --noEmit` (type check estricto)
- `npm run build` (build de Next completo)

Concurrency cancela runs viejos del mismo branch para no gastar minutos en pushes consecutivos. Sin env vars en CI: `lib/supabaseClient.ts:4-5` y `next.config.js:155` tienen fallback a `placeholder.supabase.co`, el build pasa sin secrets configurados. Si en el futuro el build empieza a requerir una env var real, agregar via GitHub Secrets con valor de staging (NUNCA prod).

Un rojo en CI bloquea visualmente el push (badge en el commit) pero NO previene el deploy de Vercel — Vercel deploya de forma independiente. Si CI falla, arreglar antes de promover staging → main aunque Vercel haya deployado.

**Mejoras pendientes post-launch**:
- Tests funcionales (Playwright o equivalente sobre staging URL).
- Linting en CI (requiere primero cerrar deuda de `eslint-config-next` — ver `## Vulnerability management`).
- Required check para PRs a main (settings de GitHub branch protection).
