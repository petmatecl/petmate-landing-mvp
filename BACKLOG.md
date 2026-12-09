# Pawnecta — Backlog

## Sprints Pre-Campañas

**Convención**: sección creada 2026-11-23 para consolidar el bloque de trabajo pre-campañas pagadas definido tras la jornada de domingo 2026-11-22 (docs A-tanda + B-tanda, resumen ejecutivo en [`docs/sprints/resumen-ejecutivo-domingo-20261122.md`](docs/sprints/resumen-ejecutivo-domingo-20261122.md)). Se lee junto con `## PEDIDOS DIRECTOS DEL PO` al armar la cola operativa de los próximos 7-14 días; prevalece sobre deuda técnica equivalente hasta pasar los 30 ítems rojos del checklist consolidado (ver [`docs/sprints/checklist-definitivo-pre-campanas.md`](docs/sprints/checklist-definitivo-pre-campanas.md)). Decisión del PO 2026-11-22 noche.

**Estados posibles**: `abierto` · `en curso <sha>` · `cerrado <fecha> <sha>`. Los sprints activos de la cola se marcan `en curso` apenas arranca su primer commit; los sin fecha quedan `abierto` hasta decisión de activación.

### Cola activa 2026-11-23+ (arranca ya)

**Pass de limpieza 2026-12-02 (post slip 20h · ver `docs/bitacora/incidentes-20261202.md`)**: cola actualizada contra código real + merges de la rama main hasta `6e0a8fc` (incluye tren Tiendas opción A). Items cerrados pasan a tachados; items parcialmente aterrizados listan solo el residuo abierto.

0a. **~~AUTH-TOKEN-PERSIST-FIX-ESTRUCTURAL~~** — **CERRADO 2026-11-27 PR #241 `11c69445`** (`docs/sprints/plan-lanzamiento-nov-2026.md` § F2 estructural, step `wait-for-preview-ready.sh` + `.serial producto-2` + retiro regla temporal rerun autónomo). Confirmado via `git log` `97d7501 ci(playwright): wait-for-preview-ready blocking + .serial producto-2 + retiro regla AUTH-TOKEN-PERSIST`. La regla temporal se retiró ahí — no hace falta renovar 2026-12-04. Si reaparece la firma `authenticate as proveedor/tutor` TimeoutError se escala al PO como regresión, no se gestiona con rerun autónomo.

1. **[cerrado 2026-11-22 ~18:58 CLT · ejecutado por PO en prod] CATALOGO-CLEANUP-LITE — prioridad media-alta · ~1h**
   Fix a mano de 8 trailing spaces en `servicios_publicados.titulo` + 1 typo "SERVICIO DE PETTSITER" → "Servicio de petsitter" + 1 Unicode cursive en `proveedores.nombre_publico` (proveedor `4ca16056-...` → "Paseítos Perrunos.cl"). Cero cambio de código. SQL preparado por auditor en [`docs/sprints/catalogo-cleanup-lite-sql-20261123.md`](docs/sprints/catalogo-cleanup-lite-sql-20261123.md) (patrón P5: snapshot + UPDATE con RETURNING + verificación posterior con control positivo P8 10ª + rollback escrito). **Evidencia P8 10ª**: bloque 3 de verificación posterior devolvió `fix_ok=true` en las 10 filas. Origen audit: [`docs/auditorias/catalogo-actual-titulos-20261122.md`](docs/auditorias/catalogo-actual-titulos-20261122.md).

2. **[parcial · residuo abierto 2026-12-02] ANALYTICS-FUNNEL-TUTOR — prioridad alta · estimación residuo ~2h**
   Fase 1 aterrizada PR original `1b475bf` — instrumenta 7 de 10 eventos nuevos de la taxonomía GA4. **Residuo abierto**: 3 eventos pendientes de la lista completa en [`docs/analisis/funnel-contacto-tutor-detalle-20261122.md`](docs/analisis/funnel-contacto-tutor-detalle-20261122.md). PR separado, zero merge autónomo, GO explícito del PO post-smoke. **Gating de campañas**: sin los 3 restantes el gasto en ads es ciego al funnel bottom. **Orden PO 2026-12-02**: primer item post-Tiendas.

3. **[parcial · residuo abierto 2026-12-02] TUTOR-FUNNEL-PRE-CAMPAÑA — prioridad alta · estimación residuo ~1 día**
   2 fixes aterrizados: F-TR-13 (`1502f72` — botón reenviar confirmación email + cooldown 60s), F-TR-17 (`0892550` — preservar URL origen pre-registro). **Residuo abierto**: F-TR-10 + F-TR-12 (análisis fase 2 ya en `b71a88c` — 3 opciones por hallazgo) + los hallazgos restantes del Top 5 del audit [`docs/auditorias/signup-tutor-20261122.md`](docs/auditorias/signup-tutor-20261122.md). Decisión del auditor sobre consolidar en 1 PR vs dividir según cohesión. Zero merge autónomo. **Orden PO 2026-12-02**: tercer item post-Tiendas (después de EXPLORAR).

4. **~~EXPLORAR-PRE-CAMPAÑA~~** — **CERRADO 2026-11-24 PR #152 `b50efbc`**. Top 5 fixes de `/explorar` para tráfico pagado aterrizados. **Nueva señal para orden PO 2026-12-02** (segundo item post-Tiendas): el PO mencionó explícitamente EXPLORAR como segundo paso. Puede referirse a un segundo audit / expansión post-launch tras primera semana de campañas; levantar en el turno siguiente qué alcance tiene antes de arrancar. Si es "nada", saltar al item 3 TUTOR-FUNNEL residuo.

5. **~~EMAILS-EMOJI-POLICY~~** — **CERRADO 2026-11-24 PR #153 `7af4c75` + `9935098`**. Grep 2026-12-02 confirma cero emojis en `components/Emails/` (patrón `🎉|🐾|💬|🌟|⭐|🚀|🎊`). Regla ya extendida en `CLAUDE.md`. **Nueva señal para orden PO 2026-12-02** (cuarto item post-Tiendas): similar a EXPLORAR, puede referirse a una nueva pasada de audit emojis / símbolos; levantar alcance antes de arrancar.

### Aceptados sin fecha (full descripción en sección respectiva)

Los 5 ítems siguientes fueron aceptados al BACKLOG formal pero sin fecha de ejecución. Viven en su sección respectiva del archivo; esta tabla es puntero rápido desde la cola pre-campañas.

| Ítem | Prioridad | Gatillo / condición | Sección donde vive |
|------|-----------|---------------------|---------------------|
| **PROVEEDOR-FUNNEL-PRE-CAMPAÑA** | media | ≥50 proveedores activos | `## Deuda técnica / pulido` |
| **TIKTOK-FIRST-MOVER** | media | PO define cadencia realista de producción antes de activar | `## Producto > Post-launch — iniciativas grandes` |
| **FAST-RECOVERY-PROTOCOL-CODIFICADO** | media | No urgente — codificar cuando haya ventana | `## Deuda técnica / pulido` |
| **LIGHTHOUSE-REGRESION-WATCH** | baja | Post-launch, cuando tráfico justifique monitoreo automático | `## Infraestructura y CI` |
| **PO-DASHBOARD-INTERNO** | media | Revisable con primera semana de campañas activas | `## Herramientas admin — pre-campañas y post-campañas` |

---

## PEDIDOS DIRECTOS DEL PO

**Convención**: todo pedido explícito de Aldo (verbal en chat, en actas, en instrucciones de sprint) vive acá con su fecha de pedido, estado, y referencia técnica al ítem original en secciones más profundas del backlog. Esta sección se lee **PRIMERO** al armar cualquier menú de "¿con qué seguimos?" o alcance de sprint/sweep — ver también la práctica operativa nueva en `CLAUDE.md > Workflow`.

- **[abierto · pedido PO 2026-12-09 PM · maqueta artifact RECHAZADA · pasa a implementación en rama `home-movil-v2` con flag] HOME-MOVIL-V2 · Home móvil estilo Airbnb (replica estructura, no marca)** — prioridad: después de #288 (en merge) y antes de LANDING-PROVEEDORES. Reemplaza los ítems previos HOME-CARDS-MOVIL + CARDS-MOVIL-V2.

  **Alcance pedido** (verbatim resumido): buscador píldora arriba abriendo comuna+servicio · filtros píldora Todo/Perros/Gatos (preparado para Tiendas detrás de flag) · slider categorías cuadrados-redondeados con foto real + nombre (hasta 2 líneas, asoma siguiente) · filas de servicios "Nuevos en Pawnecta" + 1 por categoría (solo si ≥3 servicios activos) · card sin caja con corazón sobre foto + badge "Identidad verificada" + título 2 líneas + "Categoría · Comuna" + "Desde $X / unidad" + rating o "Nuevo" · ficha móvil foto a sangre (hoy franja blanca derecha a ~390 px) + migas una línea + "1/N" · botón flotante feedback no tapa contenido.

  **Feedback del PO 2026-12-09 PM sobre la maqueta artifact v2** (razones de rechazo):
  1. No muestra ninguna foto — todos los tiles y tarjetas eran color + ícono. El objetivo del rediseño es mostrar fotos.
  2. Usó naranjo en logo y botón "Contactar" — no es la paleta de Pawnecta.
  3. Datos inventados presentados como reales: notas y cantidad de reseñas ("4,8 · 12 reseñas"), proveedora "Ana Martínez" ficticia. Se había dicho "datos reales de prod".

  **Nuevo entregable (reemplaza la maqueta artifact)**:
  a. Rama `home-movil-v2` con home móvil implementado **sobre los componentes reales, paleta y tipografía reales**, detrás de un parámetro o flag para que no afecte nada en prod. Preview Vercel abrible desde celular.
  b. Las 7 fotos de categoría candidatas **descargadas, recortadas cuadradas y optimizadas dentro del repo** (con fuente y licencia en archivo de créditos). Las 3 sin foto (retratos / adiestramiento / funerarios), con ícono sobre color tenue.
  c. Las tarjetas con los **servicios reales de staging + sus fotos reales**. Reseñas reales: si no hay, "Nuevo".
  d. La ficha móvil corregida: foto a sangre, migas en una línea, contador de fotos.
  e. Capturas a 360 y 390 px adjuntas + link del preview en "Pendiente del PO".

  **Aprobado del alcance**: la estructura propuesta de la maqueta (píldora buscador, filtros, slider, 3 filas, tarjetas sin caja) **está aprobada como punto de partida**. Lo que queda por corregir es la ejecución (paleta, datos reales, fotos reales).

  **Data audit prod 2026-12-09 (vía MCP ro, 10 categorías activas, no 11 — levantar con PO)**: categorías con ≥3 servicios activos hoy = **paseos (9) + cuidado (6)**. Guardería 2 · Veterinario 2 · Retratos 1 · Traslado 1 · Adiestramiento 0 · Fotografía 0 · Peluquería 0 · Servicios funerarios 0. Fila "Nuevos en Pawnecta" viable (12 servicios activos en últimas 8 semanas). Las 8 categorías bajo umbral quedan sin fila propia hasta que crezcan.

- **[abierto · pedido PO 2026-12-08 · PENDIENTE GO TABLA DATOS + GO PREVIEW · artículo pre-escrito por PO] BLOG-GANAR-CUIDANDO · Publicar artículo "Cómo ganar dinero cuidando mascotas en Chile"** — prioridad: **después** de LANDING-PROVEEDORES y REGISTRO-CORTO. No interrumpe bloqueantes ni HOME-MOVIL-V2.

  **Alcance pedido**: publicar en `lib/blogData.ts` respetando reglas (banco gratuito o coverIcon, sin IA, sin emojis, tuteo) · reemplazar `[RANGO: ...]` con min/mediana/max por categoría+unidad de servicios activos reales · quitar categoría si <3 servicios · botón final a `/publica?src=blog` (o `/register?rol=proveedor&src=blog` si landing aún no existe) · enlazar a landings de categoría existentes + footer link al artículo · structured data si ya se usa en otros posts · preview antes de merge.

  **Tabla de rangos prod 2026-12-09 (vía MCP ro, solo servicios activos de proveedores aprobados no-ejemplo)**:
  | Categoría | Unidad | n | Min | Mediana | Max | Publicar |
  |-----------|--------|---|-----|---------|-----|----------|
  | paseos | por hora | 6 | $1.500 | $4.500 | $8.500 | ✅ |
  | paseos | por paseo | 2 | $8.000 | $9.000 | $10.000 | ❌ <3 |
  | cuidado | por noche | 4 | $8.000 | $9.000 | $25.000 | ✅ |
  | guarderia | por hora | 1 | — | — | — | ❌ <3 |
  | guarderia | por visita | 1 | — | — | — | ❌ <3 |
  | peluqueria | — | 0 | — | — | — | ❌ sin servicios |
  | adiestramiento | — | 0 | — | — | — | ❌ sin servicios |

  **Nota del auditor sobre criterio PO**: el artículo propone "paseos / por paseo" pero prod tiene mayoría "por hora" (6 vs 2). Recomendación: usar "por hora" en el bullet. Guardería, peluquería y adiestramiento quedan sin bullet (criterio del PO cumplido: quitar si <3).

- **[abierto · pedido PO 2026-12-09 PM · prioridad: DESPUÉS de HOME-MOVIL-V2 + REGISTRO-CORTO] FOTO-CALIDAD-AVISO · Avisar al proveedor cuando sube una foto muy chica o muy alargada** — motivado por smoke visual del PO al #288: subió foto chica + alargada al servicio funerario, la ficha quedó pixelada sin que nadie le avisara. No es defecto del sitio — es defecto del flujo de upload (silencio ante foto inservible).

  **Alcance propuesto** (verbatim del PO 2026-12-09):
  a. Al subir (servicio, galería y foto de perfil), validar dimensiones y proporción en el navegador.
  b. Foto bajo el mínimo recomendado (propón el número según lo que pide la ficha en escritorio; referencia **1200 px en el lado mayor**): aviso claro y dejar continuar.
  c. Foto inservible (propón umbral; referencia **menos de 400 px**): rechazar con mensaje que explique qué subir.
  d. Proporción muy distinta a la de la ficha: ofrecer recorte en el mismo paso.
  e. Texto de ayuda junto al botón de subir, en tuteo y sin emojis.
  f. En "Mejora tu ficha", un pendiente **suave** cuando la foto principal está bajo el mínimo.

  **Evidencia pedida**: comportamiento con fotos generadas por el spec (una buena, una chica, una alargada y una inservible).

  **Lectura de prod 2026-12-09 (vía MCP ro, antes de implementar)**: **21 servicios activos** (proveedores aprobados no-ejemplo), **100 % con ≥1 foto principal** (cero "sin foto"). Distribución: paseos 9, cuidado 6, guardería 2, veterinario 2, retratos 1, traslado 1. **Dimensión real de cada foto NO vive en BD** — vive en el binario de Supabase Storage. Para saber "cuántas están bajo 1200 px" hace falta un script client-side que fetchee cada URL + lea width/height del header de la imagen (p.ej. `probe-image-size`). Pendiente de agendar como paso previo al diseño del umbral — toma ~5 min de script + run. Se entrega antes de definir el umbral final.

  **Decisiones pendientes del PO antes de implementar**:
  - Confirmar umbrales (1200 px / 400 px) o ajustar tras ver el reporte real de las 21 fotos.
  - Confirmar si el aviso "bajo el mínimo" en "Mejora tu ficha" entra al cálculo de `perfil_completo` (hoy la recomendación es **soft**: aviso visible, cero penalización en el score).
  - Decidir si el recorte 1:1 / 4:3 forzado está dentro de alcance del sprint o queda como follow-up.

- **[abierto · pedido PO 2026-12-08 PM · PENDIENTE DECISIÓN PO · propuesta corta abajo] PERFIL-WEB-RRSS · Proveedor puede ingresar sitio web + Instagram + TikTok + Facebook + YouTube en su perfil; se muestran en perfil público + ficha del servicio con íconos + link** — todos opcionales. Prioridad PO: **después de LANDING-PROVEEDORES + REGISTRO-CORTO**, salvo instrucción contraria.

  **Propuesta corta (pendiente de GO del PO antes de implementar)** — basada en estado real verificado 2026-12-08 PM:

  **1. Dónde se editan + dónde se ven**:
  - **Editan**: `pages/proveedor/index.tsx` — **UI ya existe hoy en prod** ([líneas 235-242, 418-424](pages/proveedor/index.tsx#L235-L242), inputs + state setters + load desde BD). Validación client-side con `normalizeInstagram/Facebook/Tiktok/Youtube` ya aterrizada. Zero código nuevo requerido en edición.
  - **Ven — perfil público** `pages/proveedor/[id].tsx` líneas 440-497: **ya renderiza los 5 links** (Globe para web, Instagram, Facebook, Youtube de Lucide, TikTok como link de texto plano por falta de ícono). Solo falta mejorar TikTok (ver punto 4).
  - **Ven — ficha de servicio** `components/Servicio/ServiceDetailView.tsx`: **cero display hoy** → gap real. Agregar bloque idéntico al perfil público o, mejor, extraer componente compartido `<ProveedorRedesBar proveedor={...} />` usado por ambas superficies.

  **2. Modelo de datos — reutilizar lo existente**:
  - **Las 5 columnas YA EXISTEN** en `public.proveedores` prod (verificado via MCP ro 2026-12-08 PM): `sitio_web text`, `instagram text`, `facebook text`, `tiktok text`, `youtube text`. Cero `ALTER TABLE` necesario.
  - **`tienda_sitio_web`** es columna separada específica del perfil `tipo_perfil='tienda'` (Sprint Tiendas). No reutilizar — son semánticas distintas (la tienda tiene su propio bloque de "información de tienda" con sitio web + horario + dirección; el proveedor de servicios tiene su sitio web profesional general). Mantener las 2 columnas separadas; que un proveedor `tipo_perfil='tienda'` llene ambas si quiere mostrar sitio en los 2 contextos.
  - **`proveedores_publicos` ya expone los 5 campos** (verificado via `pg_get_viewdef` prod): las columnas están incluidas en el SELECT de la vista entre `mostrar_email` y `galeria`. **No requiere `CREATE OR REPLACE VIEW` ni P6.3b** — la vista ya está correcta. Zero DDL.

  **3. Validación — normalización ya implementada**:
  - **Input `type="text"`** (regla Pawnecta, no `type="url"`) — ya aplicado.
  - **Aceptar formatos múltiples** por campo + normalizar a URL canónica. Normalizers ya existen en `lib/validators.ts`:
    - `normalizeInstagram('@pawnecta' | 'pawnecta' | 'instagram.com/pawnecta' | 'https://www.instagram.com/pawnecta')` → URL canónica.
    - `normalizeFacebook`, `normalizeTiktok`, `normalizeYoutube` análogos.
  - **Whitelist de dominios por campo**: cada normalizer rechaza inputs que mencionan un dominio distinto al target (ej. `normalizeFacebook('https://instagram.com/x')` retorna null → error visible al proveedor).
  - **Sitio web genérico**: aceptar cualquier URL/dominio (sin whitelist). Si no empieza con `http`, prefijar `https://` al render (ya implementado en `pages/proveedor/[id].tsx:451`).

  **4. Íconos — Lucide no trae TikTok** (único gap de UI):
  - **Verificado 2026-12-08**: lucide-react actual del proyecto expone `Globe, Instagram, Facebook, Youtube, Twitter` pero NO `Tiktok` ni `TikTok` (verificado con `require('lucide-react')`). Esto ya se sabía — el display actual del perfil público lo compensa con "link de texto etiquetado en su lugar" (comentario inline en [pages/proveedor/[id].tsx:481-482](pages/proveedor/[id].tsx#L481-L482)).
  - **Opciones evaluadas**:
    - **(a)** SVG inline monocromático de TikTok (patrón oficial del proyecto cuando Lucide no cubre — ver ya usado en línea 446 para email con SVG inline en lugar de `MapPin`). **Zero dep nueva, consistente con regla "solo Lucide monocromáticos"**. Extraer a `components/Shared/TikTokIcon.tsx` con interfaz Lucide-compatible (`size`, `className`). Pathdata del logo oficial TikTok como SVG CC0.
    - **(b)** `simple-icons` package — 20KB + deps, trae 2000+ logos de marcas CC0. Excesivo para un solo ícono.
    - **(c)** Mantener TikTok como texto plano (status quo). No cumple el pedido del PO de "íconos con link".
  - **Recomendación**: opción (a). ~15 LoC de SVG inline. El resto de iconos (Globe para web, Instagram, Facebook, Youtube) siguen usando Lucide tal como hoy.

  **5. Barra "Mejora tu ficha"**:
  - Existe función `calcular_perfil_completo_proveedor(uuid)` + columna `perfil_completo boolean` que determina el badge. Verificar su lógica pre-implementación (no leí la def hoy para esta propuesta corta — 1 query previo al sprint).
  - **Recomendación**: agregar "Agrega tus redes sociales" como paso **opcional** (soft) en la barra — NO cuenta para `perfil_completo=true` (zero penalización por no tenerlas). Solo refuerzo visual tipo "¡Haz tu perfil aún mejor! Agrega Instagram/TikTok/...". Evita que proveedores sin presencia en redes se sientan penalizados.

  **Alcance estimado (post GO PO)**: ~3-4h código.
  - Componente `<TikTokIcon>` + registro en imports donde se usa (2 superficies).
  - Componente compartido `<ProveedorRedesBar proveedor={...} />` extraído del bloque actual de `[id].tsx:440-497` + integrado a `ServiceDetailView.tsx`.
  - Smoke manual: 1 proveedor con 5 campos llenos, verificar display en perfil + ficha, click en cada link abre en nueva pestaña.
  - Spec e2e nuevo `e2e/specs/perfil-rrss/display.spec.ts` (3 tests: proveedor con todos los campos → 5 links visibles; proveedor con solo instagram → 1 link; proveedor con 0 campos → bloque hidden).

  **Decisiones pendientes del PO antes de implementar**:
  - Validar que el alcance cubre tu intención (o si querés incluir también Twitter/X, LinkedIn, etc).
  - Confirmar que opción (a) SVG inline para TikTok está OK.
  - Confirmar prioridad vs LANDING-PROVEEDORES + REGISTRO-CORTO (hoy: después de ambos). Si querés moverlo antes, ok.
  - Confirmar si entra al paso "soft" de la barra "Mejora tu ficha".

- **[CERRADO 2026-12-08 PM · smoke end-to-end verificado en prod por PO] SMOKE-ORIGEN-REGISTROS-PROD · cerrado** — PO ejecutó registro real de proveedor en prod entrando por `/?src=prueba_po` y navegando hasta completar el wizard. Resultado verificado en BD prod: `src_interno='prueba_po'`, `utm_source=null` (no se usó URL con UTM — solo `src_interno`). Captura de atribución first-touch funciona end-to-end. Cuenta de prueba la borra el PO vía SQL (fuera del alcance del auditor).

- **[CERRADO 2026-12-08 PM · aplicado prod por PO · tag impl. ff606e5] ORIGEN-REGISTROS prod SQL aplicado** — 10 columnas (5 × `proveedores` + 5 × `usuarios_buscadores`) + 4 índices parciales + guard `proveedores_guard_fn` actualizado (utm_* + src_interno immutable post-signup). PR #307 mergeado fast-forward `fa4820e..ff606e5`. Pendiente: SMOKE-ORIGEN-REGISTROS-PROD arriba.

- **[CERRADO 2026-12-08 PM · aplicado prod por PO] RLS-HARDENING-SEARCH-PATH prod SQL aplicado** — 8 `ALTER FUNCTION ... SET search_path` prod (sintaxis sin comillas). Verificado auditor vía MCP prod-ro: 9/9 funciones (las 8 + admin_listar_proveedores ya correcta pre-sprint) con `proconfig=["search_path=public"]` o `["search_path=public, auth"]`. Cero funciones SECURITY DEFINER en `public.*` quedan sin search_path o con formato con comillas dobles (SELECT final `[]`). PR #306 push corregido como `590d650` listo para merge post CI verde — GO PO ya dado.

- **[asignado a doc Pendiente del PO · 2026-12-09 · espera GO del PO pre-envío] FIX-B-REACTIVACION criterio del correo "solo falta tu servicio"** — decisión del PO 2026-12-09 cerrada: criterio ≥14d + 0 servicios + sin filtro ingreso; sub-segmentar en 2 copys (A ingresó alguna vez / B nunca ingresó, add-on recuperación clave); excluir Eduardo Cano explícito; REVOKE registrar_proveedor **separado** (no al mismo bloque).
  - **Doc Pendiente del PO**: [docs/sprints/fix-b-296-envio-20261209.md](docs/sprints/fix-b-296-envio-20261209.md).
  - **Listado nominal 2026-12-09**: 14 destinatarios = 7 A (Jessica Caceres, Martina Zúñiga, Pedro Ruminot, Jorge Palominos, Juan Bou, Veronica Gonzalez, **Admin Pawnecta ← revisar antes de enviar**) + 7 B (Constanza Catrifil, Nicole Novion, Ignacia Mellado, Isidora Maciel, Francisca Orellana, Laura Criado, Fernanda Hamasaki).
  - **Pre-condición**: (1) #288 mergeada a prod · (2) PO confirma listas (en particular ¿excluir Admin Pawnecta?).
  - **Envío**: manual, `node scratchpad/fix-b-296-envio.mjs --dryRun` primero → `--send` con GO.

- **[asignado a doc Pendiente del PO · 2026-12-09 · espera GO del PO pre-apply] REVOKE-REGISTRAR-PROVEEDOR · `public.registrar_proveedor(...)` ejecutable por anon sin necesitarlo** — decisión PO 2026-12-09: SQL aparte del envío FIX-B, con P6.3, pendiente GO. **Doc Pendiente del PO**: [docs/sprints/revoke-registrar-proveedor-20261209.md](docs/sprints/revoke-registrar-proveedor-20261209.md). Signature exacta (11 args) + bloque SQL prod + rollback + smoke post-apply. Hallazgo P6.3b documentado: prod tiene `GRANT EXECUTE TO PUBLIC` (`=X/postgres`) que staging no tiene → el REVOKE prod cubre `PUBLIC + anon + authenticated`, el REVOKE staging solo `anon + authenticated`.
  - **`registrar_visita` descartado**: justificado anon (caller `lib/visitTracking.ts:60` es client-side desde navegador para visitantes anónimos). No tocar.

**Estados posibles**: `abierto` · `asignado a <sprint/sweep>` · `en curso <sha>` · `cerrado <fecha> <sha>`.

**Cláusula de fidelidad del estado (agregada 2026-08-18, tras 11ª instancia del meta-patrón P8 aplicada a la gestión)**: el estado de un ítem se actualiza **en el mismo commit que lo aterriza**, no después. Si un sprint aterriza un pedido del PO, el bloque `- [abierto/asignado/...] <ítem>` de esta sección se toca en ese mismo commit — mueve a `[cerrado <fecha> <sha>]` con el SHA que aterrizó + tag prod si ya lo tiene. Un estado que dice "abierto" mientras el efecto ya existe es exactamente el patrón P8 aplicado a la gestión: un reporte diverge del sistema real. Un ítem abierto en el BACKLOG cuando el código ya lo cubre puede gatillar reimplementación innecesaria, replanning fantasma, o (peor) ola completa planeada sobre premisa falsa — caso B1 2026-08-18 con B3 y notif-admin arrastrados igual.

**Verificación simétrica (agregada mismo día)**: antes de asignar un ítem de esta sección a un sprint, confirmar contra el código que sigue abierto. Grep exacto por el símbolo, endpoint, componente o feature que el ítem menciona — 5-30 segundos por ítem. Si el efecto ya existe, marcar `[cerrado]` con evidencia y saltar la reimplementación. La sección no reemplaza a la verificación: la ordena.

Historia de por qué existe esta sección: durante el ciclo de 2 semanas de trabajo (producto-1 + zonab-1 + producto-2 + prelaunch-1 + auditoría + sweep #1), un pedido textual del PO del 31-jul quedó enterrado en la sección técnica de deuda P3 y no llegó a ejecutarse pese a 4 sprints + auditoría + sweep intermedios. La sección es el fix estructural para que eso no vuelva a pasar — pedidos del PO son prioridad por defecto sobre deuda técnica equivalente. La cláusula + verificación simétrica de arriba se agregaron tras la auditoría del 2026-08-18 que reveló 10 ítems adicionales con estado obsoleto (además de B1) — la sección al tope no sirve si sus estados mienten.

- **[abierto · PR #311 vivo SIN GO · copy nuevo + diseño pedido PO 2026-12-09 PM] LANDING-PROVEEDORES · reescritura de `/publica` como landing de venta** — PR #311 (`publica-1`) hoy tiene hero + 4 beneficios + 3 pasos. El PO rechazó la versión actual: "poco vendedora, no destaca que es gratis ni lo que el proveedor recibe". Copy nuevo completo + diseño de página de venta cálida entregado en el mismo turno.

  **Copy del PO (verbatim)**:
  - **Hero** · H1: "Consigue más clientes para tu servicio de mascotas. Gratis." · Bajada: "Publica tu servicio en minutos y recibe solicitudes de tutores de tu comuna. Sin costo de inscripción y sin comisión: lo que cobras es tuyo." · Botón: "Publicar mi servicio gratis" · Franja: "Gratis · Sin comisión · Publicas en minutos" · Imagen: captura real del panel del proveedor (agenda/estadísticas) o de una ficha real, no ilustración genérica.
  - **6 beneficios** (ícono Lucide + copy): (1) Clientes sin pagar publicidad (2) Agenda incluida (3) Chat con tus clientes (4) Estadísticas de tu ficha (5) Reseñas que te recomiendan (6) Perfil propio para compartir.
  - **Cómo funciona**: mantener los 3 pasos (te registras / publicas / recibes), cada uno con **captura real** pequeña.
  - **FAQ 4**: ¿gratis? / ¿cómo pagan? / ¿qué necesito? / ¿más de un servicio?
  - **Cierre**: "Tu próximo cliente ya está buscando. Publica gratis hoy." + mismo botón.

  **Diseño de venta (verbatim PO)**: hero con foto real grande (persona + mascota en situación de trabajo) + texto encima o al lado · 2-3 fotos intercaladas en la página de servicios distintos · capturas reales del producto en los beneficios (agenda/chat/estadísticas) desde cuenta QA staging sin PII · fotos banco gratuito con licencia (o proveedores con permiso escrito), sin IA, preferible persona no frontal, optimizadas, con alt, sin CLS, archivo de créditos · **2 candidatas por foto** antes de fijar · jerarquía tipográfica marcada (H1 grande, "Gratis" en color, bajada mediana, cuerpo cómodo móvil; propón escala móvil + escritorio) · secciones alternadas foto/texto con respiro, no grilla de tarjetas · botón principal grande color fuerte paleta, estado hover/active, repetido al final de cada sección, fijo abajo en móvil · franja confianza bajo hero (3 datos: Gratis · Sin comisión · Publicas en minutos).

  **Iterable rápido (verbatim PO)**:
  - Todo el contenido (textos + fotos + orden de secciones) en 1 archivo de configuración.
  - Estilos clave (tamaños título, color/forma botón, espaciados) como variables en 1 solo lugar.
  - PO va a pedir ajustes de fuentes/tamaños/botones → debe poder cambiarse en minutos sin tocar estructura.
  - Entregar **2 variantes del hero** para elegir (foto de fondo con texto encima vs foto a un lado con texto al otro).

  **Reglas (verbatim PO)**:
  1. Antes de publicar cada beneficio, **verificar que la función existe y funciona hoy en prod** (chat, agenda por hora y por noche, recordatorio, estadísticas de visitas y contactos, reseñas, link para compartir, sello). Si alguna no está disponible para todos los proveedores → avisar + no prometerla.
  2. No escribir "gratis para siempre". Sin testimonios ni cifras inventadas. Contador de profesionales sigue oculto.
  3. Botón fijo abajo en móvil. Todos los botones llevan al registro de proveedor conservando `src` y utm.
  4. Evento del pixel al tocar el botón, **solo con consentimiento**.
  5. Preview en "Pendiente del PO", capturas 390 px + escritorio.

  **Evidencia pedida**: preview abrible desde celular + capturas 390 px + capturas 1440 px + **Lighthouse móvil** de la página. A "Pendiente del PO".

  **Pre-análisis auditor — verificación de los 6 beneficios (vive en prod HOY para todos los proveedores aprobados)**:
  1. "Clientes sin pagar publicidad" → OK (RPC `buscar_servicios` + landings categoría + /explorar). ✅
  2. "Agenda incluida (hora + noche + recordatorio)" → F1 (slots por hora) EN PROD + F2 (estadía por noche) EN PROD + cron recordatorio 24h EN PROD. ✅
  3. "Chat con tus clientes" → `conversations` + `messages` EN PROD. ✅
  4. "Estadísticas de tu ficha (visitas + contactos)" → verificar que esté habilitado para TODOS los proveedores aprobados (el panel hoy muestra métricas en dashboard proveedor). ✅ hoy, verificar antes de publicar landing.
  5. "Reseñas que te recomiendan" → `evaluaciones` EN PROD con flow tutor post-servicio. ✅
  6. "Perfil propio para compartir + sello Identidad verificada" → `/proveedor/[id]` EN PROD. Sello `verificacion_estado='aprobado'` activo. ✅

  **Estado del PR #311**: push de contador oculto (`5e2ebd1`) aterrizado. La reescritura completa vuelve a aterrizar sobre `publica-1` en commits separados.

  **Propuesta previa 2026-12-07** en [docs/sprints/landing-proveedores-propuesta-20261207.md](docs/sprints/landing-proveedores-propuesta-20261207.md) queda SUPERADA por este pedido nuevo del 2026-12-09 PM.

- **[CERRADO 2026-11-10 · resuelto por watchdog fix #85 · ventana observación 5 días cero usuarios reales desconocidos] CUE-1 · Estado 2026-11-10 (prevalece sobre estados 2026-11-05 y 2026-09-25)**
  - **Sweep final de la ventana jueves 2026-11-05 15:40 CLT (deploy `72afefb`) → martes 2026-11-10**: 6 events `JAVASCRIPT-NEXTJS-7` (user_context_stuck) **todos `(no user)` anónimos** (navegación crawler/público) + 0 events `JAVASCRIPT-NEXTJS-5` (hydrate_exhausted). Buckets: 0 PO (aff2a90d/0c2ab509), 0 E2E, **0 usuarios reales desconocidos**. Método validado con positivo conocido (ventana 2026-11-03 → 2026-11-04 devuelve 6 events con `aada8faa` y otros — el 0 es real, no ausencia de medición).
  - **Comparación vs. pre-fix**: durante el viaje PO (29-09 al 05-11) aparecieron 145 events NEXTJS-7 con 7 user.id distintos no-PO (`aada8faa`, `d612fac9`, `b5dc839f`, `565a6dc4`, `8fa5c3ad`, `c2973368`, `b1385d98`) — todos atribuidos al stale closure del watchdog. Post-watchdog fix, cero reaparecieron.
  - **Clasificación formal**: **CONVIENE** (no bloquea el 18-11). Ítem `[cue-1-mobile-toast]` sigue abierto post-lanzamiento (toast UX al caer a `hydrationState=degraded` post-hydrate exhausted).
  - **Disparador para reabrir**: cualquier evento `hydrate_exhausted` o `user_context_stuck` con `user.id` distinto del PO (`aff2a90d`, `0c2ab509`) o de cuentas E2E (`E2E_STAGING_*`), post-merge vis-bypass.
  - Diagnóstico completo con datos en [docs/sprints/cue-1-fix.md](docs/sprints/cue-1-fix.md) y [docs/sprints/sentry-boundary.md](docs/sprints/sentry-boundary.md).

- **[abierto · POST-LANZAMIENTO · observación · PO 2026-11-10 (ampliado 2026-11-10 tarde con señal cold start CI)] CUE-1-ANON · Los 6 events `JAVASCRIPT-NEXTJS-7` sin `user.id` siguen apareciendo en navegación anónima** — en el sweep final de CUE-1 (ventana jueves 2026-11-05 15:40 → martes 2026-11-10), los 6 events `user_context_stuck` observados son todos `(no user)` — navegación sin sesión. Dos hipótesis a verificar post-launch: (a) crawlers / bots (Googlebot, Bingbot, preview social, SEO scrapers) que el filtro de `lib/sentryScrub.ts:81-82` (`BOT_UA_RE`) no detecta porque usan UAs no-canónicos, (b) caso real del watchdog del UserContext cuando hidrata sin sesión activa y el patrón `user_context_stuck` se dispara aunque el `signUp/signIn` nunca ocurra. Acción post-launch: cruzar los 6 events con `tags.browser.name`, `tags.os.name`, `tags.url` y `request.headers['user-agent']` para identificar. Si son bots → expandir `BOT_UA_RE`. Si es el watchdog → refinar el condicional del watchdog para skip cuando hay cero sesión. Estimación ~30 min diagnóstico + eventual fix chico. Cero bloqueo del lanzamiento. Trigger: cualquier aumento >3× del rate actual (6 events / 5 días = ~1 event/día) sin cambio en condiciones de bots.
  - **Señal nueva 2026-11-10 (durante cola Tramo 3)**: el CI de PR #84 (`del-cuenta-docs`, docs-only, cero código productivo) falló en los specs `cue-1-fix/a1-lock-sub-experiments.spec.ts` A1.c + A1.e con **1 warn del watchdog recibido** (Expected 0, Received 1) durante hydrate + reactivación tab oculta 90s. Los mismos specs pasaron minutos antes en #87, #92 y vis-bypass. Diagnóstico: cold start del preview Vercel + latencia Supabase staging primera corrida → hydrate tardó más que el umbral del watchdog → 1 warn → tests fallaron. Artifacts: page snapshot muestra app hidratada OK al final (sesión Admin Proveedor visible en header), el warn es transitorio. **Implicación para CUE-1-ANON**: si cold start en CI dispara 1 warn, un usuario real en red lenta o preview frío puede disparar el mismo warn. Esto sugiere que la hipótesis (b) del ítem (watchdog sin sesión con latencia alta) puede extenderse a (c) watchdog con sesión activa pero hydrate lento por cold start / red lenta. Agregar al diagnóstico post-launch: cruzar también events `user_context_stuck` con sesión activa (`user.id` != null) y breadcrumbs de latencia Supabase durante hydrate. Fix potencial: elevar el umbral del watchdog o esperar a que el hydrate complete antes del warn si el `sessionReady` está en false pero el `hydrating` sigue activo.

- **[HISTÓRICO · resuelto en entry superior CERRADO 2026-11-10] CUE-1 · Estado 2026-11-05 (prevalece sobre estado 2026-09-25)**
  - **Hallazgo Tramo 3**: barrido Sentry ventana viaje (2026-09-29 → 2026-11-05) vía `sentry-trip-sweep.ts` arrojó 145 events de `JAVASCRIPT-NEXTJS-7` (`user_context_stuck`) con **7 `user.id` distintos ninguno coincide con el PO** (`aff2a90d`, `0c2ab509`) ni con cuentas E2E. Users observados: `aada8faa`, `d612fac9`, `b5dc839f`, `565a6dc4`, `8fa5c3ad`, `c2973368`, `b1385d98`. Múltiples dispositivos (Edge Windows, Chrome Mobile Android, Samsung Internet, Mobile Safari iOS, Chrome Mobile iOS), rutas variadas (/, /proveedor, /explorar, /servicio/*, /register, /reset-password, /security-logout, /email-confirmado, /blog, /privacidad).
  - **Disparador P11 cumplido para reabrir**. Indeterminado si son (a) ruido residual del stale closure (el fix vive en PR #85 sin merge por congelamiento) o (b) cuelgue real afectando a usuarios distintos del PO. Decisión solo posible tras merge #85 + ventana de observación 48-72 h con `Sentry.setUser({id})` activo desde PR #82.
  - Estado a) y b) del ítem original 2026-09-25 (fix watchdog + hydrate exhausted dispositivo Android PO): preservados como diagnóstico histórico. Ver `docs/sprints/cue-1-fix.md`.
  - **Plan**: merge #85 viernes 2026-11-06 tras QA PO + ventana observación 48-72 h con reporte diario al PO sobre events `user_context_stuck` / `hydrate_exhausted` agrupados por `user.id` excluyendo conocidos.
  - **Corte si la observación destapa bug real**: DEL-CUENTA-LEY código pasa a semana 19-30 noviembre (post-launch, dentro del plazo legal diciembre 2026) + se ganan 3 días hábiles para investigar CUE-1.
  - Ítem `[cue-1-mobile-toast]` sigue **CONVIENE post-lanzamiento**.
  - **a)** Issue Sentry `JAVASCRIPT-NEXTJS-7` (`user_context_stuck`, 39 events) = **stale closure del watchdog**, todos del PO en desktop. Fix aterrizado en PR #85 rama `cue-1-fix` (useRef en el efecto del watchdog + P8 doble dirección — sub-corolario del corolario P8 5ª); merge sábado 2026-09-27 tras QA post-deploy (2 tabs + logout + confirmar cero events nuevos).
  - **b)** Issues Sentry `JAVASCRIPT-NEXTJS-5` (`[UserContext] hydrate exhausted`, 4 events) + `JAVASCRIPT-NEXTJS-8` (`login_role_lookup_failed`, 1 event) = **dispositivo Android del PO con Failed to fetch intermitente hacia supabase.co**. Un solo `user.id` (`0c2ab509…`, verificado 2026-09-25 = cuenta del PO), 2 sesiones aisladas (08-sep 5m40s + 21-sep 29s), Chrome Mobile 151/152 sobre Android 15, breadcrumbs muestran `TypeError: Failed to fetch (ouezpeeiwjwawauidrqq.supabase.co)` en 4 intentos consecutivos del hydrate → UserContext cae a `degraded` correctamente. **[causa probable: filtro DNS/bloqueador del dispositivo / causa no determinada]** (pendiente del PO confirmar `[Mi teléfono tiene / no tiene DNS privado o bloqueador: ___]`).
  - **c)** Usuarios reales afectados en 28 días de monitoreo (15-sep → 25-sep, `Sentry.setUser({id})` activo desde #82): **cero**. Los únicos 2 `user.id` distintos que aparecen en el proyecto son ambos del PO (Desktop `aff2a90d…` en -7 watchdog + Android `0c2ab509…` en -5/-8 hydrate).
  - **d)** El cuelgue reportado por el PO en agosto 2026 no tiene evidencia registrada en Sentry — anterior al kickoff del sprint prelaunch CUE-1 (2026-09-15).
  - **Clasificación**: **[CONVIENE si hay bloqueador confirmado / se mantiene en observación 29-09 a 27-10 si no]** (pendiente del PO tras completar el placeholder de la entrada b).
  - **Disparador para reabrir**: cualquier evento de `hydrate_exhausted` o de `user_context_stuck` con `user.id` distinto del PO (`aff2a90d…`, `0c2ab509…`) o distinto de cuentas de prueba conocidas (`E2E_STAGING_*` en Camila).
  - **F1 + F2 (AbortController + fallback determinístico)**: **archivados como "no aplican"** — la causa real es `Failed to fetch`, que ya se resuelve con error del fetch y ya dispara los 4 reintentos del hydrate; AbortController + fallback no habrían cambiado el path ni el user experience. La necesidad estructural que motivó F1+F2 no existió — era interpretación errónea del ruido del watchdog stale closure.
  - **[cue-1-mobile-toast]** — **CONVIENE post-lanzamiento**: cuando UserContext cae a `hydrationState=degraded` post-hydrate exhausted, surface toast al user con copy "Tuvimos problemas conectando con nuestro servicio. Algunas funciones pueden fallar." + action "Recargar". UX de degrade explícito — hoy el user queda con dashboard vacío sin explicación. Sprint chico ~30 min.
  - Diagnóstico completo con datos en [docs/sprints/cue-1-fix.md](docs/sprints/cue-1-fix.md) y [docs/sprints/sentry-boundary.md](docs/sprints/sentry-boundary.md).

- **[EN CURSO 2026-09-23 · sprint J-4 · rama `f2-reservas-clean`] F2-RESERVAS-CLEANUP · Fixtures F2-3/cron acumulaban 373 reservas + 263 servicios huérfanos en Camila por RLS FOR DELETE ausente en `agendamientos`** — descubierto en fail CI PR #82 (spec S6 `s6-cancelacion-dentro-ventana` toast "Cancelación enviada" no visible; PO Opción 3 pausa + sprint dedicado). Root cause verificado 2026-09-23 vía `mcp__supabase-staging-rw` `pg_policies`: `agendamientos` solo tiene INSERT/SELECT/UPDATE, cero `FOR DELETE`. Consecuencia: `borrarServicioResiliente` con JWT proveedor hacía `DELETE agendamientos WHERE servicio_id=X` que devolvía `{data:[], error:null}` silente (semántica RLS: 0 filas afectadas cero error visible) → residuos vivos → FK `agendamientos_servicio_id_fkey` bloqueaba DELETE servicio padre → 413 reservas Camila acumuladas + 263 servicios F2-3 huérfanos. Fix estructural: helper nuevo `e2e/fixtures/supabaseAdmin.ts` (cliente service_role gated a staging con guards análogos a `signupLink.ts` — STAGING_PROJECT_REF + prefix `sb_secret_`) + 13 call sites actualizados (8 specs F2-3 + 4 afterAll f2-recordatorios-cron + cleanupHuerfanosF23 en 6 beforeAll) usan `getSupabaseAdmin()` para el DELETE. INSERT sigue con JWT tutor/proveedor (auth path real, valida RLS INSERT). Limpieza única staging 2026-09-23 con predicado exacto: pass 1 = 342 agendamientos por tag (e2e-fixture, e2e-fixture-F1, `[TEST-cron-*]`) + 149 notifs asociadas; pass 2 = 31 extra por `servicio_id IN huerfanos-F2-3` (cubre flow S3 real donde `tutor_nombre` es el nombre real de Camila del `usuarios_buscadores`, sin tag distintivo — hallazgo del propio diagnóstico) + 263 servicios F2-3 borrados. Snapshot pre/post: Camila 413→40 reservas reales, Aldo 5→5 intacto, unread_camila 0, unread_aldo 0. Ver reporte espejo en [docs/sprints/bloque-j-4.md](docs/sprints/bloque-j-4.md).

- **[EN CURSO 2026-09-22 · sprint J-4 · rama `cue-1-sentry-user`] CUE-1-SENTRY-USER · `Sentry.setUser({ id })` en UserContext post-hidratación (solo id, sin PII)** — descubierto durante diagnóstico CUE-1 vía `scripts/sentry-query-cue1.ts`: **userCount=0 en el issue completo** (32 events); cero `Sentry.setUser` en el codebase (grep confirmatorio). Consecuencia: los 8 events de Pixel 9 y los 7 de /proveedor NO son atribuibles a un user real específico — imposible cruzar "¿Pixel 9 = Eduardo?" desde los datos capturados. Fix aterrizado en 3 líneas de `contexts/UserContext.tsx`: (a) L342 post `setUser(session.user)` → `Sentry.setUser({ id: session.user.id })` (solo id, sin email/username/name por diseño); (b) L326 en path `session=null` de `hydrateFromSession` → `Sentry.setUser(null)`; (c) L914 en `softReset` (logout voluntario) → `Sentry.setUser(null)` (cinturón: el `hydrateFromSession(null)` subsecuente también resetea). PR chico independiente de cue-1-fix por decisión PO 2026-09-22 (razón: durante el viaje siguen llegando eventos; sin id no hay cruce al volver). QA del PO: verificar en Sentry que un evento nuevo trae `user.id` y ningún otro campo. Ver [ley-datos] DEL-CUENTA-LEY: al borrar una cuenta, los eventos Sentry históricos con ese id quedan como dato a evaluar por LEY (retention Sentry vs derecho al olvido).

- **[PLAN DE LANZAMIENTO — Tramo 3 kickoff PO 2026-11-05, ampliación 2026-11-10] Lanzamiento miércoles 2026-11-18 (respaldo miércoles 2026-11-25), freeze pre-launch martes 2026-11-17 16:00 CLT** — fecha original 2026-11-11 (martes) movida a 2026-11-18 (miércoles) por alcance realista post-regreso del PO. Congelamiento de prod respetado al 100% durante el viaje (cero commit a main entre 2026-09-24 y 2026-11-05). **Deploy #85 ejecutado jueves 2026-11-05 ~15:40 CLT** (SHA `72afefb`, tag `cue-1-prod-20261106`). Alcance críticos 2026-11-18: merge `vis-bypass` → cola secuencial #92→#87→#84→#77, SQL RPC-C lote 3 (PO ejecuta), parche observabilidad "Error: Rejected", smokes golden path proveedor+tutor+admin, Lighthouse + DMARC pre-freeze. Objetivo (si alcanza): SHARE-PROV + fixes bloqueantes Lighthouse + bypass spec `visits-doble/idempotencia-24h.spec.ts` (hallazgo colateral vis-bypass). **Actualización PO 2026-11-10**: DEL-CUENTA-LEY código sale del scope de lanzamiento y pasa a semana 19-30 noviembre junto con CARNET-RETENCION, dentro del plazo legal de la Ley 21.719 (vigencia diciembre 2026). El PR #84 `del-cuenta-docs` igual se mergea en la cola Tramo 3 para aterrizar descubrimiento técnico + copy + reglas A/B. Post-lanzamiento: DEL-CUENTA-LEY código + CARNET-RETENCION + BUTTON-UNIF código + AUTH-LINK-PROPIO + #86 supajs-upgrade + SENTRY-TOAST. Supabase Pro + backup verificado activo desde fin de semana 07-08 (precondición cumplida). Plan día a día completo en [docs/sprints/plan-lanzamiento-nov-2026.md](docs/sprints/plan-lanzamiento-nov-2026.md).

- **[abierto — POST-LANZAMIENTO semana 19-30 noviembre, alcance definido PO Tramo 3 kickoff 2026-11-05] CARNET-RETENCION · Minimización de carnet de identidad (RUT + foto) post-aprobación + cron de limpieza selectiva** — sale del scope del lanzamiento miércoles 2026-11-18 para no pelear tiempo con DEL-CUENTA-LEY código. Alcance completo definido en [docs/sprints/del-cuenta-ley.md §5](docs/sprints/del-cuenta-ley.md). Dos piezas: (a) fix en `components/Admin/ProveedorApprovalList.tsx:197-198` para borrar `foto_carnet` + `foto_carnet_dorso` del Storage al aprobar al proveedor (verificación exitosa cumplió su propósito, dato más sensible del sistema); (b) cron diario `pages/api/cron/limpiar-carnets-viejos.ts`. **Decisión PO Tramo 3 2026-11-05 sobre el cron**: borra únicamente registros con `verificacion_estado IN ('rechazado','sin_enviar')` y antigüedad > 15 días (ajuste PO 2026-11-10: 30 → 15 por minimización del dato más sensible del sistema). Para `verificacion_estado='pendiente'` con antigüedad > 15 días el cron **notifica al admin** en vez de borrar — evita que se pierda un carnet en revisión pendiente por omisión admin. Limpieza única prod con bloque SQL ya escrito en §5.2 (verificación previa → paths Storage → DELETE binarios + UPDATE NULL → verificación posterior).
  - **Tramo 1 (hasta 2026-09-28, PO en Chile)**: PO responde DEL-CUENTA-LEY (10 preguntas), decide botones con informe J-2, aprueba alcance SHARE-PROV. Auditor: J-4 con orden **F2-3-CLEANUP → BELL-150 → cue-1 (P8 forzado) → conviene → resto**. **cue-1 es reporte prioritario** (decide si sigue monitoreado o pasa a BLOQUEA). Entregable 2026-09-28: estado J-4 + resultado cue-1 + lista de PRs abiertos durante viaje + dependencias.
  - **Tramo 2 (2026-09-29 al 2026-10-27, viaje del PO)**: **CONGELAMIENTO DE PROD**. Cero merge a `main` sin OK explícito PO por chat en el turno vigente. Trabajo en ramas con preview Vercel + checks verdes; PRs quedan abiertos con acta. Orden: J-4 (si queda algo) → DEL-CUENTA-LEY → AUTH-LINK-PROPIO → sprint visual de botones → SHARE-PROV. Kickoff en `docs/sprints/` por cada uno **antes de partir**. Regla: PR desactualizado → rebase en orden; nada de merges cruzados. Única excepción al congelamiento: hotfix por incidente real en prod detectado por Sentry, y solo con OK explícito PO por chat.
  - **Tramo 3 (desde 2026-10-28, regreso PO)**: merges en orden con QA del PO por cada uno. Pendientes operativos: SQL prod (RPC-C lote 3 tras vistas-doble), Supabase Pro, Lighthouse, CARTO, teléfono Eduardo, reactivar 5 proveedoras, cuenta vieja Nicole, smokes completos, DMARC-2 si corresponde. Lanzamiento martes 2026-11-11 (respaldo 2026-11-18).

- **[CERRADO 2026-09-22 · sprint J-4 BELL-150 · PR #80 · merge commit `5eb1e75`] BELL-150 · Bell muestra 0 filas con >150 unread (fragilidad bajo carga) + baseline prod verificada** — diagnóstico BELL-150 midió top 5 unread en prod vía `supabase-prod-ro` (verificado 2026-09-22): max 7 unread por user (`b1000006` = 7, `aff2a90d` = 7, `b1000004` = 4, `b1000002` = 3, `b1000007` = 3). Cero exposición al bug en prod hoy — el fenómeno ocurre solo en staging por acumulación de tests + config amplia del bell sin `.limit()`. Root cause técnico del "0 filas": `fetchNotifications` en [components/Shared/NotificationBell.tsx:229](components/Shared/NotificationBell.tsx#L229) hacía batch REF_TIPOS con `.in('id', <N ids>)` sobre TODAS las unread; con 160 UUIDs la URL ronda 6-7 KB, cerca del 8 KB de nginx/Postgrest → 414 URI Too Long ocasional. Sin try/catch, `Promise.all` rechazaba → `setLoadingNotifs(false)` nunca corría → panel indefinidamente en "Cargando notificaciones..." → test asserta 0 filas tras timeout 15s. Fix 3 piezas: (a) `.limit(50)` en la query unread render + query COUNT HEAD separada para el badge (bell muestra top 50 más recientes, badge sigue mostrando total real); (b) try/catch/finally en fetchNotifications garantiza `setLoadingNotifs(false)` en cualquier path; (c) test T4 stress con user dedicado efímero (`bell-150-stress-<ts>@pawnecta-test.example` creado + destruido en cada corrida — nunca Aldo/Camila) que INSERT 200 notifs vía service_role + asserta 5 propiedades de la lógica del fix (COUNT=200, limit=50, limit read=10, combined=60, todas del stress_tag). T1/T2 mantienen assertion `visibles = min(unread, 50) + min(read, 10)` que en caso normal (<50 unread) verifica coincidencia badge/lista.

- **[EN CURSO 2026-11-18 · sprint `nav-mensajes` · PR #118] NAV-MENSAJES · Acceso a "Mensajes" en el desplegable bajo el nombre, para tutor y proveedor** — hook `useUnreadMessagesCount` nuevo + entrada al tope del dropdown + spec P8 (anónimo / tutor / proveedor / rol dual 1 vez / badge con unread real) + borrado `UnreadBadge` (huérfano con bug legacy, cero callers productivos). Filter `client_id OR sitter_id` RLS-correcto desde el minuto cero. Hook single-mount en Header (único mount en `_app.tsx`) → desktop + mobile menu comparten count, cero duplicación de Realtime channel. Admin puro sin unread: no se muestra (gate `hasSeekerProfile || isProveedor || count > 0`).

- **[abierto · POST-LANZAMIENTO · decisión PO 2026-11-19 smoke post-#119] CHAT-NOMBRE-LINK · El nombre del proveedor en el chat (lista + encabezado del hilo) enlaza al perfil `/proveedor/[id]`** — pedido del PO como siguiente iteración una vez cerrado PII-CHAT-NOMBRE. Hoy el nombre del proveedor en `/mensajes` (lista de conversaciones + header del thread) es texto plano; la propuesta es envolverlo en `<Link href="/proveedor/<id>">...</Link>` para que el tutor pueda ir al perfil sin salir del chat. Dirección inversa (proveedor hace click sobre nombre del tutor → ir a dónde) queda en pausa: el tutor no tiene perfil público. Pre-requisito: cierre PII-CHAT-NOMBRE (si cambia el shape del nombre a "Nombre I.", el link igual queda sobre el id del proveedor). Estimación: ~30 min código + a11y check sobre focus-ring del link dentro del list item.

- **[abierto · POST-LANZAMIENTO · decisión PO 2026-11-17 sprint nav-mensajes diagnóstico] CHAT-SITTER-PROVEEDOR-UNIFICAR · Unificar `conversations.sitter_id` + `conversations.proveedor_auth_id` en una sola columna NOT NULL** — descubierto durante diagnóstico pre-flight de NAV-MENSAJES (sprint `nav-mensajes`, 2026-11-17): las dos columnas duplican el auth.users.id del proveedor en una conversación. Flujo actual "Contactar" ([components/Servicio/ServiceDetailView.tsx:441-446](components/Servicio/ServiceDetailView.tsx#L441-L446)) llena ambas con el mismo valor; la RLS policy usa `sitter_id` (`auth.uid() = client_id OR auth.uid() = sitter_id`); `ConversationList` filtra por `sitter_id`; `UnreadBadge` filtraba por `proveedor_auth_id` (buggy, borrado en sprint nav-mensajes); el cron `pages/api/cron/recordatorio-mensajes.ts` pivota en `proveedor_auth_id`. En prod hay 2 conv legacy (2026-01-07, 2026-02-03) con `proveedor_auth_id=NULL` + `sitter_id` NOT NULL — ambas cuentas del PO, backfill planeado para sábado 21-11 en la sesión SQL de PII-VIEW-TIGHT. Fix estructural (post-launch): (a) `UPDATE conversations SET proveedor_auth_id = sitter_id WHERE proveedor_auth_id IS NULL` (idempotente); (b) `ALTER TABLE conversations ALTER COLUMN proveedor_auth_id SET NOT NULL`; (c) decidir cuál mantener — recomendación: conservar `sitter_id` (RLS-nativa, consistente con `ConversationList`), migrar el cron + onboarding + flujo "Contactar" a leer `sitter_id`, eventualmente `DROP COLUMN proveedor_auth_id`. Estimación: 3-4h código + migration + QA. Sprint propio post-lanzamiento.

- **[abierto · POST-LANZAMIENTO · PRIMERA SEMANA · decisión PO 2026-11-17 smoke prod pre-launch] SOLICITUDES-BADGE · Reserva nueva aparece en Solicitudes sin contador ni notificación** — smoke prod 2026-11-17: tutor hace reserva nueva, aparece en `/proveedor` tab Solicitudes correctamente, pero sin contador en el tab ni notificación bell dedicada al proveedor. El proveedor se entera solo por email (`AgendamientoProveedorEmail`). Fix: agregar (a) badge numérico en tab "Solicitudes" del dashboard proveedor con count de `estado='pendiente'`; (b) entrada en bell notifications del proveedor cuando se crea una reserva nueva (tipo `reserva_nueva` o similar). Ver [pages/proveedor/index.tsx](pages/proveedor/index.tsx) + [components/Shared/NotificationBell.tsx](components/Shared/NotificationBell.tsx). Estimación ~2-3h código + migration ref_tipos si el tipo de notif no existe. Pre-requisito: lanzamiento 2026-11-18 estable.

- **[abierto · POST-LANZAMIENTO · decisión PO 2026-11-17 smoke prod pre-launch] RESERVA-MAIL-NOMBRE · Correo de reserva al proveedor muestra nombre completo del tutor — decidir si corresponde o va "Nombre I." + saludo al tutor usa nombre completo** — smoke prod 2026-11-17: `AgendamientoProveedorEmail` incluye nombre + apellido completo del tutor en el asunto y cuerpo (ej. "Allison Morel te solicitó..."). Diferencia con los flows de PII cerrados en Fase 1 (`pii-nombre-publico`): los emails son comunicación privada entre partes de una transacción (tutor ↔ proveedor), lo que podría justificar el nombre completo para que el proveedor identifique correctamente al tutor. Decisión producto PO: (a) mantener nombre completo porque es contexto necesario de la operación; (b) migrar a "Nombre I." (consistente con las superficies públicas de Fase 1); (c) opt-in del tutor al momento de reservar. Afecta: subject + cuerpo de `AgendamientoProveedorEmail`, `ReservaConfirmadaProveedorEmail`, `CancelacionTutorProveedorEmail`, `AgendamientoTutorEmail` (si inverso aplica). **Enmienda PO 2026-11-17 post-smoke prod deploy #116**: el saludo al tutor en los correos de reserva usa el nombre completo (ej. "Hola Allison Mendel Ruminot") — debería ser solo el **nombre de pila** ("Hola Allison,"). Fix separado de la decisión producto de arriba: independiente de si el apellido se muestra al proveedor en el asunto/cuerpo del lado del proveedor, el **saludo al tutor desde su propio correo** siempre debería ser nombre de pila por naturalidad conversacional (nadie se saluda a sí mismo con nombre + 2 apellidos). Afecta: línea del greeting en `AgendamientoTutorEmail`, `ReservaConfirmadaTutorEmail`, `CancelacionTutorEmail`, `RecordatorioReservaEmail` (si aplica el tutor). Patrón sugerido: usar `split_part(tutor_nombre, ' ', 1)` o helper equivalente en `lib/emails/resolvers.ts`. Estimación tras decisión: ~1h código + smoke render-diff. Pre-requisito: decisión PO.

- **[abierto · POST-LANZAMIENTO · decisión PO 2026-11-17 smoke prod pre-launch] RESEND-FROM-DISPLAYNAME · Correos de reserva llegan con remitente "hola" en vez de "Pawnecta"** — smoke prod 2026-11-17: correos "Nueva reserva confirmada en Pawnecta" y "Tu reserva está confirmada" llegan con display name "hola" (del buzón `hola@send.pawnecta.com`) en vez de "Pawnecta <hola@send.pawnecta.com>". **Causa confirmada en código**: los 4 endpoints de reserva ([pages/api/agendamientos/notify-proveedor.ts:186](pages/api/agendamientos/notify-proveedor.ts#L186), [notify-tutor.ts:181](pages/api/agendamientos/notify-tutor.ts#L181), [notify-tutor-reserva-confirmada.ts:164](pages/api/agendamientos/notify-tutor-reserva-confirmada.ts#L164), [notify-proveedor-cancel.ts:157](pages/api/agendamientos/notify-proveedor-cancel.ts#L157)) usan `process.env.EMAIL_FROM || 'onboarding@resend.dev'`. **Fix no-código (preferido)**: el PO setea `EMAIL_FROM='Pawnecta <hola@send.pawnecta.com>'` en Vercel Environment Variables (scope Production) + redeploy del último commit de main. **Fix código (fallback si env var queda indefinida)**: cambiar el fallback de `'onboarding@resend.dev'` a `'Pawnecta <hola@send.pawnecta.com>'` en los 4 call sites. Verificar que no haya otros endpoints de email con el mismo patrón (grep `process.env.EMAIL_FROM` para la lista completa). Pre-requisito: lanzamiento 2026-11-18 estable.

- **[abierto · POST-LANZAMIENTO · PRIMERA SEMANA · decisión PO 2026-11-17 sprint hf-logout-403] WWW-CANONICAL · Redirect canonical www.pawnecta.com (o sin www, decisión PO)** — descubierto durante diagnóstico del 403 logout: user tenía 2 pestañas en el mismo browser en origens distintos (`https://www.pawnecta.com` y `https://pawnecta.com` sin www), cada uno con su propio `localStorage` Supabase Auth. Esto multiplica sesiones paralelas del mismo user que luego pueden revocarse mutuamente via logout global. Fix: redirect 301 permanente de uno a otro en `next.config.js` o a nivel Vercel Edge. Decisión PO sobre cuál es canonical (recomendado `www.pawnecta.com` porque es el host configurado hoy en `og:url`, canonicals de SEO, sitemap). Estimación ~1h código + test + smoke. Pre-requisito: lanzamiento 2026-11-18 estable.

- **[abierto · POST-LANZAMIENTO · PO 2026-11-19 revisión Search Console] SEO-EXPLORAR-DUPLICATE · 16 páginas `/explorar?categoria=X&comuna=Y` marcadas "duplicada sin canonical" en Search Console** — Google indexa cada combinación de filtros de `/explorar` como página distinta, y encima mezcla `www` y no-`www`, inflando el conteo + diluyendo el link equity. Es una de las razones por las que el SEO no despega. **Fix**: etiqueta `<link rel="canonical">` en `/explorar` apuntando a `/<categoria>/<comuna>` (las landings SEO que faltan generar — ver `pages/[categoria]/[comuna].tsx`) o a `/explorar` sin filtros cuando no hay landing correspondiente. Decisión producto: cuál es canonical según cobertura de landings reales. Pre-requisito: cerrar `WWW-CANONICAL` primero (sino el canonical mismo queda dividido entre hosts). Estimación: 1-2 h código + 1 h validación en Search Console tras indexación (~semanas). Trigger: queja SEO performance / inicio de campaña SEO.

- **[CERRADO · NO ACTION · documentado PO 2026-11-19 revisión Search Console] SEO-ROBOTS-REGISTER-OK · 17 URLs `/register?rol=proveedor` bloqueadas por `robots.txt` — intencional y correcto** — Search Console reporta 17 URLs del flow de registro de proveedor marcadas como bloqueadas por robots.txt. **Confirmado como intencional**: son formularios, no contenido indexable. No requiere acción. Documentado acá para que no reaparezca en revisiones SEO futuras como "problema a resolver". Si Search Console lo vuelve a listar en una revisión posterior, la respuesta es: no-action, ver este ítem.

- **[abierto · PRE-LANZAMIENTO 25-11 SI CABE DOMINGO (buffer), POST-LANZAMIENTO si no · pedido PO 2026-11-19 PM] BLOG-SHARE · Entradas del blog tienen botón compartir unificado (WhatsApp + Copiar + Share nativo), o ampliar a X + Facebook** — hoy [pages/blog/[slug].tsx:29-74](pages/blog/[slug].tsx#L29-L74) tiene un `ShareButton` **interno** (no reutiliza el componente `components/Share/ShareButtons.tsx` del resto del site). Shape actual: UN solo botón `Share2` genérico → `navigator.share` (menú OS nativo mobile) con fallback a `navigator.clipboard`. Sin botones dedicados por canal. Ubicación: dentro del card del artículo, zona header (L191 "Compartir este artículo"). **Dos opciones**:
  - **(a)** Reemplazar el componente interno por `<ShareButtons shareUrl={...} tipo="blog" entidadId={post.slug} />` del componente compartido → hereda WhatsApp (ícono verde dedicado) + Copiar + Share nativo. Requiere extender `type Tipo` del componente compartido para incluir `'blog'`. Estimación: 30-45 min código + smoke.
  - **(b)** Ampliar el componente compartido con botones dedicados X + Facebook — alcance mayor, afecta también servicios + proveedores (change visual + decisión producto si siempre se quiere mostrar). Estimación: 2-3 h código + decisión + smoke + screenshots.
  **Recomendación**: (a) para el buffer domingo (rápido, consistente con el site). (b) post-lanzamiento como sprint propio cuando el equipo tenga ancho de banda para decisión de producto sobre canales.

- **[abierto · PRE-SQL-SÁBADO · descubierto por PO en smoke post-#119 2026-11-19] PII-CHAT-NOMBRE · Chat (`ConversationList` + encabezado del hilo + mobile list) muestra apellido completo del proveedor visto por el tutor; posible simétrico del tutor visto por el proveedor** — cualquier user registrado que toque "Contactar" en una ficha ve el apellido completo del proveedor en la lista de conversaciones y en el header del hilo. Mismo vector de leak PII que PII-SSR-STRIP cerró en las superficies públicas, pero en superficie autenticada (chat) no cubierta por el spec P8 actual (`pii-nombre-publico/superficies-publicas.spec.ts`). **Diagnóstico sin código pedido por PO 2026-11-19** (5 preguntas: fuente de datos tabla+columnas, dirección tutor-ve-proveedor y proveedor-ve-tutor, interacción con PII-VIEW-TIGHT del sábado, superficies autenticadas vecinas con el mismo leak, propuesta de fix con `displayName`). Cierre antes del SQL del sábado 2026-11-21 porque la vista `proveedores_publicos` del DDL puede o romper el chat o arreglarlo sin código — depende de qué fuente consume el chat hoy. Estimación tras diagnóstico: TBD. Pre-requisito del diagnóstico: solo lectura (components/Chat/*, pages/mensajes.tsx, tabla conversations, policies RLS).

- **[EN CURSO 2026-11-23 · sprint `chat-lazy-create` · PR pendiente] CHAT-LAZY-CREATE · "Contactar" NO crea fila `conversations` hasta el primer mensaje enviado** — fix de raíz al patrón de huérfanas. Hoy [components/Servicio/ServiceDetailView.tsx:439-449](components/Servicio/ServiceDetailView.tsx#L439-L449) hace `INSERT conversations` al click de "Contactar" + redirige a `/mensajes?id=<nuevaConv>`. Si el user cierra sin enviar nada, la fila queda huérfana (0 mensajes). Verificación empírica prod 2026-11-19: existen 4 huérfanas (`b439cc90`, `42440eaf` del 24-09; `a11e7a8e` del 07-01; `9a28d98b` del 03-02) — todas del PO. Alcance aprobado PO 2026-11-19 tras diagnóstico sin código:
  1. **Endpoint atómico** (Opción 2 elegida): `POST /api/conversations/first-message` con `verifySession` + verificación ownership client/sitter + rate limit 10 convs/24h (se mantiene, movido al server). INSERT conv + INSERT message atómico.
  2. **`ServiceDetailView.handleChatClick`**: si no existe conv, navega a `/mensajes?target=<proveedorAuthId>` sin INSERT. Si existe, `router.push('/mensajes?id=<X>')` como hoy.
  3. **`MessageThread` modo "new chat"**: cuando `conversationId` es placeholder (`new:<authId>` o viene de `router.query.target`), render header con `getParticipantProfile(targetAuthId)` + zona de mensajes vacía con copy "Envía el primer mensaje para iniciar la conversación". Input `onSubmit` llama al endpoint atómico → al éxito `router.replace('/mensajes?id=<realId>')`.
  4. **`ConversationList`** filter en fetch: ocultar convs con 0 mensajes (`NOT EXISTS messages WHERE conversation_id = c.id`). Esto también oculta las 4 huérfanas existentes — no se borran, solo quedan invisibles. Documentar en body del PR.
  5. **Spec P8 nuevo**: (a) "Contactar" sin enviar → conv no aparece en `/mensajes` recarga; (b) "Contactar" + enviar primer mensaje → conv aparece con el mensaje; (c) assertion BD post-close sin enviar: `SELECT COUNT(*) FROM conversations WHERE client_id AND sitter_id = 0`.
  **Estimación**: ~5 h (endpoint 1-1.5h + ServiceDetailView 30min + MessageThread 1-1.5h + ConversationList 30min + spec P8 1h + smoke manual 30min). **Caso borde multi-pestaña** (tab A modo "new chat" + tab B crea la misma conv primero) → ítem spin-off `CHAT-LAZY-CREATE-MULTITAB` post-lanzamiento con fix via Realtime reconciliación. Pre-requisito: merge #120.

- **[abierto · POST-LANZAMIENTO · decisión PO 2026-11-19 spin-off CHAT-LAZY-CREATE] CHAT-LAZY-CREATE-MULTITAB · Reconciliar modo "new chat" en pestañas múltiples via Realtime** — spin-off del sprint principal. Escenario: tab A hizo "Contactar" (modo "new chat" sin INSERT), tab B del mismo user navega a `/mensajes?target=<mismo>` → tab A envía primero → server INSERT atómico → tab A OK. Tab B queda con placeholder desactualizado. Fix propuesto: listener Realtime `conversations` INSERT en MessageThread que reconcilia `new:` placeholder → `id=<real>` cuando llega el event del otro tab. Estimación: ~1 h. Trigger: reporte de user real con ese patrón.

- **[abierto · POST-LANZAMIENTO · pedido PO 2026-11-19 durante diagnóstico PII-CHAT-NOMBRE] CHAT-VIEWPORT-FIT · La ventana del chat se ajusta al alto de la pantalla, sin scroll** — hoy el layout del chat ([components/Chat/ChatLayout.tsx:30](components/Chat/ChatLayout.tsx#L30)) usa `h-[600px] max-h-[80vh]` fijo, causando scroll de página cuando la ventana del browser es más baja que ese alto. UX objetivo: el contenedor del chat llena el viewport disponible (header + mensajes + input area) sin forzar scroll del body. Fix propuesto: reemplazar por `h-[calc(100vh-<header-height>)] max-h-[80vh]` o usar flex layout con `min-h-0 flex-1` en el contenedor padre de `pages/mensajes.tsx` ([L112](pages/mensajes.tsx#L112)). Verificar en mobile. Estimación: 1-2 h código + smoke mobile/desktop.

- **[abierto · POST-LANZAMIENTO · spin-off escalamiento CI PR #120 2026-11-19 · 3+ instancias en 2 días de flake cross-PR cold start/timeout] CI-CONCURRENCY-E2E · Serializar workflow `e2e-error-audit` cross-PR con `concurrency: { group: 'e2e-staging', cancel-in-progress: false }`** — el workflow corre contra Supabase staging + preview Vercel del branch. Cuando múltiples PRs disparan runs simultáneos, aparecen timeouts >15s en specs cuya mediana reciente es <5s. Ocurrencias registradas: (i) PR #15 L1-1 2026-09-09 (origen P11, concurrency manual aplicado en su momento — verificar si se revirtió); (ii) PR #96 del-cuenta-decis 2026-11-10 (ECONNRESET F2); (iii) PR #120 pii-chat-nombre 2026-11-19 iter 2 (c4-login-redirect + def3-bell 15-16s); (iv) PR #120 iter 5 (def3-bell T3 19.6s + lote-1-proveedor 15.7s + s10-a11y 20.0s, todos verdes en 5 runs previos <5s). **Alcance**: (a) verificar estado de `concurrency:` en `.github/workflows/e2e-error-audit.yml`; (b) si no está, agregar bloque top-level `concurrency: { group: 'e2e-staging', cancel-in-progress: false }` — serializa cross-PR; (c) smoke manual con 2 PRs simultáneos → uno queda pending hasta que el otro termine. Estimación: 1-2 h código + smoke. Trigger: cerrar la clase de flake que bloqueó 2 días de merges del #120 y seguirá apareciendo si no se cierra estructuralmente.

- **[abierto · POST-LANZAMIENTO · descubierto en smoke F2 picker verif PR #120 2026-11-19] F2-FIXTURE-DRIFT · El spec `f2-3/s2-dias-pintados.spec.ts:57` falla por selector ambiguo cuando blackout cruza fin de mes** — verificado manualmente en el preview del PR #120: el picker react-day-picker muestra 2 meses lado a lado (noviembre + diciembre); el spec usa `locatorDiaPicker(page, hastaDay)` con `hastaDay=1` (1-dic, check-out semi-abierto del blackout 29-nov → 1-dic). El selector matchea el PRIMER elemento con texto "1" en el DOM, que resulta ser el día 1-nov pasado (disabled correctamente), no el día 1-dic real (libre correctamente). **El producto funciona correcto** — ver `docs/evidencia/pr120-picker-f2-dia1-libre.png` + eval DOM con `txt="1"` appeared 2× (one disabled=rdp-day_outside/pasado + one disabled=false). **Fix propuesto**: modificar `locatorDiaPicker` o helper equivalente para discriminar mes del día (ej. query por `aria-label` que incluye mes + año, o restringir al segundo grid con `nth(1)` cuando hay 2 meses visibles). Estimación: 30 min código + 15 min smoke. Trigger: eliminar el flake que forzó override P11 en el merge de #120.

- **[abierto · POST-LANZAMIENTO · observación PO 2026-11-19 durante diagnóstico PII-CHAT-NOMBRE] PROVEEDOR-ENROLL-INTENT · Cuando un proveedor "Contacta" a otro, ¿debería crearse con el rol "tutor" y no aparecer como fila en `proveedores`?** — la semántica actual guarda a tutoras reales (ej. anllely letelier, Maria Castillo) como proveedoras "aprobadas" aunque semánticamente son tutoras (solo contactaron servicios, nunca ofrecieron). El patrón ocurre porque el flow de signup para "Soy tutor" puede terminar creando fila en `proveedores` por una rama del form de registro o por un "Contactar" desde una cuenta que entró primero como proveedor. NO urgente: hoy solo afecta a 2 cuentas conocidas en prod (anllely, Maria), ambas con `estado=aprobado`. Alcance: (a) auditar el flow de "Soy tutor" en `pages/register.tsx` y verificar si realmente crea `proveedores` row cuando no corresponde; (b) decidir si el fix es client-side (desambiguación del form) o server-side (constraint de DB o cleanup); (c) data cleanup de las 2 filas afectadas si se decide migrarlas a `usuarios_buscadores`. Estimación: 2-3 h auditoría + 1-2 h código + data migration SQL (requiere GO PO). Pre-requisito: ninguno técnico, prioridad baja.

- **[abierto · PRE-01-12-2026 · deadline 30-11-2026 · PO 2026-11-17 sprint pii-nombre-publico Fase 2] PII-SSR-STRIP + PII-VIEW-TIGHT · Cerrar el leak estructural de `nombre` / `apellido_p` / `apellido_m` / `auth_user_id` en payloads públicos (SSR props + RPC + vista)** — Fase 1 (sprint `pii-nombre-publico`, PR #115) cerró el leak en HTML renderizado vía helper `displayName()` + enrich client-side. **PII-SSR-STRIP cerrado 2026-11-19 PR #119 merge commit `614674e`**: `displayName()` precomputado server-side en `/servicio/[id]` + `/proveedor/[id]` + `nombre: null` + `apellido_p: null` en props; home + `/[categoria]` ya eran limpios por mappers. Verificación empírica antes/después en prod sobre 6 URLs con Damián Morel + Aranza Velasquez: apellido eliminado 100%, nombre resuelto presente, HTTP 200 en todas. Residuo abierto `/explorar` (RPC client-side) queda explícitamente dentro de PII-VIEW-TIGHT sábado. Fase 2 estructural **primer trabajo post-lanzamiento jueves 2026-11-19** (decisión PO 2026-11-17), deadline 2026-11-30 (antes de la vigencia Ley 21.719 el 01-12-2026). Tres piezas, pueden ir en 1 PR o 3 PRs chicos:

  1. **PII-SSR-STRIP** (sin DDL): en `getServerSideProps` de `/servicio/[id]`, `/proveedor/[id]` y en `getStaticProps` de `/` (home), `/[categoria]/index.tsx`, `/[categoria]/[comuna].tsx`: computar `displayName` server-side y eliminar `nombre`, `apellido_p`, `apellido_m`, `auth_user_id` de los props antes de retornar. Elimina el leak del `<script id="__NEXT_DATA__">` serializado (hoy transporta los 4 campos crudos al cliente aunque el DOM renderizado ya no los muestre). En `/explorar` (fetch cliente del RPC) hacer lo que se pueda sin tocar el RPC — el enrich ya cubre `proveedor_nombre` de las cards, pero verificar que no hay otras superficies con `nombre`/`apellido_p` en el payload inicial del SSR. Ampliar spec P8 `e2e/specs/pii-nombre-publico/superficies-publicas.spec.ts` para que `__NEXT_DATA__` también falle loud (quitar el `.replace(/<script id="__NEXT_DATA__".../g, '')` + agregar assertion específica sobre el JSON parseado). Estimación: ~2 h 15 min código + spec + CI. **Residuo `/explorar` (anotado PO 2026-11-18 sprint pii-ssr-strip)**: `/explorar` llama al RPC `buscar_servicios` desde el cliente (fetch en navegación interna). La respuesta de red del RPC sigue trayendo `nombre` + `apellido_p` crudos en el payload hasta que PII-VIEW-TIGHT · RPC (pieza 2) cierre el leak a nivel SQL. El enrich client-side oculta el apellido en la UI renderizada, pero el payload JSON de red es leíble por cualquier user con DevTools abierto o por crawlers de API. **Este residuo NO lo cierra el PR de PII-SSR-STRIP**; su cierre es parte de PII-VIEW-TIGHT del sábado 2026-11-21.

  2. **PII-VIEW-TIGHT · RPC** (DDL idempotente): modificar `public.buscar_servicios` para que `proveedor_nombre` nunca emita apellido completo. Dos shapes posibles: (a) **COALESCE con formato** `COALESCE(NULLIF(TRIM(p.nombre_publico),''), split_part(p.nombre, ' ', 1) || ' ' || left(COALESCE(p.apellido_p,''),1) || '.') AS proveedor_nombre` — cambio mínimo, cliente deja de necesitar `enrichServiceResultsWithDisplayName`; (b) **3 columnas separadas** `proveedor_nombre_publico`, `proveedor_nombre_pila`, `proveedor_apellido_inicial` — más verboso pero el cliente puede componer según necesidad. Decisión PO sobre shape antes de arrancar.

  3. **PII-VIEW-TIGHT · vista** (DDL idempotente): modificar `public.proveedores_publicos` para no exponer `nombre`, `apellido_p`, `apellido_m` al rol `anon`. Alternativas: (a) `DROP` los 3 campos del `SELECT` + agregar columna computada `display_name` con misma lógica; (b) `REVOKE SELECT (nombre, apellido_p, apellido_m) FROM anon ON public.proveedores_publicos` + ajustar callers autenticados que los necesiten (dashboard propio, admin) a usar la tabla base directa.

  SQL preparado antes del sprint; PO ejecuta ambos DDL manual. Estimación total Fase 2 (PII-SSR-STRIP + 2 DDL + ampliar spec): **1 día** (~5-6 h). Pre-requisito: lanzamiento 2026-11-18 estable.

- **[abierto · PRE-01-12-2026 · decisión PO 2026-11-10 subió prioridad] SENTRY-PII · Scrub explícito de IP + confirmación de retención mínima** — **actualización 2026-11-10**: PO revisó Sentry, activó **"Prevent Storing of IP Addresses"** en org + proyecto `javascript-nextjs` (UI Settings → Security & Privacy). Plan **Developer (gratis)** retención **30 días** = ya es la mínima del plan, no bajamos de plan (queda declarada en política de privacidad). Volumen actual: 53 errores / 5K cuota. **Prioridad sube a antes de 01-12-2026** (vigencia Ley 21.719); se agenda en el mismo sprint DEL-CUENTA-LEY semana 19-30 noviembre. Alcance código: agregar en [`lib/sentryScrub.ts`](lib/sentryScrub.ts) scrub explícito de `event.user.ip_address`, `event.request.env.REMOTE_ADDR` y `event.contexts.geo` (cinturón sobre el toggle del proyecto + `sendDefaultPii: false` ya configurado — defensa en profundidad si alguna integration las pueble). **Sin borrado proactivo de eventos al eliminar cuenta** — la retención 30d lo cubre naturalmente (decisión PO 2026-11-10). Vinculado a decisión 11 de [del-cuenta-ley-descubrimiento.md §10](docs/producto/del-cuenta-ley-descubrimiento.md).

- **[abierto · POST-LANZAMIENTO semana 19-30 noviembre · decisiones PO 2026-11-10] DEL-CUENTA-LEY · Implementación código del derecho de supresión (Ley 21.719)** — sprint de código del derecho de supresión. Alcance consolidado en [docs/sprints/del-cuenta-ley.md §8](docs/sprints/del-cuenta-ley.md) (ajustes PO 2026-11-10) + decisiones en [docs/producto/del-cuenta-ley-descubrimiento.md §10](docs/producto/del-cuenta-ley-descubrimiento.md). **Meta pre-vigencia**: 01-12-2026. **Terminología**: "seudonimizar" (no "anonimizar") en docs, copy visible y correos; cero renombre de identificadores de código/archivos/columnas. **Piezas principales**: (a) migration SQL con `deletion_log`, FKs anexo B, columnas nuevas `conversations.deleted_participant_id/role` + `usuarios_buscadores.estado` + ventana enum `proveedores.estado` (`eliminado_pendiente`, `eliminado`), CASCADE → SET NULL en chat; (b) endpoint `POST /api/user/eliminar-cuenta` con pasos 1 (solicitud + email 24h) + 2 (confirmación) + 3 (cancelación en gracia 14d); (c) cron `procesar-eliminaciones-pendientes.ts` día 14-15 que ejecuta fase 4 (seudonimización + cancelación batch de reservas futuras con aviso a contraparte + borrado binarios Storage + deletion_log); (d) cron chat 90d; (e) cron mensual `purgar-reservas-prescritas.ts` (reservas con al menos una parte eliminada hace +5 años, pivote `COALESCE(fecha_fin_estadia, fecha_fin, fecha_preferida)`); (f) cron diario `purgar-logs-cumplimiento.ts` para consent_logs + deletion_log a 5 años; (g) caducidad solicitud 24h con correo "tu solicitud caducó"; (h) UI en `/usuario` + `/proveedor` **sin bloqueo** por reservas activas (invierte Regla A del descubrimiento §9) + lista "estas reservas futuras se cancelarán" + checkbox + checkbox opcional "borrar también mis reseñas"; (i) templates email `AccountDeletionRequestedEmail` + `AccountDeletionConfirmedEmail` + `AccountDeletionCompletedEmail` (con 3-4 líneas enumerando qué se borró/conservó vía serialización de `data_summary`) + `AccountDeletionCancelledEmail` + variante caducidad. **Puntos [LEGAL]** (4 revisables si se contrata asesor futuro): plazo exacto prescripción reservas, plazo retención consent_logs, texto final política de privacidad, obligación de reporte periódico a Agencia.

- **[abierto · POST-LANZAMIENTO · decisión PO 2026-11-10 pregunta 10 DEL-CUENTA-LEY] BRECHAS-PROCEDIMIENTO · Documentar procedimiento interno de aviso de brechas de seguridad (Ley 21.719)** — documento operacional (no código) con: (a) definición de qué constituye brecha, (b) cadena de responsabilidad (quién detecta → quién evalúa → quién notifica Agencia + afectados), (c) plazos legales de notificación Ley 21.719 (TBC [LEGAL]), (d) template del aviso a afectados, (e) template del reporte a Agencia, (f) checklist post-mortem. Formato: `docs/operacional/brechas-procedimiento.md`. Estimación: 1-2 h de redacción. [LEGAL] confirmar obligaciones exactas con asesor si se contrata. Sin blocker para lanzamiento 18-11-2026 (procedimiento documental, no afecta runtime).

- **[abierto · POST-LANZAMIENTO · decisión PO 2026-11-10 origen diagnóstico refresh_token_not_found en CI #95] SIGNOUT-SCOPE · Evaluar cambiar `supabase.auth.signOut()` a scope local en los 3 call sites** — hoy los 3 call sites usan default global del SDK v2: [contexts/UserContext.tsx:942](contexts/UserContext.tsx#L942) (logout voluntario), [components/SessionTimeout.tsx:94](components/SessionTimeout.tsx#L94) (logout por inactividad), [components/Client/ClientLayout.tsx:135](components/Client/ClientLayout.tsx#L135) (logout desde layout cliente). Scope global revoca todos los refresh tokens del user + sesión server-side de todos los dispositivos. **Decisión PO 2026-11-10**: queda post-lanzamiento como **decisión de producto** (cambia el comportamiento de "Cerrar sesión" para usuarios reales); el fix estructural del CI no lo necesita (se resuelve con la pieza B de `estab-e2e-tokens`: fixture re-login con password si refresh falla). **Alcance del sprint**: cambiar los 3 call sites a `signOut({ scope: 'local' })` + considerar agregar botón adicional **"Cerrar sesión en todos los dispositivos"** si pasamos a local (el default pasa a ser menos destructivo pero el usuario pierde la opción histórica de kill-all). Estimación: 2-3 h código + decisión UX. Pre-requisito: lanzamiento 18-11-2026 estable.

- **[EN CURSO 2026-09-24 · sprint J-4 kickoff aterrizado, ejecución Tramo 2 · rama `button-unif-doc` (kickoff)] BUTTON-UNIF · Unificación visual sprint dedicado post BUTTON-CANON (decisiones PO 2026-09-24 sobre informe visual 2026-09-21)** — 17 CTAs identificados en J-2 + Reservar SolicitarAgendamientoModal (nuevo alcance PO) = 18 totales. Decisión PO: unificar todo lo que difiera en 1-2 px; quedan fuera solo casos estructurales. Cambios `components/UI/Button.tsx`: **4 sizes** (`sm`, `md`, `lg`, `xl` redefinido a `px-6 py-3 text-base` absorbiendo `cta-hero`) + **5 variants** (tope sube de 4 a 5: nuevo `outline` = fondo blanco + border-2 accent-600 + texto accent-700 + hover bg-accent-50; único caller LoginRequiredModal "Registrarme gratis"). Eliminados: `modal-cta` y `cta-hero` (sizes legacy). **Regla nueva**: `Button.className` acepta SOLO layout (ancho, márgenes, flex); nunca colores/padding/tipografía — JSDoc + test unitario opcional en PR 5. 2 excepciones documentadas: `SearchBar` hero responsive (#5) + `CaregiverMap` popup HTML Leaflet (#11). Proceso 4+1 PRs con carpeta `docs/sprints/button-unif/antes-despues/<pr>/` con PNG antes/después lado a lado — merge solo con OK visual del PO por PR. Orden Tramo 2: **post AUTH-LINK-PROPIO, antes de SHARE-PROV**. Estimación 6-7 días laborales, ventana Tramo 2 (~20 días) holgada. Ver kickoff completo en [`docs/sprints/button-unif.md`](docs/sprints/button-unif.md).

- **[abierto · disparador "antes del lanzamiento nov-2026" — decisión PO 2026-09-23] FIXTURE-HYGIENE · Inventario exhaustivo de qué crea y qué borra cada fixture e2e (tabla en `e2e/README.md`)** — motivación: tercer residuo de datos encontrado en tres sprints consecutivos (F2-3-CLEANUP notificaciones cron 2026-09-22, BELL-150 usuarios de smoke stress 2026-09-22, F2-RESERVAS-CLEANUP reservas F2 2026-09-23). Cada instancia tuvo el mismo patrón raíz: cleanup incompleto que la suite no cerraba correctamente por RLS/orden FK/tag ausente. Necesario **antes del lanzamiento** para no descubrir el cuarto en producción. Alcance: tabla en `e2e/README.md` con filas por fixture (`servicio-efimero`, `servicio-cuidado-listo`, `cron-recordatorio`, `bell-150-stress`, `signupLink`, etc), columnas: (a) qué tablas escribe (INSERT/UPDATE), (b) qué tags/identifiers usa para el discriminador de cleanup, (c) qué helper cleanup lo cubre, (d) cliente que hace el cleanup (JWT tutor / proveedor / admin service_role) — con el warning explícito cuando la tabla no tiene RLS FOR DELETE, (e) casos edge donde el cleanup falla silente y cómo detectarlo. Entregable: PR chico solo docs (o cerrarlo dentro del sprint FIXTURE-HYGIENE dedicado si aparecen fixes propuestos durante la revisión).

  - **Sub-ítem SERVICIO-EFIMERO-FK (anotado PO 2026-11-18 sprint pii-ssr-strip)**: el fixture `e2e/fixtures/servicio-efimero.ts` falla el DELETE del servicio padre con `violates foreign key constraint "agendamientos_servicio_id_fkey" on table "agendamientos"` — hijos agendamientos no limpiados antes del DELETE padre. Visible en logs de runs CI (ej. `44172405618`). Cleanup incompleto, deja servicios sin borrar en staging (contribuye al STAGING-DATA-LEAK). Fix: en el cleanup del fixture, hacer DELETE sobre `agendamientos WHERE servicio_id=X` ANTES del DELETE servicio. Alineado con el patrón de F2-RESERVAS-CLEANUP (usar `getSupabaseAdmin()` del helper nuevo con service_role para bypass RLS FOR DELETE). Estimación: 30 min dentro del sprint FIXTURE-HYGIENE.

- **[CERRADO 2026-11-13 · smoke prod Android PO] SHARE-PROV · Botón redondo de Compartir en ficha móvil + menú nativo + WhatsApp vista previa con foto** — smoke manual del PO en celular Android real sobre `/servicio/[id]` en viewport mobile: el botón redondo de compartir abre el menú nativo del sistema; al elegir WhatsApp, la vista previa muestra la foto del servicio correctamente. Sin regresión del sprint `share-mobile` (PR #104) ni cambios del tren perf-ficha / cls-* / home-carrusel / home-placeholders que afectaran el hero del servicio. Verificación final consolidada post 5 merges del jueves/viernes.

- **[DIFERIDO POST-LANZAMIENTO · timebox 2026-11-13 agotado · PR #113 cerrado sin merge tras 4 iteraciones] CI-WARMUP · Warmup del preview Vercel antes de Playwright con retry + deadline + fail loud** — motivación original: fallos recurrentes de arranque en frío (goto 17s, ECONNRESET, net::ERR_TIMED_OUT). Alcance diseñado: script reusable con reintentos, deadline adaptive 60s→240s cuando detecta "Deployment is building", chequeo "Pawnecta" en body para discriminar app servida vs pantalla Vercel genérica, log de tiempos. **Lecciones del timebox** (que valen para la reapertura post-lanzamiento):
  1. **Bypass por header `x-vercel-protection-bypass: ...` NO funciona** — iter 4a devolvió 307 directo a `sso-api`. Aunque la doc oficial de Vercel menciona esta vía, en nuestro deployment Vercel rechaza headers y solo acepta query params.
  2. **Bypass por query params SÍ funciona** — el step `Wait for preview to be Ready` del workflow lo usa y pasa. En curl requiere `-G --data-urlencode "x-vercel-protection-bypass=$BYPASS"` para encodear chars especiales del token (los tests Playwright usan `encodeURIComponent` por lo mismo).
  3. **`-L` engaña** — si curl sigue el redirect del bypass rechazado, termina con 200 OK del HTML de la página SSO/dashboard de Vercel (`lang="en-US"`, clases `VEU71W_className ... dash`, `data-dpl-id="dpl_..."`). El grep "Pawnecta" lo detecta (false positive sutil) pero el root cause es el `-L`, no el marker.
  4. **Causa raíz del fail iter 4b (query + data-urlencode + sin -L + case 3xx)**: no quedó claro en el log capturado antes del timebox. Puede ser (a) alguna diferencia entre `-G --data-urlencode` y el bypass raw que acepta Vercel; (b) el BASE_URL sin trailing slash requiere path con leading slash sin colapsar; (c) un detalle del header `x-vercel-set-bypass-cookie=samesitenone` que Vercel exige por query junto al token. Reapertura post-lanzamiento debería empezar por reproducir el fail localmente con el token real y debuggear paso a paso.
  
  **Alcance recortado aplicado en `hf-fill-timeout` (PR 2026-11-13)**: solo fill 15s en authenticate.ts + check `grep "Pawnecta"` warning-only sobre los 3 warmup steps existentes (sin reintentos, sin fail loud, sin script). El logging distingue `(+app)` vs `(sin app)` para diagnóstico futuro sin cambiar comportamiento. Si post-merge aparecen muchos `(sin app)` en runs normales, es señal de que el fenómeno sigue vivo y vale la pena reabrir CI-WARMUP. Reapertura estimada: 4-6 h post-lanzamiento con tiempo para debug iterativo contra preview real.

- **[abierto · POST-LANZAMIENTO · PRIMER trabajo de diseño post-18 · decisión PO 2026-11-13] HOME-REDISENO · Rediseño visual del home a franjas full-width alternadas + separadores curvos + un solo estilo de botón** — referencia visual: home de [ziemax.cl](https://www.ziemax.cl) (separación de bloques con fondos alternados). Alcance:
  1. **Franjas full-width alternando fondo**: blanco y color de marca. Verde suave para "Por qué confiar"; franja oscura existente para "Ofrece tus servicios".
  2. **Separadores curvos** (onda SVG liviana, reutilizable como componente) entre franjas de color, con una línea fina de acento como detalle de marca. **Sin imágenes de fondo pesadas** — no perder lo ganado en rendimiento del sprint perf-ficha.
  3. **Estructura canónica por bloque**: título centrado en color de acento + bajada de una línea + contenido + **un solo botón**.
  4. **Un solo estilo de botón** (píldora verde) en todo el home.
  5. **Más aire vertical** entre bloques y contenido centrado.
  6. **Absorbe** lo pendiente de HOME-VERDAD 4-6 ("Cómo funciona" en dos columnas, franja de confianza). Revisa orden final de bloques.

  **Estimación inicial**: ~3 h + aprobación de baselines. Baselines visuales con nombre único si cambian el home. **Medición pre-merge obligatoria** (regla operativa 2026-11-12): Lighthouse mediana 3 runs contra preview antes del merge para asegurar que las curvas SVG + estructura nueva no regresen LCP/CLS. Si las métricas empeoran respecto a la línea base post-home-carrusel, no se mergea y se re-diagnostica. Primer PR de diseño después del lanzamiento 2026-11-18 — arranca cuando prod esté estable (idealmente semana del 19-11-2026).

- **[abierto · POST-LANZAMIENTO · decisión PO 2026-11-12 sprint home-carrusel] CAROUSEL-RANK · Ajustar heurística de orden de las tarjetas del carrusel del home** — orden actual (`rankForCarousel` en [pages/index.tsx](pages/index.tsx)): (1) proveedor_verificado, (2) foto + descripción completas, (3) created_at desc. Tope 8 tarjetas por franja. Candidatos para post-launch: (a) boost a servicios con reviews altas; (b) featured flag admin (`servicios_publicados.destacado`); (c) A/B test para medir impacto en `contacto_iniciado` por franja; (d) excluir ejemplos / servicios sin reseñas si hay catalog suficiente; (e) randomizar dentro de cada bucket para rotar visibility. Estimación: 1-2 h código + definición PO del criterio nuevo. Pre-requisito: tener analytics de clicks por posición del carrusel (ni hoy existe).

- **[CERRADO 2026-11-13 AM · rama `hf-auth-timeout` · diagnóstico fork ~15 min dentro del timebox 2h] AUTH-FLAKE-DIAG · Diagnóstico de la 4ª variante del flake de setup auth en 3 días (login OK attempt 1 + 60s timeout en storageState save con "Target page, context or browser has been closed")** — 4 instancias observadas (PR #102 share-prov 2026-11-11, PR #104 share-mobile 2026-11-11, PR #106 perf-ficha 2026-11-12, PR #109 cls-rules 2026-11-12). Patrón idéntico: `[AUTH-RETRY] <role> SUCCESS on attempt 1/<300-2600ms>` + 60s después, el test setup falla con "Target page, context or browser has been closed" o "Method Not Allowed" en page snapshot post `page.context().storageState()`. El fallback re-login server-side del PR #103 setup-hardening NO se activa (success attempt 1 nunca gatilla fallback). Cascada típica: 2-3 tests downstream fallan con `storageState no existe`. **Pedido PO 2026-11-12**: viernes AM antes de FEEDBACK-DISMISS, dedicar máximo **2 horas** a identificar causa raíz. Objetivo: CI lunes/martes pre-lanzamiento confiable. Si en 2h no hay causa clara, traer diagnóstico al PO y decidir alcance. **Hipótesis a verificar**: (a) race entre `page.context().storageState()` y la pestaña/context cerrando (el auth-tutor.setup redirige post-login → context se rebuilda → storageState save pisa un state inválido); (b) algún endpoint del flujo post-login devuelve 405 Method Not Allowed que el browser escala como page nav; (c) rate limit Supabase staging con cross-PR concurrency que mete delay suficiente para cumplir el timeout global 60s del test setup. Acción primera: capturar artifacts completos (`test-results/setup-*/trace.zip`) del próximo fail + usar Playwright trace viewer para ver el frame exacto donde el context cierra. BACKLOG entry CONCURRENCY-STRUCTURAL en `bloque-j-4.md` puede ser pre-requisito o alternativa. Estimación: 2h time-boxed por PO. Entregable: reporte en acta sprint `docs/sprints/auth-flake-diag.md` (nuevo) con causa + fix propuesto + esfuerzo del fix. **CIERRE 2026-11-13**: causa raíz identificada en 15 min contra run `43220426174` (PR #104 share-mobile). El fail NO es en `storageState` save — es en el **fallback server-side `page.evaluate`** del PR #103 `setup-hardening` (línea `authenticate.ts:194`). Tubería del setup en peor caso: `goto + networkidle` (~17s cold Vercel preview) + login UI attempt 1 (~1s) + `waitForTokenInStorage(10_000)` (hasta 10s) + fallback `page.evaluate` con fetch Supabase. Cuando la tubería previa consume ~50s, el fallback arranca sin oxígeno y el context cierra justo encima del fetch → "Target page, context or browser has been closed" exacto a los 60s (timeout global de [playwright.config.ts:112](playwright.config.ts#L112)). El fallback existe, pero el techo global no le da tiempo. **Fix aplicado en `hf-auth-timeout` (PR #<pendiente>)**: `setup.setTimeout(120_000);` al inicio de los 2 callbacks de setup ([e2e/setup/auth.setup.ts:18](e2e/setup/auth.setup.ts#L18) + [e2e/setup/auth-tutor.setup.ts:21](e2e/setup/auth-tutor.setup.ts#L21)). 120s cubre peor caso completo (cold preview + 3 attempts × 30s + waitForToken + fallback + storageState). Además agregado log `[AUTH-FALLBACK-USED] rol=<role>` en `authenticate.ts` cuando el fallback se activa, para rastreo en CI (condición P8 del PO). Hipótesis descartadas por evidencia: race `storageState` (flow nunca llega), SIGNED_IN remount (contribuye al polling pero no explica los 50s previos), Supabase latency sola (login responde <2s), signout concurrente (cero smokes esos días), dual-project cross-contamination (files + origins distintos). Causa de fondo SIGNED_IN remount queda abierta como [[auth-token-persist]] para post-lanzamiento si el log `AUTH-FALLBACK-USED` aparece seguido en próximos runs.

- **[abierto · POST-LANZAMIENTO · spin-off cierre AUTH-FLAKE-DIAG 2026-11-13 · disparado si aparece `[AUTH-FALLBACK-USED]` seguido en runs CI] AUTH-TOKEN-PERSIST · Por qué el token Supabase a veces no persiste en localStorage dentro de 10s tras un `signInWithPassword` UI exitoso** — el fix del PR `hf-auth-timeout` (sprint cierre AUTH-FLAKE-DIAG 2026-11-13) extiende `setup.setTimeout` a 120s para que el fallback server-side (`page.evaluate` con fetch directo a Supabase + write de tokens a localStorage) tenga oxígeno real. El fallback cura el síntoma (setup verde), **pero la causa de fondo sigue abierta**: tras un `signInWithPassword` que resuelve OK en <2s y dispara `SIGNED_IN`, el token debería estar en `localStorage.sb-<ref>-auth-token` en ~1s — en los 4 fails observados tardó o nunca llegó dentro del budget de 10s del `waitForTokenInStorage`. Rastreo operativo: log `[AUTH-FALLBACK-USED] rol=<role>` en authenticate.ts:170 — `grep AUTH-FALLBACK-USED` en los logs del workflow `e2e-error-audit` de los próximos ~10 runs CI pasado-lanzamiento. Si aparece en <10% de los runs, es ruido infra tolerable. Si aparece en >30%, atacar causa real. **Hipótesis primaria (del fork AUTH-FLAKE-DIAG)**: remount del listener `onAuthStateChange` global disparado por el SIGNED_IN tras `signInWithPassword` (regla P10 CLAUDE.md) — el UserContext hace trabajo asíncrono dentro del callback que compite por el lock interno de Supabase JS, retrasando o perdiendo la persistencia local del token. **Hipótesis secundarias**: (b) Supabase JS v2.84.x persiste a localStorage dentro de una `setTimeout(0)` del lock del callback, y en cold Vercel preview el microtask queue tiene presión suficiente para retrasar >10s; (c) la combinación `networkidle` + SPA client-side routing deja el `signInWithPassword` colgado del redirect y el `persistSession` corre después del navegar fuera; (d) algún fetch `/api/*` del onboarding dispara otro `getSession` que re-adquiere el lock y bloquea el write. **Acción primera** si se decide atacar: usar Playwright trace viewer con `trace.zip` del próximo fail para ver el call stack exacto que persiste el token (o no), + instrumentar `authenticate.ts` con `page.evaluate(() => { window.__sbTokenWrites = []; ... })` para capturar cada write a la key `sb-<ref>-auth-token`. Fix estructural probable: pasar `setTimeout(() => { /* work */ }, 0)` al callback del UserContext.tsx onAuthStateChange (patrón canónico P10). Estimación diagnóstico: 2-4 h + fix propio 1-2 h si root cause es UserContext. Cero bloqueo lanzamiento (18-11-2026) — el fallback cubre la operación en CI.

  - **Variante observada 2026-11-19 PR #120 pii-chat-nombre: firma nueva con snapshot `"Method Not Allowed"` + `waitForTokenInStorage returned=false` + fallback Node timeout → 2.1m total**. **Hipótesis del PO**: carrera de hidratación del form login. El `<form action="/login" method="post">` nativo del page de login tiene submit por default; si el `btn.click()` del setup CI se dispara antes de que React hidrate el `onSubmit` del form → el browser hace POST HTTP a `/login` → Next (pages router sin handler POST) responde **405 Method Not Allowed** → el flujo de auth nunca arranca → el `waitForTokenInStorage` espera indefinido → fallback Node timeout. Fix conceptual (NO aplicado): esperar a que el componente React del form esté hidratado antes del submit (`page.waitForFunction(() => document.querySelector('form')?.dataset.hydrated === 'true')` tras agregar el marker, o `await page.locator('form[data-hydrated="true"]').waitFor()`). En los 5 runs anteriores del workflow donde revisé artifacts, esta firma NO apareció (setup proveedor pasó en 4.2s en el run inmediato anterior `44172405618`). Clasificación: **sprint de diagnóstico propio post-lanzamiento** dentro del scope de AUTH-TOKEN-PERSIST o como spin-off `AUTH-HYDRATION-RACE`. Mientras tanto: la regla temporal P11 de rerun autónomo cubre AUTH-TOKEN-PERSIST clásico pero **NO cubre esta firma** (decisión PO 2026-11-19) — un rerun puede pasar por azar (cold start ya warm) pero no estamos frente a la misma causa; si se repite exacto, escalar al PO.

- **[abierto · POST-LANZAMIENTO · barrido seguridad auth pedido PO 2026-11-13 tras el fail del PR #111] AUTH-ABUSE-MONITOR · Monitoreo de abuse en auth prod + endurecimiento gradual de protecciones** — motivación: durante el diagnóstico del fail del PR #111 `hf-auth-timeout` (viernes 2026-11-13) se descubrió 1 ráfaga de 5 `invalid_credentials` en staging desde IP Azure contra el preview URL `git-staging`, origen externo (no es nuestro workflow CI). Barrido en prod 7 días (2026-11-06 → 2026-11-13, 7 ventanas de 24h): **cero ráfagas invalid_credentials** → patrón no se replica en prod. PO decidió: anotar monitor + endurecimiento gradual post-lanzamiento. **Alcance del sprint**:
  1. **Monitor recurrente de auth_logs prod**: query ClickHouse semanal con conteo invalid_credentials por IP + alerta si alguna IP supera umbral (ej. >20 fails/24h). Puede ser cron workflow que corra `query_logs` via MCP y ping al PO vía Sentry/Resend si pasa el umbral. Estimación: 2-3 h.
  2. **CAPTCHA en /register y /login**: integrar hCaptcha o Cloudflare Turnstile como pre-check de Supabase Auth. Activable en Dashboard Supabase + componente React al form. Estimación: 3-4 h código + testing.
  3. **MFA TOTP para proveedores admin**: opcional por user, obligatorio para rol admin. Requiere flow de enrollment + fallback recovery codes. Estimación: 1-2 días.
  4. **Password min length a >=8** (hoy default Supabase 6 chars) + reglas de complejidad básica. Config en Dashboard + mensaje en /register. Estimación: 30 min.
  5. **Dashboard interno** (opcional): panel admin que lee `auth.audit_log_entries` con últimos login/logout/signup para visibilidad operativa. Estimación: 4-6 h.

  **No incluye**: Leaked Password Protection (HIBP check) — eso va en el **checklist de activación de Supabase Pro** (ver `docs/sprints/plan-lanzamiento-nov-2026.md` sección "Lunes 2026-11-16", paso 2 del bloque "PO en paralelo"). Hoy el advisor del project prod reporta `auth_leaked_password_protection: Leaked Password Protection Disabled` y se activa con 1 click una vez que Pro esté activo.

  **Pre-requisito**: Supabase Pro activo (habilita HIBP + rate limits configurables en Dashboard). Hoy en Free con rate limits default (30 req/5min `/token`, 30/hora `/signup` por IP) — defensa base contra brute force ya está activa; este sprint endurece el margen.

- **[abierto · POST-LANZAMIENTO · hallazgo Lighthouse post-cls-footer 2026-11-12] CLS-FICHA-RESIDUAL · Ficha desktop CLS 0.112 persiste post fix logo footer, causante residual sin identificar por Lighthouse** — mediana 3 runs post merge `cls-footer` (SHA 893130d) mostró CLS=0.1119 en `/servicio/<id>` desktop. El shift de la card "Sin evaluaciones" con score 0.1106 persiste pero `subItems: []` (Lighthouse ya NO identifica root cause — el fix del logo footer sí eliminó esa causa). Antes del fix: `subItems: [{cause: "Media element lacking an explicit size on Pawnecta"}]`. Ahora: vacío. Hay otro empujador residual de magnitud casi idéntica que mueve la zona de evaluaciones ~30-50 px hacia abajo. Hipótesis a verificar post-launch: (a) web fonts loaded (confirmado como shift [2] score 0.0001, pero el reflow al cargar fonts puede empujar más allá del elemento atribuido); (b) algún overlay / badge / section lazy que mount después del initial paint entre el hero y la sección evaluaciones; (c) el `ProveedorResumenCard` con avatar que crece al cargar; (d) preload hint que está siendo overridden por la foto hero `priority`. **Decisión PO 2026-11-12 (regla #1 post merge)**: STOP intentos pre-launch, CLS 0.1119 queda en prod, HOME-CARRUSEL arranca igual. Cero bloqueo lanzamiento 18-11 (no es error funcional, es métrica Core Web Vitals en rango "mejorable", umbral "bueno" <0.1). Acción post-launch: ejecutar `jq` sobre `subItems.items[]` + usar DevTools Performance panel con "Experience" track para identificar visual culprit por timing. Estimación: 1-2 h diagnóstico + eventual fix chico. Ver `docs/auditorias/lighthouse-20261112/reporte-post-perf-ficha.md § CLS`.

- **[abierto · POST-LANZAMIENTO · hallazgo Lighthouse post-perf-ficha 2026-11-12] EXPLORAR-MOBILE-LCP · `/explorar` mobile LCP queda en 6.5 s post-perf-ficha (bottleneck ya no son las fotos)** — mediana 3 runs post merge PR #106 muestra `/explorar` mobile LCP 6.5 s (baseline 11-11 era 7.1 s). Perf-ficha migró todas las fotos a `<Image>` con WebP responsive y transfer de imágenes bajó −93% (11.7 MB → 0.8 MB), pero LCP solo mejoró 9%. Conclusión: el bottleneck ya no son las fotos. Hipótesis por verificar: (a) main thread del map viewport (Leaflet init tiene JS pesado inicial), (b) primera card ServiceCard render en una ventana donde React hydration es la LCP, (c) hero text `Servicios para tu mascota, cerca de ti` — depende de qué entity declare Lighthouse como LCP element en cada run. Acción post-launch: ejecutar `jq '.audits["largest-contentful-paint-element"].details.items[0]' explorar-mobile-r*.json` sobre los 3 runs para confirmar el elemento LCP → decidir si es viable mejorar sin refactor grande. Estimación diagnóstico: ~30 min. Fix dependerá del root cause. Cero bloqueo lanzamiento 18-11 (desktop está en 1.9 s verde, mobile 6.5 s es mejorable no bloqueante). Ver [docs/auditorias/lighthouse-20261112/reporte-post-perf-ficha.md](docs/auditorias/lighthouse-20261112/reporte-post-perf-ficha.md).

- **[abierto · deuda menor nota PO 2026-11-11 sprint share-prov] VISITAS-SINGULAR · Pluralización correcta del contador de visitas en la ficha ("1 visitas" → "1 visita")** — [components/Shared/VisitCounter.tsx:42](components/Shared/VisitCounter.tsx#L42) emite literal `"{total} visitas"` sin ramificar por singular/plural; con `total=1` queda `"1 visitas"` gramaticalmente roto. Mismo problema en el `aria-label` L39 (`"${total} visitas totales"`) y en variant `'compact'` L29-30 (`"{mes} este mes"` + `aria-label` L26 `"${mes} visitas este mes"`) cuando `mes=1`. Fix propuesto: ternario simple `{total} {total === 1 ? 'visita' : 'visitas'}` en los 4 strings (2 render + 2 aria-label). Cero cambio funcional, solo copy. Estimación ~5 min. Agendable como deuda-light o barrido junto al próximo cambio de la ficha.

- **[abierto · asignado a sprint FEEDBACK-DISMISS viernes 2026-11-13 PM — prioridad PO 2026-11-12] FEEDBACK-DISMISS · Burbuja Feedback con dismiss persistente + enlace footer/menú móvil + oculta en páginas con barra fija** — 4 piezas:
  1. Botón `×` en la burbuja flotante del FeedbackWidget. Al cerrar, persiste en `localStorage['pawnecta.feedback.dismissed']` con try/catch (incógnito / storage lleno / blocked). Si está dismiss, no renderiza el trigger (el panel sí se puede abrir vía event bus desde los enlaces de footer/menú — la dismiss es solo de la burbuja).
  2. Enlace permanente **"Danos tu opinión"** en: (a) Footer del sitio, (b) menú móvil del Header. Dispara `window.dispatchEvent(new CustomEvent('feedback:open'))`; el FeedbackWidget escucha y hace `setOpen(true)`. Enlaces activos siempre, incluso tras dismiss.
  3. **Móvil**: burbuja más chica (`w-10 h-10` en vez de `w-12 h-12`) **Y oculta en páginas con barra fija inferior** — fichas `/servicio/[id]` y perfiles `/proveedor/[id]`. Approach: prop `<FeedbackWidget hideOnMobile />` pasada desde las páginas que tienen barra fija (decisión PO 2026-11-12). Evita acoplar el widget al conocimiento de qué rutas tienen barra fija. Motivación: en prod móvil ficha, la burbuja tapa el contador "1/2" de la galería (PO 2026-11-12).
  4. **Sin arrastrar** (no agregar drag handler; verificado hoy que no existe — pieza defensiva de "no regresar en el PR").

  **Estimación**: ~2 h código + ~30 min smoke manual. Se intenta encajar viernes 2026-11-13 PM post HOME-CARRUSEL; si no cabe, pasa a post-lanzamiento sin bloquear 2026-11-18.

- **[abierto · POST-LANZAMIENTO · nota PO 2026-11-12 sprint share-mobile] DASH-ACCIONES · Rediseño de acciones por fila en "Mis Servicios" del dashboard proveedor — un botón "Editar" + menú "⋯" con Ver publicación / Compartir / Eliminar (con confirmación)** — hoy la vista `/proveedor` tab Mis Servicios lista cada servicio con los enlaces **Ver / Editar / Eliminar** inline. La densidad de 3 CTAs por fila es visualmente ruidosa y el "Eliminar" directo invita a click accidental sin confirmación propia del flujo. Alcance propuesto: reemplazar por **1 botón primario `Editar`** + **1 botón ícono `⋯`** (More overflow menu) con 3 opciones: (a) **Ver publicación** = abre `/servicio/<id>` en nueva pestaña, (b) **Compartir** = reusa `<ShareButtons tipo="servicio" ...>` del sprint share-mobile en un sub-sheet / popover compacto, (c) **Eliminar** = dispara confirmación modal con el nombre del servicio (patrón `ConfirmDialog` ya canónico en admin). Ganancia UX: dashboard más limpio + acción destructiva con guard + feature nueva (compartir el servicio directo desde el dashboard sin ir a la ficha). Estimación: 2-3 h (overflow menu + sub-popover para ShareButtons + wiring ConfirmDialog). Pre-requisito: lanzamiento 18-11-2026 estable. Candidato natural para sprint posterior al batch perf-ficha + ServiceCard (jueves 2026-11-12).

- **[abierto · deuda menor nota PO 2026-11-10 sprint vis-bypass] VIS-MASK-DATATESTID · Reemplazar máscaras de `visual/paginas-clave.spec.ts` que usan clases Tailwind por `data-testid`** — en vis-bypass (PR #93) las máscaras del test `explorar` quedaron con selectors de clase Tailwind (`p.text-slate-500.font-medium` para el contador de resultados + `div.grid.gap-5.grid-cols-1.sm\:grid-cols-2.xl\:grid-cols-3` para la grilla). Tienen guardia `toBeVisible` previa que falla loud si el selector se rompe por refactor UI, pero son frágiles contra renombres de clases Tailwind o reorder de modifiers. Fix propuesto: agregar `data-testid="explorar-resultados-count"` a `pages/explorar.tsx:615,851` + `data-testid="explorar-grid"` a `pages/explorar.tsx:921` + actualizar los 2 `locator(...)` del spec a `[data-testid="X"]`. Cero cambio funcional, solo robustez. Estimación ~15 min. Agendable como sub-ítem del sprint FIXTURE-HYGIENE o cuando toque el próximo refactor de `/explorar`.

- **[EN CURSO · PR `hf-name-resolve` 2026-11-10] NAME-RESOLVE-NEWMSG · Email de aviso de chat dice "Tienes un nuevo mensaje de Un usuario" en vez del nombre real** — descubierto en QA #77 2026-11-10 por PO. `pages/api/notifications/new-message.ts:88-89` llamaba `getParticipantProfile(userId)` que usa cliente `supabase` anon; la tabla `usuarios_buscadores` solo tiene política `Owner full access [ALL] roles=public` → anon no puede SELECT → query devuelve null → fallback a `'Un usuario'`. Verificado prod-ro: cero mensajes de chat últimos 30 días → bug no se ha disparado aún. **Fix aterrizado en `hf-name-resolve`**: reemplazado `getParticipantProfile(userId)` por `resolveSenderName()` local que usa el `supabaseAdmin` ya instanciado en el mismo endpoint, lee SOLO `nombre` (sin exponer otros campos) con precedencia `proveedores → usuarios_buscadores → 'Un usuario'`. Test P8 en `lib/g1-new-message-name-resolve.test.ts` con 4 casos (3 positivos + 1 control negativo), todos pasan.

- **[CERRADO 2026-11-10 12:48 CLT · observación 24h cerrada 2026-11-11] RPC-C Lote 3 · REVOKE EXECUTE anon+authenticated sobre `incrementar_vistas(uuid)` en prod** — cierra Lote 3 del audit RPC-C (ver `docs/auditorias/rpc-c-20260917.md`). Precondición vistas-doble cumplida: grep productivo + revisión BD (`pg_proc.prosrc ILIKE '%incrementar_vistas%'` excluyendo la propia función) devolvió 0 callers. Estado final: `anon_execute=false, auth_execute=false, service_execute=true`. Smoke post-ejecución: PO verificó ficha incógnito en prod — carga normal con contador funcional (vía `registrar_visita`, no `incrementar_vistas`). **Observación cerrada 2026-11-11**: ventana 24h (2026-11-10T15:48 → 2026-11-11T15:48 UTC) verificada vía `supabase-prod-ro.query_logs` sobre `postgres_logs` con pattern `42501|permission denied|incrementar_vistas` → **0 eventos**. REVOKE Lote 3 OK en runtime.
  - **Procedimiento ampliado para próximos lotes RPC-C** (nota PO 2026-11-10): antes del REVOKE, revisar callers no solo con grep de código productivo sino también con revisión de callers DENTRO de la BD: `SELECT proname FROM pg_proc WHERE prosrc ILIKE '%<nombre_fn>%' AND proname != '<nombre_fn>'`. Cubre llamados desde otras funciones PL/pgSQL que el grep de código no captura.
  - **Correción P8 del propio procedimiento**: el smoke `SELECT <fn>(...)` desde Supabase Studio **NO valida** el REVOKE porque Studio corre como `postgres` (superuser) y nunca da 42501. Para próximos lotes: smoke real debe ser con cuenta anon desde cliente externo (navegador incógnito + hit a endpoint que use la fn, o `curl` con JWT anon al endpoint REST PostgREST).

- **[abierto · post-lanzamiento deuda menor · hallazgo 2026-11-10 inventario correos] EMAIL-TEMPLATES-LIMPIEZA · 4 templates React Email en `components/Emails/` sin caller productivo** — `WelcomeEmail` (solo mock en tests), `NewMessageEmail` (solo mock en tests, endpoint usa HTML inline), `AprobacionProveedorEmail` (legacy pre-badge-f1), `RechazoProveedorEmail` (nunca activado). Decisión pendiente: (a) borrar los 4, (b) migrar `auth/welcome` + `notifications/new-message` a usar los templates para consistencia visual, (c) mantener como referencia. Estimación según opción: 30 min (a) · 2-3 h (b) · 0 (c). Ver [docs/auditorias/correos-automaticos-20261110.md](docs/auditorias/correos-automaticos-20261110.md) §Templates sin uso productivo.

- **[abierto · post-lanzamiento · nota PO 2026-11-10 QA #77] NEWMSG-STAGING-LINK-PROD · El link "Ver mensaje" del correo nuevo-mensaje desde staging apunta a `www.pawnecta.com` en vez del preview** — `new-message.ts:96` usa `process.env.NEXT_PUBLIC_APP_URL || 'https://www.pawnecta.com'`. Si la env var no está seteada en Vercel Preview scope, cae al literal prod. Fix propuesto post-launch: configurar `NEXT_PUBLIC_APP_URL` en Vercel Preview como `${VERCEL_URL}` o el dominio del preview branch; alternativa: usar `VERCEL_URL` que Vercel inyecta automático. **Impacto en prod: cero** si `NEXT_PUBLIC_APP_URL` sí está configurada con `https://www.pawnecta.com` en Production scope (confirmar con `vercel env ls`). **Prioridad: baja**, solo afecta QAs de preview — que llegue un link a prod desde staging es confuso pero no rompe nada.

- **[abierto · post-lanzamiento · nota PO 2026-11-10 QA #77] NEWMSG-ONLINE-GATE · Gate `!isRecipientOnline` del email de chat no es confiable, puede dejar pasar envíos aunque el recipient esté conectado** — `components/Chat/MessageThread.tsx:249` evalúa `isRecipientOnline = onlineUsers.has(otherUser.auth_user_id)` desde el `OnlineStatusContext` global. El sync inicial del presence de Supabase Realtime tarda ~1-5s tras suscribe → si el sender manda un mensaje en esa ventana inicial, el set `onlineUsers` está vacío y el gate deja pasar el fetch. **No es bug con impacto negativo**: que llegue un correo de más es aceptable; que NO llegue sí sería problema. **Prioridad: baja**. Fix propuesto cuando haya tiempo: esperar N segundos tras subscribe antes de evaluar el gate, o server-side verificar presence via `conversations.last_seen_*`. Ver también `SENTRY-PII` que comparte el patrón "race ventana inicial de Supabase Realtime".

- **[abierto · POST-LANZAMIENTO · decisión PO 2026-11-10 sprint home-verdad-1-3] VIS-HOME-FULLPAGE · El visual test del home solo cubre el above-the-fold; evaluar fullPage o specs por sección** — hallazgo P8 durante el workflow `visual-update-snapshots` del sprint home-verdad-1-3 (run 42881800902): PR modificó extensamente `pages/index.tsx` (eliminó testimonios, cambió 3 cards de "Por qué confiar", reescribió StepCard paso 2, eliminó sección "Proveedores que puedes conocer" completa, cambió CTA final L666), pero las PNG `home-desktop-visual-linux.png` y `home-mobile-visual-linux.png` quedaron **byte-idénticas a main**. Causa: `expect(page).toHaveScreenshot(name, SNAPSHOT_OPTS)` en [e2e/specs/visual/paginas-clave.spec.ts:203](e2e/specs/visual/paginas-clave.spec.ts#L203) **sin `fullPage: true`** → Playwright captura solo el viewport inicial (desktop 1440x900, mobile 375x812). Todos los cambios de HOME-VERDAD cayeron below-fold. Trade-off a evaluar post-launch: (a) agregar `fullPage: true` a `SNAPSHOT_OPTS` (más superficie cubierta, pero más flake potencial por contenido dinámico de secciones below-fold, baselines más pesadas); (b) dividir el spec home en N tests por sección con selectors acotados (`heroSection`, `confianzaSection`, etc.); (c) dejar igual y confiar en QA manual del PO para below-fold (status quo). Pre-requisito para decisión: comparar flakiness histórica del home vs otras páginas con fullPage. Estimación opción (a): 30 min + 1 ciclo de aprobación visual de las nuevas baselines full-height. Opción (b): 2-3h (refactor spec + locators estables por sección). Opción (c): cero esfuerzo.

- **[abierto · POST-LANZAMIENTO · nota PO 2026-11-25 sprint cola nocturna · prioridad MEDIA] VISUAL-EXPLORAR-DYNAMIC · Los tests visuales de `/explorar` (desktop + mobile) están actualmente skipeados porque la página tiene contenido 100% dinámico sin estabilizar** — aterrizado 2026-11-25 en PR #199 (vis-baseline) tras 3er slip de "visual drift" en el día (#197 + #198 + #199 rerun). El rerun del PR #199 regeneró 5 baselines nuevas y pasaron verdes para home-desktop + login-desktop + ficha-servicio-desktop, pero `/explorar` siguió fallando contra las PNGs nuevas porque la grilla de `servicios_publicados` (orden por ranking, imágenes, counters, text dinámicos) cambia en segundos entre la ejecución del workflow `visual-update-snapshots` y la ejecución del rerun del PR (en el caso del fail observado: ~38 min entre ambos, varios servicios publicados o editados durante la ventana). **Diseño test incorrecto**: snapshot pixel-perfect contra contenido dinámico sin fixture de BD controlado ni maskPattern suficiente. La máscara actual (`barraLocator` + `gridLocator`) cubre el grid principal pero el bbox del grid cambia con el número de cards visibles → pixels de borde quedan sin masking → diff. **Mitigación inmediata (aterrizada en PR #199)**: `test.skip(...)` sobre los 2 tests de explorar, comment inline apuntando a esta deuda. **Fix propuesto post-launch (2 opciones)**: (a) **maskPattern más agresivo**: extender la máscara al contenedor outer completo del area de resultados (incluyendo count, filtros, paginación), dejando solo header + filtros laterales como superficie comparable → estable pero cobertura visual del cuerpo nula; (b) **Fixture DB controlado**: antes del snapshot, insertar un seed de servicios fijos y filtrar `/explorar?__visual_fixture=1` que la página respete + cleanup post-run → cobertura visual intacta pero requiere endpoint productivo con gate + fixture SQL + teardown. **Esfuerzo**: opción (a) ~1h; opción (b) ~3-5h. **Impacto**: restaurar la capacidad de catchear regresiones visuales de `/explorar` sin falsos positivos crónicos. **Prioridad MEDIA** (no gating lanzamiento — otros 3 tests visuales siguen cubriendo home, login, ficha-servicio).

- **[abierto · POST-LANZAMIENTO · diagnóstico 2026-11-11 sesión miércoles · decisión PO 2026-11-11] ANON-RLS-PROVEEDORES · Policies con subquery a `proveedores` fallan 42501 cuando el rol efectivo es `anon` (SELECT privilege ausente)** — hallazgo del diagnóstico `permission denied for table proveedores` del 2026-11-11 (120 denies/día en postgres_logs prod, latente desde al menos 2026-11-07, NO coincide con RPC-C Lote 3). **Root cause verificado**: rol `anon` no tiene SELECT privilege sobre `public.proveedores` (verificado `has_table_privilege('anon','public.proveedores','SELECT') = false`). Las policies `contactos.proveedor_read_contactos` + `certificaciones.proveedor_crud_certificaciones` evalúan subquery `proveedor_id IN (SELECT id FROM proveedores WHERE auth_user_id = auth.uid())` → el subquery necesita leer `proveedores` → cuando el request viene con rol anon → policy explota con 42501. **Call sites afectados**: `pages/proveedor/[id].tsx:856` (certificaciones ficha pública) + `pages/proveedor/[id].tsx:907` (count contactos ficha pública). Ambos en `getServerSideProps` → SSR corre como anon key. Otras policies con mismo subquery (agendamientos, planes_visibilidad, preguntas) NO se disparan desde paths anon hoy. **Impacto visible hoy**: `contactosCount` siempre = 0 en ficha pública; certificaciones aprobadas no se muestran. **Mientras no se arregle: una certificación aprobada por admin NO aparece en la ficha pública** (hoy 0 cert aprobadas en prod, impacto visible = 0). **Reglas acordadas PO 2026-11-11 para el fix**: (a) contador de contactos solo se muestra desde `COUNT(DISTINCT auth_user_id) >= 3` personas distintas (no clicks); (b) select de certificaciones público SIN `documento_url` (bucket `documents` es privado, puede traer PII). **Opción 3 (quirúrgica, 2 call sites a `supabaseAdmin`) descartada hoy** por PO porque hoy ningún proveedor en prod tiene ≥3 personas distintas → cero fichas visibles aun con fix → sin impacto pre-launch; sube a bundle post-lanzamiento con la Opción 2 estructural. **Opción 2 estructural (sprint)**: migrar las 4 policies con subquery `FROM proveedores` a `SECURITY DEFINER function` (ej. `CREATE FUNCTION mi_proveedor_id() RETURNS uuid LANGUAGE sql SECURITY DEFINER AS $$ SELECT id FROM proveedores WHERE auth_user_id = auth.uid(); $$;` + `GRANT EXECUTE TO anon, authenticated` + reescribir policies usando `mi_proveedor_id()`). Preserva privilegio mínimo + elimina la necesidad de GRANT anon ni workarounds. Estimación: 2-3h + migration + test. Diagnóstico completo con queries de verificación queda en el chat de la sesión 2026-11-11 (auditor + PO); migrar a `docs/auditorias/anon-rls-proveedores-20261111.md` al arrancar el sprint, con las queries `has_table_privilege` + `pg_policies` + conteos de denies en `postgres_logs`.

- **[abierto · POST-LANZAMIENTO · alcance definido PO 2026-11-11 tras Lighthouse mediana] UPLOAD-IMG-RESIZE · Compresión y validación de imágenes al subir al bucket `servicios-fotos` + avatar** — hallazgo del diagnóstico Lighthouse mediana 2026-11-11: ficha `/servicio/7134e58a-...` descarga 8.2 MB en 6 imágenes (hero 944 KB + 3 galería 1.4-2.3 MB cada una + avatar 1 MB), sin ninguna optimización al momento del upload. El fix pre-launch (`perf-ficha` sprint jueves 2026-11-12) usa `<Image>` de Next.js para servir optimizado en runtime, pero el **archivo source en el bucket Supabase sigue pesando 2+ MB cada uno**.

  **Alcance post-launch (5 ítems, alcance aprobado PO 2026-11-11)**:
  1. **Compresión automática client-side antes de subir**: usar `browser-image-compression` (ya en deps `package.json`) para redimensionar a máximo **~1600 px por lado** y comprimir a **WebP o JPEG quality ~0.8**. NO rechazar fotos grandes de celular por default — solo bloquear archivos de más de **20 MB** o que no sean imagen (MIME validation).
  2. **Soporte HEIC (iPhone)**: conversión en el cliente via `heic2any` o similar lib. Si no es viable técnicamente (bundle grande, compat browser), mostrar mensaje claro al usuario explicando que HEIC no se soporta y pidiendo convertir a JPEG/PNG antes.
  3. **Tamaño mínimo** (ajustado PO 2026-11-12 post smoke perf-ficha): rechazar con mensaje amable las imágenes por debajo de **~1200 px de ancho para la foto principal del servicio** (la que renderiza como hero LCP — 1200 px cubre viewport 1440×900 en DPR 2 sin pixelado), **~800 px de ancho para las fotos secundarias** del servicio (galería thumbnails + overlays), y **~400 px** para el avatar del proveedor. Mensajes amables tipo "Esta foto es muy chica para verse bien en la pantalla principal. Prueba con una foto de más de 1200 px — la cámara del celular por default ya supera esa resolución.". Evita placeholders pixelados — el smoke PO 2026-11-12 con avatar Unsplash `?w=400` mostró que el optimizer no puede UPSCALE lo que la source no entrega.

     **Nota adicional PO 2026-11-12**: evaluar también el flow del hero cuando una foto ya subida es más chica que su container (ej. hero `h-[500px]` desktop ≈ 868 px CSS wide, pero la foto es 600 px wide). Opciones: (a) letterbox/padding con background blur de la propia foto; (b) `object-fit: contain` en vez de `cover`; (c) mostrar placeholder genérico de la categoría si la foto está debajo del umbral. Decisión UX a tomar al arrancar el sprint — la mitigación pre-upload del punto 3 arriba previene que el caso ocurra en nuevas uploads, pero el catálogo heredado puede tener fotos chicas hasta que corra el script del ítem 5.
  4. **Recorte al subir con proporción fija**: **4:3 para fotos de servicio** y **1:1 para avatar**. **Revisar si existe un componente de recorte reutilizable** antes de implementar (ej. el que usan las fichas de mascotas si tiene algo similar; grep en `components/` por `crop|resize|ImageUpload`).

     **Detalle del flow de recorte (ampliado PO 2026-11-11)**:
     - Si la foto subida **no coincide** con la proporción (4:3 servicio, 1:1 avatar), se abre automáticamente un **encuadre interactivo** donde el usuario mueve la imagen y hace zoom para elegir el crop.
     - Si el usuario **no ajusta nada**, se aplica un encuadre centrado por defecto, **sin bloquear la subida** (nunca frustrar el upload por indecisión del user).
     - Desde el panel del proveedor puede **reencuadrar después sin volver a subir la foto**: se guarda el original comprimido + los parámetros de recorte (`{x, y, width, height, zoom}`) en una columna JSON (ej. `servicios_publicados.fotos_crop_params` o similar), para que al reencuadrar no se pierda calidad por re-encodes. **Aplica también a las fotos ya subidas** (migradas con el script del ítem 5, inicialmente con default center-crop).
  5. **Script único de recompresión del catálogo existente**: `scripts/recomprimir-imgs-storage.ts` que lista objects del bucket `servicios-fotos` + `avatars`, descarga, recomprime con la misma pipeline del cliente, sube de vuelta con `upsert`. **Snapshot previo obligatorio** (dump de las URLs + metadata actual antes del run) para poder revertir si algo sale mal.

  Beneficios: reduce bucket storage (hoy acumulado desconocido, pero 20 proveedores × 5 fotos × 2 MB = ~200 MB fácil), reduce bandwidth al servir, reduce costo de optimización en Vercel Image (si existe quota paga).

  Estimación: ítems 1-4 ~4-6 h código + test unit. Ítem 5 (script recomprensión) ~2-3 h + verificación snapshot/revert. Total: **~1 día post-launch**.

  **Lo que SÍ entra ya el jueves 2026-11-12 en el fix `perf-ficha`** (pedido explícito PO 2026-11-11): **contenedores con aspect-ratio fijo + `object-fit: cover`** en hero + galería de la ficha, y en `ServiceCard` si `/explorar` entra en el mismo PR. Evita descuadres y espacios en blanco con las fotos actuales (que son 4:3 variado) + prepara el terreno para cuando UPLOAD-IMG-RESIZE fuerce 4:3/1:1 en nuevas uploads post-launch.

  Ver [docs/auditorias/lighthouse-20261111/reporte-mediana.md](docs/auditorias/lighthouse-20261111/reporte-mediana.md) para el diagnóstico de pesos.

- **[CERRADO 2026-11-11 · verificación empírica PO] Sentry `Error: Rejected` (sprint sentry-bot-noise 2026-09-08)** — PO verificó manualmente dashboard Sentry proyecto `javascript-nextjs` con búsqueda `Rejected` en últimos 7 días → **0 issues**. El doble filtro (listener `unhandledrejection` pre-Sentry.init en [instrumentation-client.ts:44-57](instrumentation-client.ts#L44-L57) + `isSwRegisterRejection` en [lib/sentryScrub.ts:91-105](lib/sentryScrub.ts#L91-L105) + `BOT_UA_RE` en el mismo scrub) cubre el bug del workbox-window auto-register con cero ingesta en la ventana observada. Cierre empírico de la deuda abierta del sprint sentry-bot-noise. **Disparador para reabrir**: cualquier reaparición del issue en Sentry con `error.value: "Rejected"` y `error.type: "Error"` → ampliar filtro con el nuevo stack pattern.

- **[abierto · POST-LANZAMIENTO · decisión PO 2026-11-10 sprint estab-e2e-tokens] STAGING-DATA-LEAK · Las suites e2e crean servicios durante los runs y staging acumula 400 servicios activos** — hallazgo P8 durante diagnóstico del fail visual `/explorar` en PR #96 (2026-11-10): `SELECT COUNT(*) FROM public.servicios_publicados WHERE activo=true` en staging devuelve **400** (vs prod ~12 con RPC paginado), **3 servicios creados post-baseline del visual test** (post 2026-11-10 15:56 UTC) y **último `updated_at` 2026-11-10 17:37:14 UTC** justo 35s antes del screenshot del fail. Confirma que las fixtures e2e crean servicios (`crearServicioCuidadoConF2`, `servicio-efimero`, etc.) y el cleanup posterior NO cierra todos los casos. Trabajo del sprint: (a) inventario exhaustivo de fixtures que hacen INSERT en `servicios_publicados` + revisar que cada una tenga su cleanup efectivo (combina con BACKLOG `FIXTURE-HYGIENE`); (b) determinar el baseline real de servicios que staging DEBERÍA tener (~N por categoría × M categorías en seed + 0 por residuo de suite); (c) limpieza única con MCP staging para resetear a ese baseline; (d) auditoría del impacto: ¿los 400 servicios en staging falsean las queries de `buscar_servicios` que corren en los tests? ¿degradan el preview del `/explorar` durante QA manual del PO? **Prioridad: media** — no bloquea el lanzamiento (afecta solo CI + QA de preview, cero prod), pero causa flakes repetidos como el que motivó estab-e2e-tokens + inflando tiempos de respuesta de `buscar_servicios` en staging. Estimación: 2-4h (inventario + cleanup + verificación).

- **[abierto · POST-LANZAMIENTO prioridad alta · decisión PO 2026-11-10 post reporte campañas + inventario correos] JOURNEY-ACTIVACION · Ampliar `recordatorio-onboarding` + 4 crons nuevos para proveedores a medio camino** — alcance en [`docs/auditorias/correos-automaticos-20261110.md`](docs/auditorias/correos-automaticos-20261110.md). Verificación P8 confirma que `recordatorio-onboarding` SÍ funciona en prod (13 de 20 proveedores reales con flag poblado), pero la ventana estrecha 48h-7d deja fuera a 6 legacy (Veronica + 5 de marzo-abril) que nunca recibieron el nudge. **5 piezas del journey** (en orden de prioridad): (1) ampliar `recordatorio-onboarding` para enviar también día 14 y día 30 con flags separados `email_onboarding_d14_at` y `email_onboarding_d30_at` — recupera a los dormidos post-ventana original; (2) cron nuevo re-nudge "Confirm signup" a las 24h desde registro con `email_confirmed_at IS NULL`; (3) cron nuevo para servicios desactivados hace 7 días; (4) cron nuevo re-engagement por inactividad `last_sign_in_at < now() - 30 days`; (5) análogos para tutores, prioridad baja hasta tener tráfico tutor real. **Precondición de activación**: el PO hace outreach manual esta semana a los 9 proveedores sin servicios (8 legacy + Jorge Palominos que ya recibió nudge automático sin reaccionar). El journey post-launch se habilita después para no duplicar correos. Opt-out explícito + tabla `user_email_preferences` + vinculación con DEL-CUENTA-LEY. Estimación total: ~3 días código distribuidos entre pieza 1 (6h), pieza 2 (6h), pieza 3 (4h), pieza 4 (7h), pieza 5 (1-2 días completos cuando toque).

- **[abierto · producto post-launch 2026-09-24 · anotado desde sprint incidente-usuario-fix] TUTOR-HOME · el tutor no tiene una página propia** — hoy el tutor llega por rutas separadas: `/explorar` (home efectivo), `/mis-reservas`, `/favoritos`, `/usuario/mascotas`. No hay una vista consolidada "Mi Panel" para el tutor equivalente a la del proveedor (`pages/proveedor/index.tsx:1382` `<title>Mi Panel | Pawnecta</title>`). El único `/usuario` que existe es un redirect 307 server-side a `/explorar` ([next.config.js:207-211](next.config.js#L207-L211)), sin página real (`pages/usuario/index.tsx` no existe; solo `pages/usuario/mascotas/index.tsx`). Del sprint incidente-usuario-fix (2026-09-24) — el botón "Volver al Panel" en `/mensajes` para tutor apuntaba a `/usuario` y crasheaba en SPA navigation al matchear `[categoria]/index.tsx` con `categoria=undefined`; el fix cambia el destino a `/mis-reservas` y renombra el copy a "Volver a mis reservas" para el tutor (proveedor mantiene "Volver al Panel" → `/proveedor`). Solo anotar como deuda de producto — el rediseño formal del home del tutor (agregación de reservas próximas + mascotas + favoritos en una sola vista) queda para post-launch.

- **[abierto · producto post-launch 2026-09-22 · aceptado por PO para el lanzamiento con volumen actual] BELL-PAGINACION · Panel del bell no permite ver más allá de 50 unread + N read** — hoy con el fix BELL-150 el panel muestra top 50 unread + últimas 10 read. Badge indica el count total real (query COUNT separada). Con volumen prod actual (max 7 unread verificado 2026-09-22) el user nunca alcanza el cap; **PO acepta el comportamiento para el lanzamiento**. Post-launch, cuando el volumen crezca (más proveedores + reservas + notifs generadas), agregar "Ver más" o paginación al panel para exponer las notifs más antiguas del cap. Enfoque técnico posible: botón "Ver más" al fondo del panel que hace `.range(50, 99)` sobre la query unread + concatena al state. Alternativa: página dedicada `/notificaciones` con paginación real (ya considerada como deuda en el sprint pan-1). Estimación 1-2 días.

- **[CERRADO 2026-09-22 · sprint J-4 F2-3-CLEANUP · PR #78 · merge commit `9b58553`] F2-3-CLEANUP · fixture cron F2-3 acumulaba notifs huérfanas en `public.notifications` (metadata.agendamiento_id jsonb sin cascade)** — diagnóstico F2-3-CLEANUP midió **235 agendamientos test `[TEST-cron-*]` acumulados** (17, 21, 22 sept) + 291 notifs asociadas + 160 unread Aldo (causa raíz del fail pan-1/def3-bell-user T1/T2/T3 en CI). Root cause: `cleanupAgendamientosDeTest` en [e2e/fixtures/cron-recordatorio.ts:132](e2e/fixtures/cron-recordatorio.ts#L132) borraba solo `agendamientos`, dejando notifs con `metadata->>agendamiento_id` huérfanas (jsonb sin FK cascade). Fix aplicado: agregar step DELETE notifs por `metadata->>agendamiento_id IN (ids)` en paralelo con DELETE agendamientos (mismo patrón que `borrarServicioResiliente` de servicio-efimero.ts:169-208, sprint estab-e2e-i 2026-09-17). Limpieza única de residuos con conteo antes/después ejecutada 2026-09-22 vía MCP staging: **235 agendamientos + 291 notifs borrados**; post-op verificado con SELECT separado: Aldo **160→4 unread**, Camila **26→5 unread**, agend_test **235→0**. Nuevo `workflow_dispatch:` agregado a `ci.yml` como side-fix. Verificaciones post-merge aterrizadas en [docs/sprints/bloque-j-4.md](docs/sprints/bloque-j-4.md).

- **[CERRADO 2026-09-22 · sprint auth-mail-phish · commit `1ca6c73` · PR #77 (rama `auth-mail-phish`, HOLD hasta que J-4 destrabe)] AUTH-MAIL-PHISH · Plantillas Supabase Auth default en inglés disparaban banner phishing en Gmail** — hallazgo PO 2026-09-21: reset de contraseña con cuenta tutor real → Gmail marcaba banner rojo pese a SPF/DKIM/DMARC PASS. Cerrado 2026-09-22 14:02 CLT tras PO pegar las 6 plantillas en prod desde `1ca6c73` y verificar reset real desde Gmail sin banner. Asunto `Restablece tu contraseña de Pawnecta`, From `hola@pawnecta.com`, DMARC PASS `p=quarantine`, CTA aterriza en `pawnecta.com/reset-password`. Estado previo prod: Confirm sign up traía plantilla residual 2024 (backup PO `prod-pre-confirm-signup.html`), las otras 5 en default inglés. **Tag `auth-mail-phish-20260922` se pondrá sobre el merge de PR #77 cuando J-4 destrabe los specs pre-existentes** (bell + cue-1 + conviene) — no se mergea por AUTH-MAIL-PHISH; el sprint cerró con acta hoy, las plantillas viven en Dashboard prod ya independiente del merge. Ver acta [docs/sprints/auth-mail-phish.md](docs/sprints/auth-mail-phish.md).

- **[CONVIENE · decidir con fecha de lanzamiento 2026-09-22] AUTH-LINK-PROPIO · Correos Auth con enlaces a dominio propio sin plan Pro** — alternativa a AUTH-CUSTOM-DOMAIN (que requiere Pro). Redactar las 6 plantillas con `{{ .SiteURL }}/auth/confirm?token_hash={{ .TokenHash }}&type={{ .Type }}` + agregar ruta de servidor `/auth/confirm` (Next API o Page) que reciba el `token_hash` + `type`, valide con `supabase.auth.verifyOtp({ token_hash, type })` server-side, y redirija a la landing correspondiente. Efecto: los correos ya no muestran links a `ouezpeeiwjwawauidrqq.supabase.co` (link visible plano = `pawnecta.com/auth/confirm?...`). Cierra el signal visual anti-phishing sin depender de Pro. Estimación: 1 día (ruta + verifyOtp + smoke). Riesgos: cualquier edge case donde `verifyOtp` server-side difiera del flow default de Supabase (session-cookie SSR, PKCE, refresh); mitigable con pass positivo por template en staging antes de prod.

- **[CONVIENE · alternativa a AUTH-LINK-PROPIO, no adicional · disparador "plan Pro activo"] AUTH-CUSTOM-DOMAIN · Enlaces de correos Auth por `auth.pawnecta.com` en vez de `supabase.co`** — Custom Domain add-on de plan Pro (`Dashboard → Settings → Custom Domain`). Fix estructural del signal visual anti-phishing sin escribir código de auth. Reemplaza AUTH-LINK-PROPIO si se activa el plan Pro por otra motivación (Custom SMTP dedicado, quotas mayores, drain logs).

- **[CONVIENE · chico 2026-09-22] SITE-URL-WWW · Alinear Site URL de Auth prod al dominio canónico `https://pawnecta.com`** — hoy Site URL de Auth prod dice `https://www.pawnecta.com` (con www) pero el dominio canónico es `https://pawnecta.com` (apex; www redirige a apex, verificado por PO). Cambio en `Dashboard → Auth → URL Configuration → Site URL` de prod. **Auditoría de superficie afectada por el cambio** (grep 2026-09-22 sobre repo):
  - **Plantillas de correo Auth**: las 6 declaran `{{ .SiteURL }}` como "otras disponibles"; **cero la referencian en el HTML del CTA**. Todos los callers pasan `redirectTo` explícito a Supabase → Site URL solo actúa como fallback si algún caller futuro lo omitiera.
  - **Callers Auth con `redirectTo` explícito hoy** (cero dependencia del fallback Site URL):
    - `pages/forgot-password.tsx:27-32` → `window.location.origin/reset-password`.
    - `pages/api/auth/signup.ts:92,100` → `${NEXT_PUBLIC_SITE_URL}/email-confirmado`.
    - `components/LinkedInAuthButton.tsx:29` → `window.location.origin/email-confirmado`.
    - `components/GoogleAuthButton.tsx:36` → `window.location.origin/email-confirmado`.
    - `e2e/fixtures/signupLink.ts:111` → override o `PLAYWRIGHT_BASE_URL/email-confirmado`.
    - `scripts/smoke-auth-templates.ts` → URL preview staging hardcoded.
  - **Envs de Vercel prod que hardcodean `https://www.pawnecta.com` como fallback** (distintas de Site URL de Auth Dashboard; siguen usando www para consistencia con dominio actual — no bloquean el cambio de Site URL Auth):
    - `NEXT_PUBLIC_SITE_URL` fallback → `pages/api/auth/signup.ts:92`, `pages/api/cron/recordatorio-reserva.ts:120`, `pages/api/cron/recordatorio-onboarding.ts:36`, `pages/api/cron/recordatorio-mensajes.ts:86`, `pages/api/cron/invitacion-resenas.ts:74`.
    - `NEXT_PUBLIC_APP_URL` fallback → `pages/api/notifications/new-message.ts:96`.
  - **Impacto medible del cambio Site URL Auth**: 0 plantillas de correo (todos callers pasan `redirectTo` explícito). Cambio seguro sin regresión demostrable. Recomendación paralela: alinear `NEXT_PUBLIC_SITE_URL` y `NEXT_PUBLIC_APP_URL` en Vercel prod a `https://pawnecta.com` cuando se decida el sprint — cero código, solo env vars + redeploy (regla P4).

- **[producto · post-lanzamiento o antes si el launch es a la vuelta 2026-09-22] SHARE-PROV · Compartir el perfil del proveedor** — botón "Compartir mi perfil" en panel proveedor (`/proveedor`) con 3 opciones: WhatsApp prellenado (`https://wa.me/?text=...`), copiar enlace al portapapeles (Clipboard API), y share nativo (`navigator.share`) en mobile. Perfil de proveedor (`/proveedor/[id]`) recibe Open Graph tags (og:title = nombre + categoría, og:description = comuna + bio corta, og:image = foto_perfil). Evento GA4 `perfil_compartido` con dimensiones canal (whatsapp/copy/native) + rol (proveedor). Estimación: 1-2 días (componente ShareButton + og-tags SSR + evento GA + smoke visual). Racional: los proveedores que ya trabajan orgánicamente (~9 publicados en prod con actividad) necesitan compartir su ficha por WhatsApp; hoy no hay ergonomía para eso.

- **[abierto · sprint auth-mail-phish 2026-09-22] NOTIF-FROM-HARDCODE · `pages/api/notifications/new-message.ts:100` hardcodeaba `notificaciones@pawnecta.com`** — casilla que rebotaba respuestas ("dirección no encontrada") hasta 2026-09-22 en que el PO creó el alias en Zoho sobre el buzón `contacto@`. Fix aplicado en el mismo sprint: reemplazo del hardcode por `EMAIL_NOTIFICATIONS_FROM` con fallback a `EMAIL_FROM` (que apunta a `hola@pawnecta.com`, receptor confirmado desde 2026-09-21). Cierra superficie: incluso si en el futuro se cambia la casilla de notificaciones, un env var lo cubre sin tocar código.

- **[CONVIENE · abierto 2026-09-22 sprint auth-mail-phish] AUTH-HARDENING · Endurecer configuración del proveedor Email de Supabase Auth prod antes del lanzamiento** — dos toggles del Dashboard Supabase Auth prod que endurecen la superficie de cuentas ante ataques comunes. Anotar y revisar antes del launch; no cambiar ahora sin decidir con el PO.
  - **"Require current password when updating"**: hoy apagado en staging (verificado 2026-09-22 durante sprint auth-mail-phish); verificar estado en prod y decidir si activar. Con el toggle ON, `updateUser({email, password, ...})` desde una sesión activa pide la contraseña actual antes de aplicar el cambio → mitiga account takeover por sesión secuestrada (cookies robadas, XSS transversal). Ubicación: `Dashboard → Auth → Providers → Email → Sign Up settings`.
  - **"Prevent use of leaked passwords"** (add-on plan Pro): bloquea contraseñas conocidas en breach databases (HaveIBeenPwned) al signup + al update. Disparador: **"plan Pro activo"** (mismo que AUTH-CUSTOM-DOMAIN). Costo: +overhead de una lookup HIBP por password change/create; alto valor defensivo.

- **[CERRADO 2026-09-21] DMARC · Registro TXT `_dmarc.pawnecta.com` configurado con `p=quarantine` y `rua`/`ruf` a `dmarc-reports@pawnecta.com`** — PO creó los alias `hola@` y `dmarc-reports@` en Zoho el 2026-09-21. Verificado con mxtoolbox + cabeceras Gmail (SPF/DKIM/DMARC PASS). Cierra higiene DNS que faltaba pre-launch.

- **[abierto · disparador "un mes de reportes DMARC limpios"] DMARC-2 · Subir política DMARC de `p=quarantine` a `p=reject`** — anotado 2026-09-21 con la configuración inicial DMARC. Con reportes limpios durante un mes (recibidos en `dmarc-reports@pawnecta.com`, revisar `rua` semanal), subir la política a `p=reject` para que los proveedores de correo destinatario rechacen (no solo cuarentenen) cualquier correo que falle DMARC. Es el endgame estándar de una política DMARC saludable.

- **[CERRADO 2026-09-21 · sprint LINK-CONFIRM-EMAIL · PR #76 · commit `af0b0c7`] Verificación P8 del helper `signupLink.ts` — approach runner con Supabase Secret Key nueva (sin tocar código productivo)** — pedido PO 2026-09-21 tras el FRENO al planteo original (que hubiera reemplazado `admin.generateLink` en `pages/api/auth/signup.ts`, cambiando el correo real que reciben proveedores en producción). Approach aprobado: helper del RUNNER (no productivo) `e2e/fixtures/signupLink.ts` que llama `admin.generateLink({type: 'magiclink'})` desde el test-runner con la Supabase Secret Key nueva de STAGING (`E2E_SUPABASE_SERVICE_KEY` = `sb_secret_...`, cargada por PO como GitHub secret). El helper trae **dos guards estrictos**: (1) URL debe contener el ref del proyecto staging `jmtadvdkicyylcwjcmcl`, sino abort loud; (2) Key debe empezar con `sb_secret_` (formato nuevo Secret Key), rechaza legacy JWT `eyJ...` y project keys `sbp_...`. Cero import desde código productivo (`pages/`, `lib/`, `components/`). Cero `console.log(key)` — `maskKey()` solo emite los primeros 12 chars + `…`. **Verificación P8 en 4 tests** (`e2e/specs/link-confirm-email/p8-positivo-y-negativo.spec.ts`) todos verdes en run [35672321804](https://github.com/petmatecl/petmate-landing-mvp/actions/runs/35672321804):
  - **POSITIVO** — POST `/api/auth/signup` (con bypass Vercel Deployment Protection pre-navegado) → `admin.generateLink` genera action_link válido (URL con `?token=` + `type=magiclink|signup|recovery|invite`) → `page.goto(link)` aterriza en `/email-confirmado`. 8.7s.
  - **NEGATIVO key inválida** — `sb_secret_` + 48 chars basura → helper throwea con mensaje claro (401/invalid), cero timeout. 63ms.
  - **NEGATIVO guard 1** — URL no-staging → abort antes de fetch. 1ms.
  - **NEGATIVO guard 2** — key con prefix `eyJ` (legacy JWT) → abort antes de fetch. 2ms.
  Los 4 checks del PR verdes (Vercel deployment, Vercel Preview Comments, `typecheck-and-build`, `Playwright suite error-audit`, `Playwright suite F2`). Cero leak del secret en logs (GitHub Actions lo enmascara automático a `***`). Flujo de correo de prod (bienvenida Resend con `confirmationUrl`) **NO se tocó** — el helper del runner es orquestador independiente. **Impacto en J-4**: cero tests destrabados directamente — grep en los 4 archivos con `[ci-pipefail-*]` fixmes (`error-audit/c5-l92-upload-orphan`, `launch-l1/tim1-session-timeout-reorder`, `pan-1/def7-recordatorio-title`, `tipo-b/lote-1-proveedor-dashboard`) confirmó cero dependencia de `signup`/`admin.generateLink`/`generateSignupLink`; todos los J-4 usan storage state pre-confirmado. El helper queda como cimiento para futuros tests de signup-flow (spec `signup-flow/confirmar-email.spec.ts` a construir en un sprint separado).

- **[CERRADO 2026-09-12 · sprint conviene · commit d320ea3 (merged PR #26 → c888fb4) · tag `conviene-prod-20260912`] RES-MASC · Selector de mascota del tutor no filtra por especie/tamaño aceptado del servicio** — Aldo (tutor) reservó el paseo de Eduardo (servicio con `acepta_perros=true` únicamente) y el modal `SolicitarAgendamientoModal` **permitió elegir a Freddie (gato)**. Fix aterrizado: `SolicitarAgendamientoModal` recibe props nuevas `aceptaPerros / aceptaGatos / aceptaOtras` (defaults true por retrocompat) y filtra el fetch `.from('mascotas')` por el tipo de mascota. Reset defensivo de `mascotaId` cross-servicio. `ServiceDetailView` pasa `service.acepta_perros/gatos/otras` al modal. Cero cambio BD. Test navegable en `e2e/specs/conviene/estado-actual.spec.ts` [RES-MASC] con fixture inline (perro + gato para Camila sobre servicio solo-perros) verde en run [34698549640](https://github.com/petmatecl/petmate-landing-mvp/actions/runs/34698549640) — gato con `toHaveCount(0)`.
  - **Tamaño no incluido** — el fix cubrió especies (perros/gatos/otras). Filtrar por `tamanos_aceptados` queda como deuda separada si aparece caso real (`mascotas.tamano` es text nullable, muchas fichas sin tamaño registrado; agregar el filtro ahora ocultaría mascotas sin tamaño de todos los servicios que sí especifican rango — peor UX que el bug original).

- **[CERRADO 2026-09-12 · sprint conviene · commit d320ea3 (merged PR #26 → c888fb4) · tag `conviene-prod-20260912`] MAIL-MASC · Email al proveedor + vista de reserva en panel NO incluyen la mascota** — verificado por PO en primera reserva real prod. Fix aterrizado en 3 piezas:
  1. **Email template** (`AgendamientoProveedorEmail.tsx`): acepta prop nueva `mascotaLabel?: string | null` y renderea Row "Mascota" en el listado cuando viene poblada. Cero cambio a las otras rows.
  2. **Endpoint** (`pages/api/agendamientos/notify-proveedor.ts`): extiende query con join `mascota:mascotas!agendamientos_mascota_id_fkey(id, nombre, tipo)` + resuelve `mascotaLabel` server-side con precedencia: ficha real (`"Firulais (perro)"`) → texto libre (`tipo_mascota_texto`) → null. Prop pasado al template.
  3. **Panel proveedor** (`pages/proveedor/index.tsx` L2639): ya renderea `FichaMascota` desde sprint `fichas-de-mascotas` — cero cambio, verificado en el sprint conviene por grep.
  Test structural en `e2e/specs/conviene/estado-actual.spec.ts` [MAIL-MASC] con fs-grep sobre template + endpoint bloquea regresión de las 3 conexiones (prop declarada + Row renderiza + join en query + push del prop al template). Verde en run [34698549640](https://github.com/petmatecl/petmate-landing-mvp/actions/runs/34698549640).

- **[CERRADO 2026-09-09 · decisión de producto PO tras primera reserva real prod] Sin email al tutor por su propia cancelación** — cuando un tutor cancela su reserva, NO se le envía email de confirmación de la acción propia. El tutor sabe que canceló (lo hizo activamente desde el modal); el email sería ruido. Los emails de cancelación siguen aplicando para la contraparte (proveedor recibe aviso cuando el tutor cancela; tutor recibe aviso cuando el proveedor cancela). Comportamiento intencional, no falta feature. Anotado por claridad tras la primera reserva real prod donde apareció la duda.

- **[abierto — DESPUÉS del lanzamiento, deuda UX, detectado 2026-09-09 tras primera reserva real prod] MIS-RESERVAS-TABS · Pestañas Próximas/Pendientes/Historial de `/mis-reservas` necesitan más contraste y peso visual** — hallazgo PO tras usar la vista como tutor real. Las 3 pestañas leen apagadas contra el fondo; cuesta identificar en qué tab está el user activamente. Fix propuesto (no diseñar ahora): mayor peso del label activo (bold + color accent + subrayado o pill background), separación clara del inactivo (slate-400 vs slate-800). Sprint chico UX ~30min. Sin urgencia hasta que aparezca un patrón de tutores confundiéndose.
  - **Sprint conviene (2026-09-12) — SIGUE ABIERTO como deuda UX real.** El item entró al Paso 0 diagnostic para verificar si el markup base ya cumplía (`activeTab` + `border-b-2` presentes desde sprint PRODUCTO-2 PD2). Test skip por scaffolding (suite sin service_role para bypass RLS del insert de reserva fixture — imposible verificar aria-selected/className sin renderizar tabs, que requieren reservas del user). Veredicto: código estructural OK; refinamiento de peso visual sigue siendo pendiente cuando el PO lo asigne.

- **[abierto — dato operativo PO, NO tocar código] DATO-EDU · Teléfono de Eduardo en su perfil es placeholder `+56912345679`** — llega tal cual al tutor cuando toca "Contactar al proveedor". Gestión del PO con Eduardo directamente. Anotado sin acción de código.

- **[abierto — DESPUÉS del lanzamiento, deuda UX del editor] EDITOR-UX · Editor de servicio, secciones Agenda / Excepciones / Mascotas con poca separación visual + hints largos** — hallazgo PO 2026-09-09. Los textos de ayuda de franjas y excepciones son párrafos largos que se leen como copy, no como ayuda. Fix propuesto: reducir a una línea de hint + llevar el detalle a tooltip. Adicionalmente, el hint del toggle "Habilitar reservas" ("Confirmas o rechazas cada solicitud desde tu panel") es **falso cuando la agenda real está activa** — debe cambiar según el estado del segundo toggle. **Este último punto (hint dinámico) va al mini-sprint `agenda-categorias`** ya en cola.

- **[abierto — mini-sprint agenda-categorias, encolado después de L1, decisiones producto PO 2026-09-09]** Tres decisiones aprobadas + una adición (EDITOR-UX arriba):
  1. **Ampliar `CATEGORIAS_BLOQUE_HORARIO_F1`** con `fotografia`, `retratos`, `etologia` (servicios de sesión con duración fija). Verificar que ninguna tenga campo específico que choque con la agenda (ej. `horario` texto libre); si lo tiene, apagarlo cuando la agenda real esté activa, como ya hace el hint del bloque C con el bloque A.
  2. **Toggle "Habilitar reservas"**: ocultarlo cuando la categoría NO admite F1 ni F2; en su lugar, línea informativa causa-neutral: "En esta categoría los tutores te envían solicitudes y las respondes desde tu panel."
  3. **Modal legacy "Solicitar servicio"**: reemplazar `<input type="datetime-local">` nativo por el date picker del proyecto (react-day-picker, ya en uso en F2) + selector de hora en pasos de 30 min. Copy y validaciones sin cambios. **Condición de parada**: si implica cambiar el formato que reciben los endpoints o los emails, detener y reportar.
  4. **Adición del hint dinámico** (del ítem EDITOR-UX arriba): el hint del toggle "Habilitar reservas" cambia según estado del segundo toggle — cuando agenda real ON, el hint debe reflejar el flujo instant-book.

- **[CERRADO 2026-09-04 · sprint z-index-maps · verificado 2026-09-12 sprint conviene] MAP-1 · Mapa de /explorar escapa su stacking context al hacer scroll y se monta sobre el Header** — descubierto por PO **2026-09-04** durante smoke del sprint map-tiles (bug preexistente en prod, no del sprint). Al hacer scroll en `/explorar` con la vista de mapa activa, el mapa Leaflet se despega del contenedor y **tapa la franja superior "Estamos construyendo Pawnecta", los links Blog + Explorar servicios, el botón Ingresar, y los CTAs "Soy tutor" + "Soy proveedor"**. Usuario pierde acceso a navegación y a los 2 CTAs principales de conversión del sitio con un gesto trivial (scroll). En producción, vista pública más visitada. Independiente de qué proveedor de tiles use el mapa (bug reproducible con OSM directo que ya está en /explorar hoy).
  - **Causa técnica probable**: Leaflet usa z-indexes internos altos por default (`.leaflet-tile-pane`=200, `.leaflet-overlay-pane`=400, `.leaflet-popup-pane`=700, `.leaflet-control`=800). Estos son relativos al stacking context del contenedor del mapa. Si el contenedor no establece su propio stacking context, los z-indexes internos "escapan" al context superior y pueden superar el `z-40` del Header sticky.
  - **Cobertura verificada de los 3 componentes de mapa del proyecto** (auditor 2026-09-04):
    - **CaregiverMap** [components/Explore/CaregiverMap.tsx:111](components/Explore/CaregiverMap.tsx#L111): wrapper `relative overflow-hidden` **sin z-index ni isolate** → **NO establece stacking context** → **bug confirmado**.
    - **LocationMap** [components/Shared/LocationMap.tsx:38](components/Shared/LocationMap.tsx#L38): wrapper con `className="isolate"` + `style={ position:'relative', zIndex: 0 }` → **SÍ establece stacking context** → **inmune al bug**. El autor de este componente conocía el patrón.
    - **LocationPicker** [components/Shared/LocationPicker.tsx:143](components/Shared/LocationPicker.tsx#L143): wrapper `relative overflow-hidden` sin z-index ni isolate → **mismo patrón vulnerable que CaregiverMap** → **BUG CONFIRMADO 2026-09-04** durante smoke sprint carto-key. En dashboard sección Ubicación, el mapa se monta sobre el botón "Guardar Cambios" de la barra inferior — **el botón queda tapado por el mapa**. Es PEOR que el caso /explorar (donde tapa navegación): acá tapa el botón que el user necesita para persistir lo que acaba de editar. **El sprint del z-index cubre confirmadamente CaregiverMap + LocationPicker (los 2 sin isolate). LocationMap queda fuera del alcance del fix — ya tiene el patrón correcto.**
  - **⚠️ EL MODELO YA ESTÁ EN EL PROYECTO — LEER ANTES DE ARRANCAR**: el sprint es **copiar la fórmula ya funcional de [LocationMap:38](components/Shared/LocationMap.tsx#L38)**, no inventar solución. Ese componente aplica `className="isolate"` + `style={{ position: 'relative', zIndex: 0, overflow: 'hidden' }}` y es inmune al bug reportado. La solución literal es traer esos dos atributos al wrapper de CaregiverMap (línea 111) y LocationPicker (línea 143). Cero cambio funcional del mapa, cero decisión de diseño, cero riesgo — es transcripción directa de patrón que ya vive en producción sin bug. Smoke visual = scroll en /explorar hasta llegar donde antes tapaba el Header → Header sigue visible.
  - **Smoke crítico al abrir**: scroll en /explorar con mapa activo → header sigue visible. Scroll en dashboard del proveedor con picker de ubicación abierto → header sigue visible. Popups + controles del mapa (zoom, atribución) siguen visibles y clickeables. Móvil + desktop.
  - **Familia del bug**: es el mismo antipatrón del backdrop del NotificationBell resuelto en sprint notifs-panel C7a — stacking context mal resuelto que se resolvió con portal al `document.body`. Acá la resolución probable es distinta (isolate al wrapper, no portal) porque el mapa es contenido, no overlay.
  - **Sprint chico dedicado** (~30 min), post-sprint map-tiles. Cero interacción con qué proveedor de tiles se use (independiente del URL).
  - **Verificación 2026-09-12 sprint conviene** — el item entró al Paso 0 diagnostic (regla PAN-1) para verificar el estado real. Grep sobre los 3 componentes de mapa confirmó `isolate` + `zIndex:0` presentes en todos: `CaregiverMap.tsx:132`, `LocationPicker.tsx:152`, `LocationMap.tsx:50`. Test navegable skip por scaffolding (`.leaflet-container` no monta en `/explorar` dentro de 15s — mapa condicional / lazy). Fix estructural aterrizado en sprint z-index-maps ya cerrado; el conviene solo confirmó cierre por grep. Tag `conviene-prod-20260912` incluye la verificación.

- **[abierto — PRIORIDAD ALTA] Mapa en modo degradado por falta de API key** — pedido de PO **2026-09-04** (durante smoke del sprint role-degradation). Observado en producción, `/proveedor/ed384fc0-826f-44e9-bedf-f03f4eb68ca3` sección Ubicación: el mapa renderiza con la marca de agua **"API KEY REQUIRED"** repetida por todo el fondo + link `carto.com/basemaps/apikey`. El proveedor de tiles rechaza la petición por falta de autenticación.
  - **Consecuencias**: (a) cualquier persona que mire un perfil de proveedor ve un cartel técnico en inglés atravesando el mapa — impresión de sitio roto; (b) si el proveedor de tiles corta el servicio por límite de uso, el mapa puede dejar de cargar del todo.
  - **A investigar cuando se abra**: qué proveedor de mapas usa el proyecto (probable react-leaflet con tiles CARTO por el link), si la clave nunca se configuró o si venció, plan gratuito con límites (CARTO tiene tier gratuito con quota), dónde va la variable de entorno (probable `NEXT_PUBLIC_*` para uso client-side).
  - **Contexto**: PO lo notó mirando el perfil de un proveedor nuevo que se registró en prod — **hay actividad orgánica**, conviene que el perfil se vea bien.
  - **DECISIÓN 2026-09-04 (revisada dos veces — anotable en el acta del futuro sprint)**: Opción A (conseguir API key CARTO), NO Opción B (migrar a OSM directo). Primera lectura del PO privilegió B (sin claves, unifica estilo con /explorar, cero dependencia). Auditor arrancó ejecución en rama `map-tiles` (SHA `caf3972` en remoto, NO mergeada). PO hizo comparación justa **misma zona (Las Condes)** en prod (CARTO) vs preview (OSM) y revirtió: CARTO se ve mejor para el bloque Ubicación (menos ruido, colores suaves, círculo verde del área aproximada resalta; OSM lo hace competir con calles naranjas + nombres de vías). La primera comparación era inválida — miró perfiles de zonas distintas. Costo asumido conscientemente: CARTO retira raster en algún momento → sprint futuro obligatorio (ver entrada nueva más abajo). Prefiere el sitio se vea bien HOY con proveedores reales publicados y pagar migración cuando toque. **Ejecución cuando llegue la clave del PO**: branch nueva desde main (NO reusar `map-tiles`), `NEXT_PUBLIC_CARTO_KEY` env var, agregar `?key=${...}` a URLs de tiles en LocationMap + LocationPicker, key en Vercel Prod + Preview + Development, smoke completo (mismo perfil sin marca de agua + attribution visible + picker con F5 persistencia).

- **[abierto — PRIORIDAD MEDIA, trigger cuando CARTO anuncie retirement de raster tiles] Migrar de tiles raster CARTO a alternativa estable** — anotado 2026-09-04 tras decisión revisada del PO de mantenerse en CARTO con API key (Opción A del sprint map-tiles). CARTO está retirando activamente sus raster basemaps públicos (`basemaps.cartocdn.com/rastertiles/*`), sustituyéndolos por vector basemaps. Timeline oficial no confirmado, pero avisos internos de CARTO en 2024/2025 indican que raster tiles quedarán deprecated. Cuando aterrice el aviso oficial o el servicio empiece a degradar, hay que migrar.
  - **Trabajo YA HECHO como plan B**: la rama `map-tiles` (SHA `caf3972` en remoto — **NO borrar**) tiene la migración a OpenStreetMap directo lista para mergear. 3 líneas de código + 1 texto de attribution en 2 archivos (LocationMap + LocationPicker). Verificado build P1.1 exit 0. Si CARTO corta antes de tiempo, mergear esa rama es cuestión de minutos + smoke visual.
  - **Otras alternativas si OSM no alcanza cuando llegue el momento**: Stadia Maps (free 200k tiles/mes con API key, estilos Alidade/Stamen similares a Voyager), Mapbox (free 50k map loads/mes con API key, estilos muy pulidos). Ambas requieren decisión de estilo visual + registro + env var + costo si crecemos mucho.
  - **Trigger**: (a) email/blog post oficial de CARTO anunciando deprecation date, (b) primer degradation observable (tiles rotos, latencia alta, tile subset faltante), (c) decisión proactiva de reducir dependencia externa. Cualquiera venga primero.
  - **Costo estimado**: sprint chico (~30 min) si se elige OSM (rama ya lista); ~1-2 horas si se elige otro proveedor (registro + env var + comparación visual).

- **[CERRADO 2026-09-04 · sprint volver-fix · verificado 2026-09-15 sprint prelaunch] Botón "Volver" del perfil de proveedor lleva fuera del sitio** — descubierto por PO 2026-09-04 en `/proveedor/ed384fc0-826f-44e9-bedf-f03f4eb68ca3`. Fix aterrizado 2026-09-04 en tag `volver-fix-prod-20260904`: `pages/proveedor/[id].tsx:257-263` chequea `document.referrer.startsWith(window.location.origin)` — si `sameOrigin` → `router.back()`, sino `router.push('/explorar')`. **Sprint prelaunch 2026-09-15**: agregado test navegable `[VOL-1-EXT]` al spec `estado-actual.spec.ts` con `addInitScript` que monkeypatch `document.referrer = 'https://www.google.com/'` — asserta redirect a /explorar (no `history.back()` a Google). Complementa `[VOL-1]` (referrer interno → `router.back()`). Ambos verdes.
  - **Impacto**: alto para tráfico orgánico. Alguien que llega desde Google a un perfil, tocando "Volver" esperando ver más proveedores del sitio → **se va**. Es camino de salida en página de conversión (perfil de proveedor es donde el usuario evalúa si contactar).
  - **Fix propuesto para cuando se abra**: (a) opción simple — "Volver" siempre navega a `/explorar`; (b) opción con memoria — usar `router.back()` solo si `document.referrer` es del mismo origen (`window.location.origin`), sino fallback a `/explorar`. La (b) preserva UX del usuario que navegó dentro del sitio + protege al que llegó de afuera. Ambas son cambios chicos.
  - **A verificar al abrir**: en qué componente vive el botón (grep `Volver` + `router.back` en `pages/proveedor/[id].tsx` + componentes que renderea), y si el mismo patrón está en otras páginas del sitio (perfil de servicio, ficha de reserva, etc). Si sí, generalizar el fix.
  - **Sprint chico** (~30 min-1h). Prioridad media-alta por el impacto en tráfico orgánico + los 9 proveedores publicados con actividad real que se están mirando desde Google.

- **[CERRADO 2026-09-04 · sprint popup-fix (inline) · REFACTORIZADO 2026-09-15 sprint prelaunch a token del sistema de diseño (MAP-4)] Botón "Ver perfil completo" del popup del mapa `/explorar` con texto poco legible** — detectado por PO 2026-09-04. Fix inicial (2026-09-04, commit `422dd9b`): `!text-white` inline con Tailwind `!` prefix — override `!important` inline supera especificidad de `.leaflet-container a { color: #0078A8 }` de Leaflet default. Refactor 2026-09-15 sprint prelaunch: el override se movió de inline a `styles/globals.css` como regla token-based `.leaflet-container a[class*="bg-accent-"] { color: white; }` que cubre todos los CTAs sobre fondo `accent-*` dentro de containers Leaflet sin necesitar `!important` inline por componente. `CaregiverMap.tsx:296+` limpiado de `!` inline (defensa en profundidad ya vive en globals.css). Cero cambio funcional en prod, único cambio semántico es que el próximo CTA con `bg-accent-*` en un popup del mapa hereda el fix automáticamente.
  - **Fix probable**: revisar la clase del texto del botón en el HTML del popup (JSX del `<Popup>` en `components/Explore/CaregiverMap.tsx` ~línea 169+). Reemplazar `text-white/N`, opacity reducida, o token de color equivocado por `text-white` pleno. Cero cambio funcional, solo tokens.
  - **Al abrir, verificar también**: si el mismo problema (verde-sobre-verde, texto claro sobre fondo verde) aparece en otros botones del sitio. Grep de patrones `text-white/\d+`, `text-emerald`, `text-accent` sobre `bg-emerald`/`bg-accent` en botones. Si aparece en varios sitios, es sprint de higiene de sistema de diseño más amplio, no fix puntual.

- **[abierto — prioridad media, ¿duplicación o intencional?] Auditoría rutas `/admin` — hub con pestañas vs 4 subrutas separadas** — detectado por PO 2026-09-04 al smokear toasts en `/admin/proveedores`. El PO observó que `/admin` (hub) y `/admin/proveedores` son **páginas distintas con interfaces distintas** para el mismo dominio (proveedores).
  - **Estructura real del proyecto** (verificado por auditor 2026-09-04):
    - `pages/admin.tsx` — hub con pestañas: **Métricas**, **Conversión**, **Moderación** (usa `ProveedorApprovalList`), **Proveedores**, **Feedback**. Cada pestaña renderiza componente distinto de `components/Admin/`.
    - `pages/admin/evaluaciones.tsx` — página aparte, moderación de evaluaciones (columnas propias).
    - `pages/admin/notificaciones.tsx` — página aparte.
    - `pages/admin/proveedores.tsx` — página aparte (usa `GestionProveedores`), columnas comuna/fecha/RUT + botones "Marcar placeholder" y "Suspender".
    - `pages/admin/servicios.tsx` — página aparte, moderación de servicios.
  - **Observación del PO**: `/admin` tab Proveedores muestra email + teléfono + servicios activos + estado. `/admin/proveedores` muestra comuna + fecha + RUT + botones distintos. **Son 2 herramientas para lo mismo con vistas y acciones distintas**.
  - **Pregunta central abierta**: ¿intencional (dos vistas del mismo dominio, cada una con su propósito operativo — moderación de aprobaciones vs gestión de existentes) o **legacy** (una es la vieja de cuando el admin era una sola página, y la nueva es el hub `/admin` con pestañas que absorbió la funcionalidad sin retirar las viejas)?
  - **Al abrir, verificar**:
    - Historial git de cada archivo (`pages/admin.tsx` vs `pages/admin/proveedores.tsx`) — cuál nació primero, si el hub se agregó después dejando huérfanas las subrutas.
    - Enlaces internos del sitio: ¿el sidebar del `/admin` linkea a las subrutas o quedaron huérfanas de navegación (solo accesibles escribiendo la URL)?
    - Overlap funcional: ¿la funcionalidad de `/admin/proveedores` está también dentro de una pestaña de `/admin`? Si sí, es redundancia.
    - Decisión de producto: mantener las 4 subrutas por especialización operativa (más columnas, más acciones), o consolidar todo en pestañas de `/admin` para superficie única.
  - **NO tocar en el sprint toast-fix** — PO pidió solo anotar. Sprint chico dedicado post-viaje PO.

- **[cerrado 2026-09-15 sprint D-2 explorar+mapa — MAP-5]** Foto del servicio en el popup del mapa `/explorar` queda mal encuadrada — detectado por PO 2026-09-04 durante smoke z-index-maps. El sprint popup-fix del 2026-09-04 ya subió la altura de `h-28` a `h-32` y reset del margin del content. Fix restante aplicado 2026-09-15 en [components/Explore/CaregiverMap.tsx:260](components/Explore/CaregiverMap.tsx#L260): agregar `object-top` al `className` de la `<img>` del popup. El crop preserva la cabeza/rostro del sujeto (donde suele estar el foco visual) en vez del centro geométrico, cubriendo el patrón "sujeto descentrado". Cero decisión de diseño mayor. Cross-reference: el cropper interactivo al subir foto (entrada existente L529) sigue siendo el fix estructural — cuando aterrice, el proveedor centra el sujeto explícitamente y este workaround CSS se puede revertir sin regresión visible.

- **[abierto — PRIORIDAD MEDIA — decisión de diseño] Burbujas de precio del mapa `/explorar` se superponen entre sí en zonas densas** — descubierto por PO 2026-09-04 durante smoke del sprint z-index-maps. En la zona céntrica de Santiago con varios servicios cerca, las burbujas `$100k`, `$50k`, `$15k` (divIcon markers en [components/Explore/CaregiverMap.tsx:133-145](components/Explore/CaregiverMap.tsx#L133-L145)) quedan encimadas y no se leen bien. **Con 17 resultados ya se nota**; con más proveedores va a empeorar.
  - **NO es del fix del z-index** — el fix cerró la superposición del mapa contra el header/menú. Este es un problema distinto: superposición interna de markers entre sí cuando comparten coordenadas o están muy cerca. Reproducible sin el fix del z-index también, solo era menos visible antes porque otros problemas ocupaban la atención.
  - **Contexto técnico**: cada marker se posiciona con `iconSize: [56, 40] + iconAnchor: [28, 40]`. Sin lógica de decolisión, dos markers con lat/lng cercanos se pintan uno encima de otro. Los `hover:z-50` del divIcon HTML solo suben el que hoverea — no resuelven la lectura estática ni el orden inicial.
  - **Requiere decisión de diseño**, no es fix técnico directo. Opciones evaluables al abrir:
    - **Agrupar markers cercanos** (clustering) con [leaflet.markercluster](https://github.com/Leaflet/Leaflet.markercluster) o similar → un marker "cluster" con contador (ej. "5") que se expande al hacer zoom. Estándar en la industria (Google Maps, Airbnb).
    - **Desplazar markers cercanos** (spider/spread) → al haber colisión, abrir los markers en abanico visible.
    - **Mostrar un contador** en vez del precio cuando hay densidad → click revela lista de precios.
    - **Reducir el iconSize** en zoom lejano y crecer al acercar → cero clustering pero menos overlap.
  - Cada opción tiene trade-offs de UX y de esfuerzo de implementación. Sprint dedicado post-viaje PO. **Trigger para arrancar**: cuando el volumen de proveedores publicados supere ~30 (hoy 17) o cuando el PO/tráfico real reporten confusión con las burbujas superpuestas.

- **[abierto — PRIORIDAD MEDIA] Mapa en la ficha de servicio según modalidad** — pedido de PO **2026-09-04** (durante sprint carto-key, mirando el sitio en general). Hoy el mapa vive solo en `/proveedor/[id]`. Las fichas de servicio (`/servicio/[id]`) no lo tienen. **La respuesta correcta no es "sí" ni "no" — es "depende de quién se traslada"**.
  - **Casos analizados por PO**:
    - **CASO 1 — servicio a domicilio** (ej. fotografía de mascotas, servicio `52a6e060`): muestra "Zona de cobertura" con comunas (Las Condes, Vitacura, Lo Barnechea, Providencia, Ñuñoa). El proveedor va donde está el tutor → lo que importa es "¿me cubre?". Lista de comunas responde eso mejor que un mapa. **Mapa NO hace falta**.
    - **CASO 2 — servicio en el lugar del proveedor** (ej. hospedaje hogareño, servicio `c1000001`, modalidad "En la casa del cuidador"): el tutor lleva su mascota hasta allá. Muestra solo comuna "Providencia" que es grande — no es lo mismo cerca de Tobalaba que cerca de Salvador. Alguien que va a dejar su perro necesita saber si le queda cerca. **Mapa SÍ aporta y hoy falta**.
  - **Propuesta**: mostrar mapa en `/servicio/[id]` **solo cuando la modalidad implique que el tutor se traslada al lugar del proveedor**. El dato de modalidad ya existe y se muestra en la ficha → se puede condicionar sin agregar campos.
  - **A definir al abrir**:
    - Qué modalidades exactas califican. "En la casa del cuidador" seguro. Revisar catálogo completo de modalidades del proyecto (buscar en `lib/camposPorCategoria.ts` o similar) y proponer lista.
    - Si se reusa `components/Shared/LocationMap.tsx` tal cual, o necesita variante (los datos vienen del proveedor asociado al servicio, no del servicio mismo).
    - Privacidad: el `Circle` de área aproximada 1000m que ya usa LocationMap resuelve esto — cero necesidad de nuevo diseño.
    - Complementariedad con la entrada existente **"Ubicación legible del proveedor en su perfil"** (mostrar comuna + región como texto): las dos van juntas. Un tutor evaluando servicio necesita **mapa + texto de comuna**, no uno o el otro.
  - **Origen — corrección explícita del PO**: primera respuesta del PO fue "está bien como está" (mirando solo Caso 1). Al mirar Caso 2 revisó y llegó a "depende de la modalidad". **Registro explícito del cambio de opinión anotado por pedido del PO** — la respuesta simple "sí/no" habría sido incorrecta en ambas direcciones. Es evidencia del valor de pasar por varios casos antes de decidir un feature transversal.

- **[cerrado 2026-09-15 sprint E-3 header+a11y — UX-6 + a11y-3 + M-ADMIN-1..4]** Findings del walkthrough #1 (`REPORTE_UX_WALKTHROUGH_1.md`) + M-ADMIN del export interno.
  - **UX-6 chip del Header dice "AS Admin"** — el nombre `profile.nombre = "Admin"` del user Aldo se leía como si "Admin" fuera un rol. Fix aterrizado en [components/Header.tsx](components/Header.tsx): (a) `isAdmin` derivado explícito de `profile.roles.includes('admin')`; (b) `adminNav = [{ href: '/admin', label: 'Panel de administración' }]` cuando `isAdmin`, agregado al menú personal con su propio separator; (c) `rolActivo` derivado del pathname (admin → /admin/*, proveedor → /proveedor*, tutor → /favoritos, /mis-reservas, /usuario/*); (d) pill `{ROL_LABEL[rolActivo]}` en el chip cuando la cuenta tiene MÁS DE UN rol (roles únicos no muestran pill — redundante). El menú personal completo funciona como "switcher de rol" — cero botón explícito "cambiar de rol", el user navega al panel del rol que le interesa desde el menú.
  - **a11y-3 sidebar tabs proveedor sin role="tab"** — sidebar de `/proveedor` tenía `<button>` puros sin `role="tab"` ni `aria-selected` ni wrapper `role="tablist"`. Inconsistente con `/mis-reservas` PD2. Fix aterrizado en [pages/proveedor/index.tsx](pages/proveedor/index.tsx): sidebar desktop (L1403+) + mobile tabs horizontal (L1459+) ambos con `role="tablist" aria-label="Panel de proveedor"` y cada botón con `role="tab" id="proveedor-tab-X" aria-selected={activeTab === item.id} aria-controls="proveedor-tabpanel-X" tabIndex={activeTab === item.id ? 0 : -1}`. El desktop además con `aria-orientation="vertical"`. El id `proveedor-tab-mobile-X` en mobile evita colisión con el desktop cuando ambos renderean (visibility responsive). Screen readers ahora anuncian "tab, seleccionada" correctamente. Cero cambio visual.
  - **M-ADMIN-1..4** — los 4 modales inline de [pages/admin/proveedores.tsx](pages/admin/proveedores.tsx) (aprobar, rechazar, suspender/reactivar, detalle) tenían `role="dialog" aria-modal="true" aria-labelledby` pero no usaban `useModalDialog` — sin Escape + focus trap + return focus. Fix aterrizado: 4 refs distintas (`aprobarModalRef`, `rechazarModalRef`, `suspenderModalRef`, `detalleModalRef`) + 4 llamadas `useModalDialog` con `isOpen` condicionado a `modalConfig.type` respectivo. `blockClose: actionLoading` en los 3 modales con submit (aprobar/rechazar/suspender) para que Escape no cierre mid-submit. Además el botón X del modal detalle ahora tiene `aria-label="Cerrar ficha"` explícito. Mismo patrón que los 9 modales de zonab-1.

- **[cerrado 2026-09-15 sprint E-4 mapa — MAP-BURBUJAS + MAP-FICHA]** Dos items de mapa del BACKLOG.
  - **MAP-BURBUJAS** (BACKLOG L91) — burbujas de precio se superponían en zonas densas. Fix aterrizado en [components/Explore/CaregiverMap.tsx](components/Explore/CaregiverMap.tsx): clustering imperativo usando `leaflet.markercluster` (librería base) + `useMap()` de react-leaflet. **Descartado** el wrapper `react-leaflet-cluster` — declara peer `@react-leaflet/core ^3.0.0` que choca con `react-leaflet 4.2.1` (que trae core 2.x); un intento con `.npmrc legacy-peer-deps=true` fue revertido por PO ("cambia el comportamiento de npm para todo el proyecto y fuerza una librería que no declara compatibilidad con react-leaflet 4"). El componente hijo `ClusteredPriceMarkers` recibe `markers` como prop, obtiene la instancia del mapa con `useMap()`, y gestiona el `L.markerClusterGroup` en un `useEffect` — cero peer conflict, cero decoración global de npm. Config: `spiderfyOnMaxZoom: true`, `disableClusteringAtZoom: 15`, `maxClusterRadius: 40`, `chunkedLoading: true`. Popup migrado de JSX `<Popup>` → HTML string vía `marker.bindPopup(...)` (el `<Link>` de Next.js pasa a `<a href>` plano — navegación full page en click, aceptable para un CTA de popup). Los `<Circle>` de cobertura quedan sueltos como overlays (no clusterizables). Al zoom lejano el user ve "5" (contador); al hacer zoom se separan las burbujas individuales. Estándar Google/Airbnb.
  - **MAP-FICHA** (BACKLOG L101) — mapa en `/servicio/[id]` según modalidad. Fix aterrizado en [components/Servicio/ServiceDetailView.tsx](components/Servicio/ServiceDetailView.tsx): bloque "Ubicación del proveedor" con `<LocationMap>` (dynamic import sin SSR) SOLO cuando `service.detalles.modalidad.includes('casa_cuidador')` + `service.proveedor_lat != null && service.proveedor_lng != null`. Cero mapa cuando modalidad casa_tutor (proveedor va donde el tutor, comunas ya cubren) o recinto (queda backlog aparte, dirección pública debería informarse fuera del mapa aproximado). Reuse total de LocationMap con `approximate={true}` — mismo círculo ~1km del perfil `/proveedor/[id]`, cero superficie nueva. Copy de privacidad idéntico ("Área aproximada en X. La dirección exacta no se comparte públicamente").

- **[cerrado 2026-09-15 sprint E-5 notif+toasts — TOASTS-HOMOL + F2-NOTIF-0000 + NOTIF-CONTRASTE + AV-TUTOR-TRIGGER + ICON-STETHO]** Cinco items del walkthrough interno + BACKLOG.
  - **TOASTS-HOMOL** (BACKLOG L144) — el Toaster global ya usaba paleta Pawnecta (success/info/warning/error mapeados a tokens semánticos) desde Ola 2 B4 (`pages/_app.tsx:80`). Verificado 2026-09-15: cero `richColors` prop activa en el proyecto (solo strings históricos en comentarios de ServiceFormModal + BACKLOG + actas). El PO ratificó "sin preview previa" — el paleta que ya vive matches el banner verde de "Reserva confirmada al instante" (`pages/mis-reservas.tsx:928` bg-success-50/50 border-success-100 text-success-700) — misma familia de tokens success/info/warning/danger, cero nueva decisión visual. CERRADO como sobreviviente de Ola 2 B4 con spec de regresión.
  - **F2-NOTIF-0000** (BACKLOG L1229) — reservas F2 mostraban "Mañana a las 00:00" en el panel de notificaciones (F2 = rango de noches, timestamp midnight local). Fix: `lib/dateRelative.ts` agrega `sinHora?: boolean` a `FormatOpts` que omite el `HH:MM` en las 5 variantes del modo 'evento' ("Hoy", "Mañana", "Fue ayer", "El D de MMMM", "Fue el D de MMMM"). `components/Shared/NotificationBell.tsx fechaEvento()` detecta F2 por heurística `duracion_min == null && fecha_fin != null` y pasa `sinHora=true`. F1 (slot horario, duracion_min != null) sigue mostrando HH:MM del slot real. Cero cambio a callers modo 'creacion' (sinHora ignorado ahí — precisión importa).
  - **NOTIF-CONTRASTE** (BACKLOG L1231) — el contraste no-leída vs leída era demasiado sutil (solo un dot + bg-accent-50/30). Fix: `components/Shared/NotificationBell.tsx:532` agrega `border-l-2 border-accent-500` en las no-leídas + `border-l-2 border-transparent` en las leídas (mantiene el ancho para evitar shift de layout). Dos señales visuales complementarias: dot + hairline izquierdo. Anticipa el sprint del panel largo cuando llegue.
  - **AV-TUTOR-TRIGGER** (BACKLOG L692) — el `<label htmlFor="avatar-upload">` clickeable del ClientLayout (mobile) era un trigger que siempre fallaba porque `usuarios_buscadores` no tiene columna `foto_perfil`. Fix opción A aprobada por PO 2026-09-15: eliminar el label + input (ocultar hasta que exista foto de perfil para tutores). Handler `handlePhotoUpload` se preserva con `void handlePhotoUpload;` para no perder la lógica anti-huérfano de archivos (documentada) cuando se habilite la feature.
  - **ICON-STETHO** (BACKLOG L403) — la entry huérfana `especies_atendidas: Stethoscope` en el icon map ya había sido eliminada en sprint c-higiene ICO-HUER (2026-09-15) — verificado grep post-hoc, solo comentarios históricos referencian el string. Actualizado el comentario del preset etologia para reflejar el estado actual (antes decía "se deja intacto — cero uso pero cero problema"; ahora dice "fue eliminado en sprint c-higiene ICO-HUER").

- **[cerrado 2026-09-15 sprint E Bloque UX — UBI-PROV-LEG]** Ubicación legible del proveedor en su perfil — pedido de PO **2026-09-04** (mismo smoke). Hoy el bloque Ubicación muestra un círculo de área aproximada + copy "Área aproximada en Santiago. La dirección exacta no se comparte públicamente." El problema: "Santiago" es demasiado amplio — para saber dónde está realmente el proveedor hay que interpretar los nombres de calles del mapa, que pide esfuerzo y conocimiento de la ciudad.
  - **Aterrizado 2026-09-15 sprint E**: `pages/proveedor/[id].tsx` L327 muestra ahora `"{proveedor.comuna}, {proveedor.region}"` bajo el título del proveedor (línea de ubicación existente). Query en `getServerSideProps` L786 amplía el select para incluir `region` desde la vista `proveedores_publicos`. Fallback defensivo: si `region` viene null, se renderea solo la comuna (cero regresión con proveedores históricos sin region cargada — aunque los 5 reales verificados 2026-09-15 vía MCP prod tienen todos region = "Metropolitana").
  - **Decisión (a) resuelta**: la línea va bajo el título (nombre + display), reusa la línea Ubicación existente en `pages/proveedor/[id].tsx:325-328`. Cero duplicación con el bloque de mapa que sigue mostrando el círculo + copy de privacidad.
  - **Decisión (b) resuelta**: mostrar comuna+región no compromete privacidad — ambos ya viven en `proveedores_publicos` (vista pública, verificado por schema), y comuna ya se mostraba en `ServiceCard` desde antes. La región es 1 nivel arriba de la comuna, cero granularidad adicional de exposición.

- **[cerrado 2026-08-11] Email de contacto funcional en prod** — pedido de PO **2026-08-07** (Fase 8 monitor N15). Resuelto con Zoho Mail sobre DNS de GoDaddy (sin migrar nameservers, sin Cloudflare). Casillas `@pawnecta.com` operativas, Resend intacto en subdominio `send.`, DMARC relajado permite convivencia. Smoke: reserva real en prod → 2 emails Resend "Delivered". Detalle completo en [REPORTE_EMAIL_CONTACTO.md sección 8](REPORTE_EMAIL_CONTACTO.md#8-ejecución-real--cierre-en-prod-2026-08-11).

- **[cerrado ~2026-08-14 (Ola 1 A3) — verificado 2026-08-18]** Notificaciones a admin de solicitudes pendientes — pedido de PO **2026-08-11**. Aterrizado en Ola 1 A3: `pages/api/admin/notify-nueva-solicitud.ts` + `components/Emails/NuevoProveedorPendienteEmail.tsx` + fire-and-forget desde `pages/api/auth/signup.ts:174` post-INSERT. Destino: `contacto@pawnecta.com` (Zoho operativo). El estado "abierto" acá era obsoleto — auditoría 2026-08-18 lo detectó al pasar por los ítems del PDPO. Detalle original del pedido (para trazabilidad):
  - **Investigación del auditor 2026-08-11 (contra evidencia del repo)**:
    - **NO existe** mecanismo de notificación al admin cuando entra solicitud de alta. Confirmado por exhaustividad:
      - [pages/api/auth/signup.ts](pages/api/auth/signup.ts): crea user + perfil, llama `/api/auth/welcome` para email al **proveedor mismo** (línea 114: `to: email`). Ningún `resend.send` con destinatario admin en el flujo.
      - [components/Emails/](components/Emails/): 11 templates existentes — ninguno destinado a admin (WelcomeEmail, AprobacionProveedorEmail, RechazoProveedorEmail, Agendamiento*, Reserva*, Recordatorio*, NewMessage, NewEvaluation, InvitacionResena). Cero `Admin*`.
      - `pages/api/cron/`: 6 crons (recordatorio-onboarding, recordatorio-mensajes, reset-visitas-mes, cleanup-visitas-tracking, invitacion-resenas, recordatorio-reserva) — ninguno cubre "notify admin".
      - Grep `INSERT INTO notificaciones` desde signup + trigger BD: cero matches. Sin notificación in-app tampoco (NotificationBell/Center sin handler para "nuevo proveedor pendiente").
    - **Confirma la hipótesis del PO**: no hay mecanismo alguno. Los 8 pendientes acumulados son síntoma directo de esta ceguera operativa.
  - **Diseño propuesto** (para decisión del PO):
    - **Destino**: `contacto@pawnecta.com` (Zoho, ya operativo tras cierre 2026-08-11). Razón vs Gmail personal: (a) separa operativo de personal, (b) si mañana entra alguien más al equipo (asistente admin), no requiere migración de dirección hardcoded en el código ni del muscle memory de nadie. **Sin razón técnica para preferir otra dirección** — cualquier @pawnecta.com sirve, `contacto@` es la más natural para "cosas a resolver por el equipo".
    - **Frecuencia**: **email inmediato por solicitud** (recomendación). Volumen actual bajo (8 en 6 semanas ≈ 1-2/semana) — inmediato no satura y da urgencia real al admin. Digest diario sería válido si el volumen se dispara en lanzamiento; agregar como flag futuro si hace falta. Empezar con inmediato es de menor esfuerzo y mejor UX (proveedor no espera 24h más de lo necesario).
    - **Infraestructura**: reusa Resend existente (`lib/resend.ts`), respeta gate `[STAGING]` automáticamente (redirect a AUDIT_INBOX cuando no es prod). Nuevo template `NuevoProveedorPendienteEmail.tsx` en `components/Emails/`. Trigger desde `pages/api/auth/signup.ts` post-INSERT exitoso, patrón fire-and-forget (no bloquear el flow del proveedor si el email falla — mismo patrón que notify-tutor/notify-proveedor).
    - **Cobertura ampliada opcional**: mismo mecanismo puede cubrir "verificación de ID pendiente" (segundo estado bloqueante). Estimarlo como una variante del template + otro trigger en el endpoint de subir carnet.
  - **Esfuerzo grueso estimado**: **2-3 horas** — (i) template `NuevoProveedorPendienteEmail.tsx` con link deep a `/admin?tab=aprobaciones` (~30 min), (ii) endpoint `pages/api/admin/notify-nueva-solicitud.ts` con verifyInternalSecret o inline en signup (~45 min), (iii) hook desde signup.ts fire-and-forget (~15 min), (iv) smoke: signup de proveedor en staging → verificar email a `contacto@pawnecta.com` (~30 min), (v) opcional variante verificación ID (~1 hora extra).
  - **Decisión**: pre-launch, prioriza Aldo contra el resto del roadmap.

- **[abierto — decisión pendiente, DATO NUEVO 2026-08-14] Fotografía vs Retratos — coexistencia o consolidación** — pedido de PO **2026-08-11** (Ola 1 B5). Ambas categorías existen en BD como distintas técnicamente (`fotografia`="Fotografía de Mascotas" = sesión de fotos, `retratos`="Retratos de Mascotas" = pintura/dibujo artístico). Duda de UX: un tutor buscando "fotos para mi mascota" puede ver 2 categorías y confundirse. **Actualización 2026-08-14**: con `ficha_vista` marcado como key event en GA4 (sprint ga4-revert / ANALYTICS-1 cerrado), en 1-2 semanas de tráfico real vamos a poder ver **cuántas ficha_vista recibe cada categoría por separado**. La decisión de consolidar vs mantener se resuelve con dato empírico:
  - Si `fotografia` >> `retratos` en visitas → mantener ambas, `retratos` es nicho.
  - Si `retratos` >> `fotografia` → mantener ambas, invertir el énfasis marketing.
  - Si ambas similar (~50/50) → indica confusión de tutores, consolidar en 1 sola con sub-tipo.
  - Si ambas ~0 → problema es de oferta, no categoría; deferir la decisión.
  - **Trigger**: revisar métrica GA4 después de 1-2 semanas post-launch tutores. Antes de eso, mantener ambas por default.
  - **Cambio del plan Ola 2**: B5 pasa de "decidir en el sprint" a "diferir con criterio explícito de datos". Cero riesgo — ambas coexisten hoy sin bug, decisión con dato es mejor que con criterio.

- **[abierto — asignado a Ola 2 B4, Toaster duplicado ya arreglado 2026-08-18, hallazgo empírico ampliado 2026-08-27]** Homologar look-and-feel de toasts/popups/dialogs — pedido de PO **2026-08-11** (walkthrough post-batch REMATE-1). **Actualización 2026-08-18**: el sub-ítem "Toaster duplicado `ServiceFormModal:2578`" **CERRADO** en rama `ola2-b3` (bug funcional, fix independiente del preview de estilos). **Actualización 2026-08-27** (smoke S6 email-landing por Aldo sobre prod, modo edición ServiceFormModal): la evidencia empírica confirma que el problema estético NO es sólo el rojo — el toast **verde de éxito** también tiene el mismo issue de paleta/tipografía. Ambas variantes (success/error) leen como Sonner richColors defaults (verde flat / rojo flat) vs paleta Pawnecta (redondeado, tipografía consistente, bordes con acento). El caso rojo se destapó con el copy causa-neutral del hotfix panel-prov-fixes; el caso verde se destapó al guardar exitoso desde modo edición. El resto — 4 variantes canónicas success/info/warn/error con paleta Pawnecta — sigue abierto, esperando aprobación del preview visual por parte del PO antes de aplicar `toastOptions.classNames` al provider global. Contexto original detectado por PO: el toast de "Reserva confirmada" en la ficha de servicio tiene un estilo que no calza con el resto de los avisos (posiblemente los `richColors` default de sonner vs paleta Pawnecta). **Inventario del auditor 2026-08-11**:
  - **Lib global**: `sonner` con `<Toaster position="top-center" richColors />` en [pages/_app.tsx:48](pages/_app.tsx#L48). **154 invocaciones `toast()`** distribuidas en toda la app (8 componentes importan explícitamente `toast` de sonner; el resto consume vía el provider global).
  - **Toaster duplicado (bug menor a limpiar)**: [components/Proveedor/ServiceFormModal.tsx:2578](components/Proveedor/ServiceFormModal.tsx#L2578) monta un `<Toaster />` propio con la misma config que el global — redundante, se puede eliminar.
  - **Ad-hoc convivientes**: `ModalAlert.tsx` (modal de aviso), `ConfirmDialog.tsx` (confirmación con botones), `LoginRequiredModal.tsx`, `ReportModal.tsx`, `FeedbackWidget.tsx`, `CookieBanner.tsx` (banner sticky bottom), `NotificationBell.tsx`/`NotificationCenter.tsx` (notificaciones in-app persistentes vs toast efímero). Cada uno con su propio look.
  - **Variantes de estilo detectadas**: (a) toasts sonner default con paleta emerald/rose de richColors (no paleta Pawnecta naranja/azul); (b) modals con paleta Pawnecta custom; (c) banners tipo cookies con tercer estilo; (d) notificaciones persistentes con cuarto estilo (NotificationBell/Center).
  - **Esfuerzo grueso estimado**: **medio día – 1 día** para (i) definir 4 variantes canónicas (success/info/warn/error) con paleta Pawnecta vía `toastOptions.classNames` en el provider global, (ii) eliminar el Toaster duplicado en ServiceFormModal, (iii) auditar si algunos casos que hoy usan `toast()` deberían ser `ModalAlert`/`ConfirmDialog` o viceversa (decisión UX, no técnica), (iv) opcional: unificar tokens de color/tipografía entre las 4 familias (toast/modal/banner/notif) para que se lean como un solo sistema.
  - **Decisión**: pre-launch, prioriza Aldo. Sin implementar aún.

- **[abierto — PRIORIDAD MEDIA, deuda estructural detectada 2026-08-27, sprint email-landing]** **No poder obtener el link de confirmación de correo en preview sin código temporal es deuda que se cobra cada sprint que toque el flujo de auth**. El sprint email-landing lo resolvió agregando un `console.log('[signup-debug] confirmationUrl:', ...)` en `pages/api/auth/signup.ts` que se removió pre-merge — pero requerió acordarse de sacarlo, y quedó como riesgo latente de leak de JWT en logs prod si alguien futuro olvida el step. Sin resolver la deuda estructural, cada sprint futuro que toque auth va a repetir el patrón "agrego log temporal → hago smoke → me acuerdo de removerlo → verifico grep". Es exactamente el tipo de flow frágil que causa incidentes.
  - **Contexto**: en preview Vercel, Supabase Auth intenta mandar el email de confirmación por su SMTP interno que está rate-limited y tiene reputación pobre → correos no llegan al inbox real. En prod, Aldo configuró Custom SMTP hacia Resend/`hola@pawnecta.com` — los correos llegan bien. En staging, cero Custom SMTP configurado → cero llegada.
  - **Opción (a) — Custom SMTP staging apuntado a Mailtrap sandbox** (mi voto): cuenta Mailtrap free (500 correos/mes de sandbox), Supabase Dashboard staging → Auth → SMTP Settings → credenciales SMTP Mailtrap → save. **Cubre TODOS los emails Auth Supabase** (confirm signup + reset password + magic link + invite user + change email) — no solo signup. Emails aterrizan en inbox virtual del panel Mailtrap, cero entrega real, cero riesgo cross-environment. **Costo**: ~30 min config Dashboard + cuenta Mailtrap. **Mensualidad**: cero. **Ya anotado en backlog** en el item `[cerrado 2026-08-20] Auth Emails Supabase con dominio propio` como "hallazgo B" — retomarlo como sprint propio.
  - **Opción (b) — Exponer `action_link` en response de `/api/auth/signup` solo cuando no es producción**: envolver el response con `if (!IS_PROD) response.debug_action_link = confirmationUrl`. Link visible en Network tab del browser durante smoke. **Costo**: ~10 min código + build + push. **Cubre**: SOLO signup (el resto de flows requieren gate similar en cada endpoint). **Riesgo**: (i) expone JWT en Network log de cualquier smoke; (ii) leak inmediato si el gate se rompe (env var cambia, alguien mueve IS_PROD); (iii) scope pequeño; (iv) requiere código nuevo en cada endpoint de auth futuro.
  - **Voto auditor: (a)**. Razones: cobertura completa vs signup-only, cero código en el repo, cero riesgo de leak accidental (Mailtrap no reenvía a real), cero "acordarse de remover" — es infraestructura permanente. (b) es más rápido de ejecutar pero peor por scope y risk profile.
  - **Decisión pendiente PO**. No implementar todavía — anotado para próximo sprint que toque auth o cuando aparezca ventana.

- **[cerrado 2026-08-27, pre-merge `email-landing`] Remover log temporal `[signup-debug] confirmationUrl:`** — agregado 2026-08-20 en [pages/api/auth/signup.ts](pages/api/auth/signup.ts) para desbloqueo de smokes con Deployment Protection Vercel. Removido antes del merge de `email-landing` a main. Verificación empírica: `grep -n 'signup-debug' pages/api/auth/` → 0 matches; `grep -rn 'signup-debug' --include="*.ts" --include="*.tsx"` → 0 matches. Cero residuo en prod.

- **[MONITOREADO 2026-09-15 sprint prelaunch (CUE-1 watchdog aterrizado) — sigue abierto para investigación cuando aparezca evidencia]** **Cuelgue intermitente de carga (spinner indefinido, se destraba con Ctrl+Shift+R)** — hallazgo del PO durante smokes prod del sprint admin-visibilidad. **NO introducido por ese sprint** — reproducido en múltiples rutas no relacionadas y en ambos entornos. **Sprint prelaunch CUE-1 (2026-09-15)**: watchdog en `contexts/UserContext.tsx` que 15s post-mount, si `isLoading` sigue true O `!user && !isLoading`, dispara `Sentry.captureMessage('user_context_stuck', warning)` con payload: `currentRoute`, `previousRoute`, `lastAuthEvent`, `hasStorageSession`, `swControlling`, `hydrationState`. Dual emit `console.warn` en no-prod para specs y debugging local. **Cero efecto en UX** — solo emite telemetría. Spec `[e2e/specs/prelaunch/cue-1-watchdog.spec.ts]` con `page.route` que cuelga queries de perfil indefinidas → assert `console.warn user_context_stuck` en 18s. Cuando aparezca el próximo cuelgue en prod, hay evidencia en Sentry (subsystem=user_context) para diagnóstico sin reproducir manualmente.

  **HIPÓTESIS SERVICE WORKER — estado actual: NO DESCARTADA, prueba de refutación INVÁLIDA (corregido 2026-08-28 con evidencia nueva)**:
  - PO confirmó SW existe en prod: `sw.js`, versión `#3134`, "activated and is running", recibido `28-08-2026 10:26:28`.
  - Primer intento de refutación (28-08 AM): PO tildó **"Bypass for network"** en DevTools > Application > Service Workers y el cuelgue se reprodujo. Conclusión inicial: "SW no es la causa".
  - **Corrección (28-08, evidencia nueva)**: en captura de Network posterior con **Bypass for network SIGUE tildado**, `StrategyHandler.js:160` aparece como `initiator` de 20+ requests. **El bypass NO silenció al SW como se creía**. Entonces la refutación del turno anterior era inválida — el SW seguía interviniendo aunque el toggle estuviera activo. Hipótesis SW pasa a **"no descartada, prueba inválida"** — retest requiere otro corte de variable (por ejemplo: `Unregister` del SW + hard refresh, para prueba real de "sin SW").
  - Corolario para el sprint de investigación y CLAUDE.md candidato: verificar que el mecanismo de refutación **efectivamente hace lo que promete** antes de sacar conclusión. Mismo patrón P8 5ª (mecanismo de verificación falla mientras verificado sí funciona) aplicado a un toggle de DevTools. "Bypass for network" tal vez desactiva algún subset de requests, no todas — comportamiento a documentar con prueba positiva antes de reutilizarlo.

  **HECHOS ACUMULADOS (verificados por el PO en el navegador, 2026-08-28)**:
  1. **Transversal a rutas**. Cuelgue observado en `/admin > Proveedores` ("Cargando base de proveedores..."), `/admin > Moderación` ("Cargando evaluaciones pendientes..."), explorar servicios, ficha de proveedor. Distintos componentes, distintas queries, mismo síntoma.
  2. Ocurre en **PROD y STAGING**.
  3. **Spinner INFINITO**. Sin toast de error, sin excepción en consola, sin request fallido reportado. Única cosa en Console: warning de `feature_collector.js` sobre parámetros deprecados — no parece relacionado pero **anotado como observación pendiente**.
  4. Se destraba con **Ctrl+Shift+R**. Recarga normal **no siempre** destraba.
  5. Cuando la página SÍ carga, el RPC responde sano: `admin_listar_proveedores` status **200 en 81 ms, 2.7 kB**. En el mismo trace: **"Finish: 5.91 s"** con timeline extendido hasta **80.000 ms**.
  6. **Upstash respondió** durante el cuelgue: el chip "Rate limit: Upstash" YA muestra su valor (14-30 ms). Header renderizó; **lo que no resuelve es el contenido**.
  7. **`Service Workers > Clients`** acumula entradas: pasó de **3 a 4 clientes** contra `https://pawnecta.com/admin` durante la sesión de pruebas.
  8. **Sin disparador identificado**. El PO no puede predecir cuándo pasa.

  **DESCARTADO con evidencia (28-08 tarde)**:
  - RPC nuevo `admin_listar_proveedores` (evidencia hecho 5 — RPC responde 200 en 81 ms cuando SÍ carga).
  - Rutas específicas (evidencia hecho 1 — transversal a `/admin > Proveedores`, `/admin > Moderación`, explorar, ficha proveedor).
  - Entorno específico (evidencia hecho 2 — prod y staging).
  - "La query salió y no volvió" (evidencia NUEVA de captura Network 28-08: **CERO requests a Supabase durante el cuelgue**. El fetch no llega ni a red. Descarta cualquier hipótesis basada en latencia backend, RLS estancado, o timeout de transporte).

  **NO DESCARTADO** (pero con prueba de refutación inválida):
  - Service Worker — ver bloque arriba, retest requerido con `Unregister` real, no toggle "Bypass for network".

  **DATOS FALTANTES ordenados por costo-beneficio** (para el sprint de investigación):
  - Captura de **Network con "Preserve log" durante el cuelgue activo** — qué requests están pending y desde qué initiator.
  - Estado de **document.readyState** + eventos `DOMContentLoaded`/`load` en el momento del cuelgue.
  - Estado de los **contexts React** (isLoading del UserContext, isOpen del FeedbackContext) en el momento del cuelgue — el spinner del componente mira `loading` local, pero podría estar bloqueado por un context upstream que nunca resolvió.
  - Estado de las **promesas pending** en el heap (DevTools > Memory heap snapshot durante el cuelgue).
  - Repro controlado con timestamps + secuencia de acciones exacta previa al cuelgue.

  **Contexto del proyecto** (referencia, sin conclusión): PWA activa en prod via `@ducanh2912/next-pwa@10.2.9`. Ver CLAUDE.md > "PWA / Service Worker". El SW existe y funciona, pero fue descartado como causa.

  **Rama de investigación**: `cuelgue-diag` (12 chars, DNS-safe) desde `main @ 979e693` — creada para instrumentación diagnóstica futura. El PO aprueba cualquier instrumentación antes de mergear.

  **Restricción del sprint (PO 2026-08-28)**: es sólo diagnóstico. Cero fix, cero código productivo, cero hipótesis dada por buena sin corte de variable que la distinga de las demás. Ronda actual: **mapa de código de los caminos comunes de carga** (sin hipótesis todavía).

- **[CERRADO — sprint PAN-1 pan-1-*, 2026-09-11 SHA `41e01d0` (última merge PR-3b)]** **Panel de notificaciones — 8 defectos observados** — sprint pedido PO 2026-08-28 aterrizado. **Estado final por defecto**:
  - Def 1 CERRADO por sprint notifs-panel (2026-09-01) + diagnostic run 34622721857 (2026-09-11) confirmó generators canónicos con link poblado. Verificado por `[e2e/specs/pan-1/estado-actual.spec.ts:T1]` (rama pan-1 cerrada PR #19 tras cumplir rol de diagnóstico).
  - Def 2 CERRADO por diagnostic run 34622721857 T2 — grep de 50 notifs devolvió cero `evaluacion|moderacion|Aparecera|publica tras|notificacion` sin tildes. El copy visto en el screenshot PO 2026-08-28 vino del preview `cuelgue-diag` (Supabase staging) con notifs históricas legacy, no del código actual.
  - Def 3 CERRADO PR #20 (`pan-1-def3`, SHA `5098808`) — `NotificationBell` consume `useUser()` del UserContext (fix race auth resolution en /admin) + Opción B revisada del PO (fetch = unread + últimas 10 read). Cerró un bug productivo grave (100% reproducible en /admin con 207 unread en BD y panel mostrando 0). Spec regresión `[e2e/specs/pan-1/def3-bell-user-context.spec.ts]` con 3 tests (carrera /admin + mezcla unread+read + logout+login cambio user).
  - Def 4a/4b/4c CERRADO por sprint notifs-panel 2026-09-01 (`usePersistentOverlayClose` + backdrop portal). Verificado por diagnostic run T4a/T4b/T4c todos verdes.
  - Def 4 extensión (hook a `MobileActionSheet` + modales servicio + `FeedbackWidget` para audit consistente) → NO SE HIZO en el sprint por decisión operativa (síntoma no observado). Anotada como deuda separada abajo para cuando aparezca.
  - Def 5 CERRADO PR #21 wrap (`pan-1-wrap`, SHA `<tbd>`) — fix estructural de fixtures: `E2E_F2_3_TITULO_PREFIX` y `E2E_TITULO_PREFIX` cambiados de `'e2e-f2-3-'` / `'e2e-f2-2b-'` a strings display-friendly (`'Cuidado de mascota (test F2-3) — '` / `'Servicio F2-2B (test e2e) — '`). El generator productivo `recordatorio-reserva.ts` emite `${servicioTitulo}` en el message del bell — con el fix, ese título es humano-legible en vez de código interno. El diagnostic T5 daba 50/50 con `e2e-` por CONTAMINACIÓN de fixtures (no bug del código productivo, verificado por grep de `recordatorio-reserva.ts` y `invitacion-resenas.ts`). Cerrado por vía indirecta correcta: el generator estaba OK, la data de test es lo que contaminaba el diagnostic.
  - Def 6 CERRADO por diagnostic T6 — cero duplicados `(agendamiento_id, timestamp al segundo)` en 90 días. Generador es idempotente. No hay filas históricas para limpiar.
  - Def 7 CERRADO PR #22 (`pan-1-def7`, SHA `5900641`) — `pages/api/cron/recordatorio-reserva.ts:561-563` split `emailSubject` (mantiene "Mañana:", correcto para email del día antes) del `notifTitle` (usa "Recordatorio:", el bell renderiza fecha relativa dinámica desde `metadata.tipo='recordatorio_dia_anterior'` + `agendamientos.fecha_preferida` via `formatFechaRelativa modo='evento'`). Spec regresión `[e2e/specs/pan-1/def7-recordatorio-title.spec.ts]`. **SQL cleanup PROD EJECUTADO 2026-09-15** por PO: solo quedaban 2 filas (no 52 como se estimó — retention/purge del sistema limpió el resto entre 2026-08-13 y 2026-09-15). Ambas del mismo agendamiento (primera reserva real prod Aldo↔Eduardo, `ce994a9a-bb62-45da-bb13-a10cabb1677b`). Output verificado: `remaining_manana_prefix = 0`. SQL ejecutado:
    ```sql
    BEGIN;
    UPDATE notifications
       SET title = REPLACE(title, 'Mañana:', 'Recordatorio:')
     WHERE title LIKE 'Mañana:%'
     RETURNING id, title, metadata->>'agendamiento_id' AS agendamiento_id;
    -- Verificación post: 0 filas restantes con 'Mañana:'
    COMMIT;
    ```
  - Def 8 CERRADO 2026-09-11 como falso hallazgo por confusión de entorno (ver historia abajo — preservada por trazabilidad).
  - **PR-3b colateral encontrado y cerrado** (SHA `41e01d0`): mismo patrón bug del bell (`useEffect + supabase.auth.getUser() + []`) en 2 archivos más — `pages/usuario/mascotas/index.tsx` (2 lugares, uno redirigía a `/login` a user autenticado) + `components/Service/ReviewForm.tsx`. Fix uniforme con `useUser()`. Spec regresión `[e2e/specs/pan-1/race-mascotas-reviewform.spec.ts]`. **`pages/email-confirmado.tsx` L141-148** tiene `getSession()` en fallback defensivo (URL limpia, chequeo de otra tab) — semántica distinta, anotado como deuda separada en `Bloque C higiene`.

Historia original preservada:

- **[abierto — PRIORIDAD ALTA, pedido PO 2026-08-28]** **Panel de notificaciones — 8 defectos observados** — pedido consolidado del PO que reemplaza dos envíos previos (base 1-4 y ampliación 5-8) que no llegaron al contexto del auditor. Observado en dos entornos: **prod (pawnecta.com)** y **preview cuelgue-diag**, ambos con sesión admin, panel de la campana.

  **Nota de versión** — a verificar en el sprint: en el preview el panel tiene botón "Marcar leídas"; en prod NO aparecía. Determinar si es diferencia de versión desplegada o de estado (quizás el botón solo aparece cuando hay no-leídas).

  **DEFECTO 1 — la notificación no lleva a ninguna parte**. Click en la tarjeta: no navega, no abre nada, cero feedback. Una notificación que informa de un evento y no lleva al evento no cumple su función.
  Decisión de producto pendiente PO: a dónde va cada TIPO de notificación (evaluación → ficha del proveedor con la review nueva; reserva → detalle en `/mis-reservas` o `/proveedor`; mensaje → thread en `/mensajes`; etc.).

  **DEFECTO 2 — copy sin tildes**. Texto literal observado: **"Recibiste una nueva evaluacion. Aparecera publica tras moderacion."** Faltan cuatro tildes: evaluación, Aparecerá, pública, moderación.
  A verificar en el sprint: (a) si el string vive en código (fix trivial junto al defecto 1), o (b) si se genera al INSERT en la BD (revisar filas históricas + decidir si migran). Revisar además el resto de templates de notificación — si uno tiene el problema, probablemente hay más.

  **DEFECTO 3 — antigüedad (a definir por PO, no es bug todavía)**. Una notificación mostrada es del **02-04-2026**, casi 5 meses atrás. Definir política: la campana muestra histórico completo / ventana de tiempo / sólo no leídas / híbrido. Decisión de producto del PO.

  **DEFECTO 4 — el panel no cierra y sobrevive a la navegación** (dos comportamientos, probablemente misma causa):
  - **4a** — Click fuera no cierra el panel. Sin dismiss por backdrop, sin tecla Escape. Único modo: la X del header del panel.
  - **4b — MÁS GRAVE**: el panel sobrevive a un cambio de ruta. Abierto en `/explorar`, navegación a `/servicio/7ccd98e8-6c25-4102-a5d6-6a7425f8251b`, y el panel siguió abierto encima del contenido nuevo, tapando hero y breadcrumb del servicio.
  - **Efecto combinado**: usuario abre notificaciones → clickea esperando ir a algún lado (defecto 1: no pasa nada) → el panel no cierra → sigue navegando → el panel lo persigue por el sitio. Solo se libera si encuentra la X.
  - **Revisar en el sprint si otros overlays tienen el mismo patrón roto**: `MobileActionSheet.tsx`, modal de servicio, `FeedbackWidget.tsx`. Si el patrón de cierre está mal en uno, probablemente esté mal en varios — el fix debería ser un patrón común, no un parche por pantalla.

  **DEFECTO 5 — se muestra el código de reserva al usuario**. Cada tarjeta expone un identificador tipo `"e2e-f2-3-1786465527293"`. Dato interno sin valor para quien lee. Debería mostrar nombre del servicio o contexto legible ("Cuidado de Firulais", "Sesión con Camila Figueroa", etc.).

  **DEFECTO 6 — DUPLICACIÓN. El más grave del grupo**. Cuatro notificaciones para lo que parece un solo evento:
  ```
  e2e-f2-3-1786465527293 — Del miércoles 12 de agosto al jueves 13 de agosto      (12:25:28)
  e2e-f2-3-1786465523166 — Miércoles 12 de agosto · 12:25                          (12:25:25)
  e2e-f2-3-1786465523166 — Miércoles 12 de agosto · de 12:25 a 13:25 · 1 hora     (12:25:25)
  e2e-f2-3-1786465523166 — Del miércoles 12 de agosto al jueves 13 de agosto      (12:25:25)
  ```
  **Tres comparten código de reserva Y timestamp al segundo. Solo cambia el formato de fecha. No son tres eventos**. Determinar en el sprint si el problema está en:
  - **Generación** — la lógica que inserta en la BD crea filas de más (por ejemplo, un trigger que corre por cada UPDATE del row de reserva, un fire-and-forget que corre 3 veces por bug de idempotencia).
  - **Render** — una fila en BD pintada varias veces por bug de dedupe en el cliente.

  **DEFECTO 7 — "Mañana" congelado**. Las cuatro notificaciones dicen `"Mañana: reserva de Camila Figueroa Mendoza"` pero son del **11-08-2026**, hace más de dos semanas. El "Mañana" se calculó **al momento de crear** la notificación y quedó **fijo en el texto**. Hoy es información falsa (no es mañana, fue hace 2 semanas).
  Decisión de producto PO: (a) calcular "Mañana"/"Ayer"/"Hoy" al RENDERIZAR (adjetivo relativo dinámico), o (b) usar fecha absoluta ("12 de agosto"). Opción (a) requiere que el dato de fecha se preserve estructurado en la BD, no solo el string.

  **DEFECTO 8 — CERRADO 2026-09-11 como falso hallazgo por confusión de entorno**. Verificación read-only prod via `mcp__supabase-prod-ro__execute_sql`: cero rows con prefijo `e2e-` en 9 superficies auditadas (`proveedores`, `usuarios_buscadores`, `mascotas`, `evaluaciones`, `messages`, `agendamientos.mensaje`, `agendamientos.tutor_nombre`, `notifications.{message,title,metadata}`, `servicios_publicados.{titulo,descripcion,detalles}`). Total agendamientos prod: 8 filas, 1 proveedor, 1 tutor, rango 2026-07-17 → 2026-09-09 — consistente con "primera reserva real prod 2026-09-09". Positivo conocido en staging (P8 10ª): mismo query retorna 358 notifs + 259 servicios con `e2e-`, método sí detecta. El servicio `7ccd98e8-6c25-4102-a5d6-6a7425f8251b` mencionado en def 4b existe en prod ("Visitas a domicilio..." de Eduardo `ad258d35`), es servicio REAL usado como destino de navegación en el smoke — no artefacto e2e. **Reinterpretación**: el enunciado del BACKLOG L200 decía "Observado en dos entornos: prod y preview cuelgue-diag" — el prefijo `e2e-` de los defs 5/6 se vio en el **preview cuelgue-diag** (que apunta a Supabase staging con sus 358 notifs e2e), no en prod. En prod la campana admin muestra 48 notifs reales sin prefijo. Anotable como regla operativa para no repetir la ambigüedad: **cuando se observe un mismo síntoma en 2 entornos, capturar de qué entorno viene cada dato antes de agregar** — la confusión aquí venía de pegar el output de una tab abierta en preview asumiendo que era prod. Cero cleanup necesario en prod, cero DELETE, cero migración de datos. El defecto 8 no escala a sprint propio.

  **Alcance del sprint dedicado** (no diseñar ahora): fix de los 8 defectos + relevamiento de overlays con patrón de cierre similar (defecto 4). Los defectos 1, 3, 7 traen decisiones de producto del PO — el sprint las levanta al arrancar. El defecto 8 puede escalar a sprint propio si el hallazgo de e2e en prod se confirma.

  **Prioridad ALTA — orden explícito PO**: va **debajo del cuelgue intermitente** (que sigue siendo el más urgente por ser fallo de infra silencioso) y **por encima de session-timeout-fix** (que es un bug estructural preexistente pero de impacto acotado). La entrada de scroll (patrón general de tabs) queda **debajo** de esta.

- **[CERRADO — L1-5 sprint launch-l1, 2026-09-11 staging OK + prod aplicado por PO 2026-09-11] AVA-1 · Bucket `avatars` con listado público** — [migrations/20260911_avatars_no_public_list.sql](migrations/20260911_avatars_no_public_list.sql). **Cierre**: aplicada a staging por auditor via `mcp__supabase-staging-rw__execute_sql` (split MCP nuevo 2026-09-11 con GO PO). Bucket sigue `public=true` (endpoint `/object/public/` bypassea RLS, fotos de perfil intactas). Policies `"Public Access to Avatars"` + `"Public Read Avatars"` (SELECT to public) dropeadas. Reemplazadas por `"Avatars owner SELECT own"` ((storage.foldername(name))[1] = auth.uid()) + `"Avatars admin SELECT all"` (is_admin()). **Los 6 checks staging verdes**: (1) 4 policies vigentes, cero to public — `pg_policy` snapshot; (2) `storage.buckets.public=true` para `id='avatars'`; (3) anon POST `/object/list/avatars` con Authorization+apikey → `[]` (RLS filtra todo); (4) anon GET `/object/public/avatars/<uid>/avatar.avif` → 200 image/avif 24442 bytes; (5) SET LOCAL role='authenticated'+jwt.sub=aldo → 1 fila own; role='authenticated'+jwt.sub=camila listando carpeta de aldo → `[]`; role='anon' count → `0` — owner-scope + cross-owner + anon todos correctos; (6) GET público a `/object/public/avatars/<uid>/avatar.jpg` en prod → 200 image/jpeg (patrón que el fix preserva). **Hallazgo colateral RETRACTADO 2026-09-11 (P8 aplicado al propio verificador)**: mi CHECK 1 original filtró SOLO por `polqual` (equivalente a `qual` en `pg_policies`), invisibilizando las policies de INSERT que usan `polwithcheck` (NULL en polqual). Reporté "falta INSERT en staging" — falso. Ambos entornos SÍ tienen la policy `Authenticated users can upload avatars` (INSERT to authenticated, WITH CHECK bucket='avatars' AND role='authenticated'). Detectado por el PO al comparar el output prod post-apply (4 policies vs 5 esperadas) contra la superficie real. Query corregida en `migrations/20260911_avatars_no_public_list.sql` (CHECK 1 ahora usa `polqual OR polwithcheck`). Mismo antipatrón que MCP `information_schema.table_constraints` vs `pg_catalog.pg_constraint` — cero confianza en método si no se probó con positivo conocido de lo que quiere excluir. **Paridad menor real**: prod tiene INSERT policy con `roles_arr={authenticated}`, staging con `roles_arr=null` (Postgres default: aplica a PUBLIC). Funcional equivalente por la `with_check_clause` que exige `auth.role()='authenticated'` explícito en ambos. Anotable si se quiere alineación estricta con un `ALTER POLICY ... TO authenticated` en staging.

- **[CERRADO como BLOQUEA — L1-6 sprint launch-l1, 2026-09-11] DPR-1 · Default privileges auditoría + REVOKE case-by-case** — verificación read-only del sprint default-privs (SHA `8c7f4f3`, tag `default-privs-prod-20260901`) contra prod y staging. **Q1 pg_default_acl (grantor=postgres, schema=public)** staging=prod IDÉNTICO: `acl_grants_anon=false`, `acl_grants_authenticated=false` para table/sequence/function ✅. **Q3 pg_default_acl específico funciones (postgres, public, f)**: staging=prod idéntico, ACL `{postgres=X/postgres}`, cero PUBLIC ✅. **Q2 funciones public con EXECUTE anon o auth**: staging 219 funciones totales (204 con anon, 205 con auth, 204 con both, 1 only-auth `admin_listar_proveedores`, 0 only-anon). Prod 218 funciones totales (201 anon, 202 auth, 201 both, 1 only-auth idéntica, 0 only-anon). **Interpretación**: los 204 con ambos grants son RPCs pre-sprint (creadas con GRANT EXECUTE TO anon, authenticated explícito) — patrón esperado post-default-privs, no bug. Cero funciones only-anon (que sería el vector realmente peligroso). Solo `admin_listar_proveedores` con only-auth (correcto — restringido). Diferencia +1 fn en staging (`smoke_defprivs_tbl_dashboard` residuo) documentada. **Hallazgo colateral P8 11ª**: `pg_default_acl` grantor `supabase_admin` SÍ tiene `anon+authenticated` abiertos en ambos entornos — fuera del alcance del sprint default-privs que solo cubrió grantor=postgres. Riesgo solo si algo crea objetos AS supabase_admin (Table Editor empíricamente verificado por PO en ronda 3 del sprint default-privs que crea AS postgres — la ronda 2 lo había hipotetizado y refutado con evidencia). **Decisión PO cumplida**: ambas condiciones satisfechas (Q1 revoke aplicado + cero fns nuevas expuestas), DPR-1 cierra como **BLOQUEA**. La auditoría case-by-case de las 204 RPC pre-sprint queda en DESPUÉS (RPC-C). SQL de verificación committeado en [migrations/20260911_dpr1_verificacion_prod.sql](migrations/20260911_dpr1_verificacion_prod.sql).

- **[CERRADO — L1-3 sprint launch-l1, 2026-09-11 merge SHA `71853fd` (PR #17)] TIM-1 · Timeout de inactividad por check-al-mount** — fix aterrizado del `session-timeout-fix` (commit histórico `5c7c2d1`) portado a `components/SessionTimeout.tsx` (commit `a577b88`): reorden de listeners dentro de `init()` DESPUÉS del check async, cleanup solo si listenersRegistered. Cero race con mousemove pre-check. Regresión spec `e2e/specs/launch-l1/tim1-session-timeout-reorder.spec.ts` con 2 tests: (a) marker 20 min atrás + F5 → expulsa a `/security-logout` + marker removido; (b) marker fresco + F5 → sigue en `/proveedor` (no expulsa). **Trayecto del PR**: 3 iteraciones antes del verde. (i) `a577b88` fix del componente + spec inicial; test 1 timeouteó 2 veces por `page.mouse.move` pre-reload que disparaba los listeners de MOUNT 1 y pisaba el marker antes del F5 (falso negativo por diseño del test — mecanismo de verificación instrumentalmente inválido, P8 aplicado a e2e). (ii) `1ab7ffe` quité mouse.move — test 1 pasó 2s, pero destapó cascada de ~20 tests colaterales fallando con "Auth session missing!" porque `handleLogout()` ejecutó `supabase.auth.signOut()` scope global e invalidó el JWT del `e2e/.auth/proveedor.json` que toda la suite comparte via setup project. (iii) `9677ed1` `page.route('/auth/v1/logout', → 204)` al inicio del test → SDK resuelve local, redirect ocurre, server nunca recibe la request, JWT vive → 4 checks verdes. **Lección incorporada al skill/CLAUDE.md**: test debe validar el fix real (no un proxy) + side-effects destructivos ocultos por otro bug reaparecen al arreglar el bug de arriba. Historia original preservada:
- **[HISTÓRICO] Timeout de inactividad por check-al-mount estaba roto desde su primer commit** — el path "F5 tras 10+ min sin actividad → expulsión a `/security-logout`" NUNCA funcionó en la práctica. Detectado por Aldo con smoke positivo-conocido (seteo marker a hace 20 min, F5 en `/proveedor`, verificar expulsión); resultado: no expulsó, marker se pisó a NOW post-recarga. Bug preexistente, no del sprint email-landing.
  - **Diagnóstico técnico** ([components/SessionTimeout.tsx](components/SessionTimeout.tsx) desde commit `840ef3e`, meses):
    - useEffect L~140-145 registra 5 event listeners de interacción (`mousedown, mousemove, keydown, scroll, touchstart`) **INMEDIATAMENTE** al mount, síncrono.
    - Después llama `init()` async L~132 → `await checkInactivityOnMount()` → `await handleLogout()` (que a su vez hace `await supabase.auth.getSession()` — network).
    - **Race**: entre el registro sync de listeners y el getItem del check async, pasan milisegundos. Cualquier `mousemove` del cursor del user (que se movió para presionar F5 o mirar la pantalla) dispara `resetTimer` → `setItem(STORAGE_KEY, NOW)` sync inmediato → marker pisado.
    - `checkInactivityOnMount` llega a `getItem` L76 → **lee el marker ya reseteado a NOW**, no el viejo. `timeSinceLastActivity ≈ 0` → NO detecta expiración → cero `handleLogout` → cero redirect.
    - `mousemove` listener es hipersensible: 1 píxel de movimiento del cursor dispara. En uso real, un user haciendo F5 siempre mueve el mouse.
  - **Path que SÍ funciona (no romper con el fix)**: el `setTimeout(handleLogout, INACTIVITY_LIMIT_MS)` L~127 registrado dentro de `resetTimer` NO es susceptible al race del mount. Si el user está en una tab abierta activamente 10+ min sin interacción, el setTimeout expira → `handleLogout()` → redirect. Este path SÍ pudo haber expulsado en producción — verificable en GA4 prod con `Reports → Realtime → Page path contains /security-logout` filtrado por últimos 90 días.
  - **Fix propuesto** (sprint dedicado, ~20 min): **reordenar registro de listeners** — moverlos DENTRO de `init()`, DESPUÉS de que `checkInactivityOnMount` complete. Si expiró → `init` retorna, cero listeners registrados, `handleLogout` sigue su curso (redirect con sesión o silencio con catch no-expulsivo). Si NO expiró → registrar listeners + `resetTimer()` inicial. Cero race: el marker no se puede pisar antes de la verificación. Trade-off: ~200ms al inicio sin tracking de interacción (durante `getSession` interno) — cero problema práctico, es literalmente el mount.
  - **Sprint dedicado**: rama `session-timeout-fix` creada 2026-08-27 con fix listo (sin mergear), esperando retomarlo con cabeza fresca post-`email-landing` en prod. Ver commit inicial de esa rama con el diseño exacto propuesto.
  - **Compatibilidad con `email-landing`**: el fix 1 del SessionTimeout (exclusión de rutas auth transit) que SÍ aterriza en `email-landing` NO afecta el path del setTimeout que funciona — en las rutas excluidas (`/login`, `/register`, `/email-confirmado`, etc) el useEffect entero no corre, entonces cero setTimeout registrado ahí, comportamiento intencional (users en flow de auth no deben ser expulsados por inactividad de sesión anterior). En el resto de rutas (`/proveedor`, `/mis-reservas`, etc), el useEffect corre y el setTimeout se registra normal.

- **[abierto — PRIORIDAD ALTA, sprint propio, pedido PO 2026-08-27] Feedback con adjunto de imagen** — hoy el widget `components/Shared/FeedbackWidget.tsx` es solo texto. Los usuarios no pueden reportar un problema con evidencia visual, que es justo lo que hace falta cuando algo se ve mal en pantalla. **Orden**: después de session-timeout, antes de "Duplicaciones campo-específico vs formulario base en `camposPorCategoria.ts`".

  **Decisiones de producto YA TOMADAS por el PO (no re-abrir en el sprint)**:
  1. **Solo usuarios con sesión activa** pueden adjuntar imagen. Anónimos siguen enviando feedback de texto, sin adjunto.
  2. **Una imagen por envío**. No múltiples.
  3. **Máximo 3 MB antes de comprimir**. Reusar el compresor de fotos que ya existe en fichas de mascotas.
  4. **Formatos permitidos: JPG y PNG únicamente**. NO PDF, NO HEIC, **NO SVG** (SVG queda excluido explícitamente por riesgo de contenido activo).
  5. **Bucket PRIVADO en Supabase Storage**. El admin ve la imagen vía **URL firmada de vida corta**. NO bucket público.
  6. **Si la subida falla, el feedback se envía igual sin la imagen**. El texto nunca se pierde por un error de storage.

  **Razón del bucket privado, punto no negociable del PO**: una captura de bug suele traer datos personales en pantalla — teléfono, dirección, correo de terceros, sesión abierta. Un bucket público expone eso a cualquiera con el link.

  **Pendiente de diseño cuando se abra el sprint (NO diseñar ahora)**:
  - Políticas RLS del bucket.
  - Retención: cuánto tiempo se guarda la imagen y qué pasa al resolver el feedback.
  - Rate limiting de subida (ya hay Upstash en el proyecto).
  - Render en la vista `/admin` de Feedback (`components/Admin/FeedbackList.tsx` — sprint `admin-visibilidad`).
  - Qué hacer con envíos históricos sin adjunto.

  **Nota auditor**: entrada solo anotada por instrucción explícita del PO ("NO la implementes, no la diseñes en detalle, no toques código"). Prioridad y decisiones producto fijas — reabrir con el PO en el momento del sprint.

- **[CERRADO 2026-09-15 sprint bloque-g G-2 `pages/api/auth/signup.ts` + `lib/withProtectionBypass.ts`] Fix estructural: self-calls server-side rotos en Vercel Preview con Deployment Protection.** Detectado 2026-08-20 durante smoke email-landing. **Alcance**: 5 llamadas `fetch('${NEXT_PUBLIC_SITE_URL}/api/...')` desde otras Functions del proyecto, todas silentes en preview protegido:
  - [pages/api/auth/signup.ts:201](pages/api/auth/signup.ts#L201) → `/api/auth/welcome`.
  - [pages/api/auth/signup.ts:229](pages/api/auth/signup.ts#L229) → `/api/admin/notify-nueva-solicitud`.
  - [pages/api/cron/recordatorio-reserva.ts:120](pages/api/cron/recordatorio-reserva.ts#L120).
  - [pages/api/cron/recordatorio-onboarding.ts:34](pages/api/cron/recordatorio-onboarding.ts#L34).
  - [pages/api/cron/invitacion-resenas.ts:72](pages/api/cron/invitacion-resenas.ts#L72).
  - [pages/api/cron/recordatorio-mensajes.ts:81](pages/api/cron/recordatorio-mensajes.ts#L81) — mismo patrón inline.
  Los 4 crons no importan tanto porque solo se disparan en prod real (skipIfNonProd los cortocircuita en preview). Pero **signup → welcome y signup → notify-admin** sí importan: signup en preview no dispara welcome ni notif admin **jamás**. En prod funcionan porque prod nunca tuvo Deployment Protection habilitada.

  **Dos opciones de fix, ordenadas por preferencia auditor**:

  **Opción A — helper importado in-process (elimina el self-fetch)**. Refactorizar `welcome.ts` y `notify-nueva-solicitud.ts` a helpers puros (`sendWelcomeEmail`, `notifyAdminNuevaSolicitud`) importados directo en `signup.ts` y llamados como funciones normales. Los endpoints HTTP se mantienen para backward-compat (por si algún cron o servicio externo los usa) pero delegan al mismo helper. **Ventajas**: cero HTTP overhead entre Functions (más rápido, menos costo Vercel), cero dependencia de Deployment Protection, cero header de bypass, cero surface. **Desventajas**: los checks `verifyInternalSecret` + `emailLimiter` que hoy protegen los endpoints se pierden en la ruta helper — hay que decidir si mantener esos guards a nivel del helper mismo (rate limit ok, secret innecesario porque ya estamos en la Function autenticada). **Esfuerzo estimado**: **~2-3 horas** (extraer 2 helpers + reescribir 2 callers + tests unit + smoke preview). El sprint aterriza los 2 caminos críticos; los 4 crons quedan igual porque no importan.

  **Opción B — header `x-vercel-protection-bypass` condicional**. Vercel provee `VERCEL_AUTOMATION_BYPASS_SECRET` env var: cuando se setea + se envía en el header `x-vercel-protection-bypass: <secret>` del request, bypasa el gate de Protection. Agregar helper `withProtectionBypass(headers)` en `lib/apiAuth.ts` que agregue el header si `process.env.VERCEL_AUTOMATION_BYPASS_SECRET` existe. Aplicar en los 6 lugares del self-fetch. **Ventajas**: cambio quirúrgico, cero refactor de endpoints. Preserva `verifyInternalSecret` y `emailLimiter`. **Desventajas**: dependencia de env var Vercel-specific (funciona solo en previews que tengan la env), suma header que puede leakearse si el `siteUrl` fallback apunta a un origen distinto (revisar el fallback host-injection ya cerrado por Sweep #1 finding 88), mantiene el overhead HTTP de Function-a-Function. **Esfuerzo estimado**: **~1 hora** (helper + 6 call-sites + verificar env var seteada en Preview).

  **Voto auditor**: **A**. Es más limpio arquitectónicamente, elimina la deuda para siempre (no depende de config Vercel-specific), reduce costo de invocaciones Function-to-Function (~50% menos requests billables en el flow signup). Pero B es válido si el sprint quiere ser mínimo. Decisión pendiente PO.

  **Decisión PO 2026-09-15 (sprint bloque-f cierre)**: **B**. Preservar los guards `verifyInternalSecret` + `emailLimiter` de los endpoints existentes; agregar `withProtectionBypass()` gated por env var. Cero refactor de endpoints, ~1 hora de sprint chico. Trigger para arrancar: cuando aparezca la señal de que se necesita (bloqueo real de smoke en preview post-launch) o al arrancar el sprint SENTRY-WRAP-API (para reusar la ventana de trabajo en `pages/api/`).

- **[abierto — ESTADO REAL DE PROD, actualizado 2026-08-27 post-cleanup smokes email-landing]** **Snapshot verificado empírico prod**:
  - **8 proveedores no-ejemplo**: admin (canocortes) + 7 personas reales.
  - **3 pueden entrar hoy**: Eduardo Cano, Verónica González, Nicole Novion (con su cuenta nueva del 27-ago).
  - **5 NO pueden entrar** — todos con `email_confirmed_at = NULL` en `auth.users`. Están aprobados en `proveedores` desde 2026-08-18 (migration del sprint badge-f1) pero nunca confirmaron el correo, así que el login los rebota antes de llegar a cualquier pantalla: **Fernanda Hamasaki, Laura Marlenet Criado, Francisca Polette Orellana, Isidora Maciel, Ignacia Mellado**. Este es el estado exacto que el email de recuperación H4 (backlog previo) atendería si se dispara.
  - **DECISIÓN PO 2026-08-27**: **NO contactar todavía**. Prioridad es terminar la web para lanzamiento primero; invitar a las 5 ahora las expone a bugs recién cerrados. El PO avisará explícitamente cuándo arrancar el flow de recuperación. No tratar como pendiente urgente.
  - **3 servicios activos en catálogo**: los mismos que se venían reportando (Eduardo Cano, 3 categorías distintas del 12-mayo). Contra umbral apertura tutores = 25 con mínimo 3 por categoría → **cobertura real 3/25 = 12%, ninguna categoría cumple el mínimo**.
  - Registros previos que decían 9 proveedores dormidos o 3/25 concentrado (items previos del backlog) se ajustan con este snapshot: son 5 dormidos por falta de confirm email + 2 sin publicar aunque confirmaron. Actualización de números, no de conclusión.

- **[abierto — DUPLICADO, detectado 2026-08-27 post-cleanup smokes]** **Nicole Novion aparece con dos cuentas en prod**:
  - `auracaninaspa@gmail.com`, creada 2026-08-16, `email_confirmed_at = NULL` (una de las 5 dormidas del item anterior).
  - `anicolenovion@gmail.com`, creada 2026-08-27, confirmada.
  - Volvió sola 11 días después con otro correo. Cero mecanismo del sistema causó el duplicado — decisión propia de la usuaria de registrarse de nuevo en vez de recuperar la cuenta vieja.
  - **Pendiente de resolver**: decidir si consolidar (borrar la vieja + preservar solo la nueva confirmada) o dejar ambas hasta que Nicole lo pida. Sin urgencia — la vieja no molesta operativamente porque no puede entrar. Cuando el flow de recuperación H4 se dispare (según decisión PO arriba), Nicole probablemente ignora el correo de recuperación de la cuenta vieja porque ya tiene la nueva. Se puede limpiar en batch post-launch.

- **[NOTA informativa — decisión PO Tramo 3 kickoff 2026-11-05 "dejar como está"] Cuenta residual en staging `canocortes@gmail.com` sin `email_confirmed_at`** — detectada durante QA #85 (PO intentó login con esa cuenta y recibió "Debes confirmar tu correo antes de ingresar"; luego se autenticó con `acanocts@gmail.com` + `acanocts+tutor@gmail.com` sin problema). Es el email directo del PO sin alias; creada 2026-06-30 vía signup real, nunca se confirmó. Quedó dormida ~4 meses. Barrido de crons del proyecto (`pages/api/cron/`) confirmó cero limpieza automática de `auth.users` sin confirmar — las cuentas dormidas quedan vivas indefinidamente sin impacto operativo (no pueden autenticar). **Decisión PO 2026-11-05**: dejarla como está, sin UPDATE manual. Las cuentas canónicas de QA del PO son `acanocts@gmail.com` (dev con rol admin) y `acanocts+tutor@gmail.com` (tutora). Si en el futuro el PO necesita una tercera cuenta QA ligada al email directo, aplicar manualmente `UPDATE auth.users SET email_confirmed_at = NOW() WHERE email = 'canocortes@gmail.com'` (requiere SQL Editor prod-ro no sirve, necesita rol `postgres` en staging SQL Editor directamente).

- **[abierto — OBSERVADO UNA VEZ, sin causa establecida, 2026-08-27 durante smoke S4 prod]** `/explorar` colgado 60+ segundos post-navegación desde landing `/email-confirmado`, requirió Ctrl+Shift+R. Detectado por Aldo tras click "Explorar servicios" del CTA tutor. **NO reproducido en 4 reintentos** (logueado normal / deslogueado / logueado incógnito / deslogueado incógnito). Única diferencia contextual entre la ocurrencia y los reintentos: **cuando pasó, la sesión estaba recién hidratada por confirmación de correo (primer aterrizaje de esa cuenta)**; los reintentos fueron con sesiones ya establecidas.
  - **Anotado como dato observable, cero mecanismo inferido**. Si vuelve a aparecer con Network tab abierto, capturar (requests pending, timing, JS errors) y anexar acá. Sin evidencia adicional no es diagnosticable — proponer mecanismo sin datos es exactamente el corolario P8 11ª (atribución causal sin verificar) que ya cayó dos veces este mes.
  - **Priorización**: baja. Cero reproducciones activas, único incidente aislado. Reactivar si se acumula evidencia.

- **[cerrado 2026-08-27 por Aldo durante cleanup smokes]** **Registro fantasma "Admin Pawnecta" en prod**: había 2 filas "Admin Pawnecta" creadas con 15 segundos de diferencia el 2026-02-25. Una con `auth_user_id = NULL` (sin user asociado), `roles=["admin"]` — basura histórica del setup inicial del admin. Aldo la borró usando `SET LOCAL role='service_role'` (aplica acá porque `proveedores` sí tiene trigger `_guard_fn` — al revés que el DELETE sobre `auth.users` que requiere `postgres` por privileges). Cero riesgo de seguridad (sin auth_user_id nadie puede autenticarse contra esa fila), pero contaminaba conteos de oferta. Cerrado.

- **[CERRADO 2026-09-09 — primera reserva real en prod verificada empíricamente]** **AGE-1 · Agenda F1/F2 activa en prod desde julio 2026**. Estado previo "3/25 cobertura, Eduardo sin agenda F1/F2 activada" era descriptivo obsoleto — la agenda YA estaba activada desde la migration F2 del sprint julio (`f2-prod-20260728`). Verificado por PO 2026-09-09 con **primera reserva real end-to-end**: Aldo tutor → servicio de paseo `35c16aee-a471-4517-a0b8-56383dc6b579` (Eduardo Cano) → viernes 11-sep 14:00 → **confirmada al instante** + emails a tutor y proveedor recibidos. Cero código nuevo, cero SQL. El estado "abierto" en la entrada previa era 15ª instancia del patrón "estado obsoleto en BACKLOG". Contexto operativo del snapshot 2026-08-25 preservado por trazabilidad histórica:
  ```
  titulo                                       | activo | n_fotos | sin_comunas | created_at
  Cuidado tu mascota                           | false  | 0       | true        | 2026-03-03
  Fotografía profesional de mascotas...        | true   | 2       | false       | 2026-05-12
  Visitas a domicilio...                       | true   | 2       | false       | 2026-05-12
  Paseos en grupos pequeños...                 | true   | 2       | false       | 2026-05-12
  ```
  - **Servicios activos en el catálogo público**: **3** (no 4 como venía diciendo el auditor por count crudo sobre `servicios_publicados` sin filtrar `activo`). Umbral apertura tutores = 25 → **cobertura real 3/25 = 12%**.
  - **Los 3 activos son TODOS de Eduardo Cano**, creados en el mismo minuto (2026-05-12). Categorías distintas (fotografía + visitas domicilio + paseos), pero cero cumplimiento del "mínimo 3 por categoría" en NINGUNA — están en 3 categorías distintas.
  - **9 proveedores aprobados sin publicar nada** (11 proveedores no-ejemplo + 2 admin pawnecta − 3 servicios/1 proveedor − 1 servicio inactivo cuenta admin auditor = 9 vacíos). Los 7 legacy que Aldo desatascó con la migration 2026-08-18 (Veronica, Nicole, Ignacia, Isidora, Fernanda, Laura, Francisca) están dentro de esos 9.
  - **El "1 PUBLICADOS" vs "no tiene servicios activos" que Aldo reportó**: NO es dato corrupto — el servicio existe pero está `activo=false`. Sigue siendo UI ambigua (dos superficies leen `count(servicios)` vs `count(servicios WHERE activo)`) — deuda de copy/UI para arreglar. Baja de severidad.
  - **Implicaciones para el plan**:
    - Objetivo apertura a tutores (25 servicios activos) requiere activar los 9 proveedores dormidos o traer proveedores nuevos que publiquen.
    - H4 email honesto a las 92 huérfanas históricas ya está previsto y ayuda por el lado de la puerta de entrada.
    - La sala de espera (pantalla `pendiente`) que descubrimos que ocluía el panel de los 7 explica retrospectivamente por qué esos 7 siguen sin publicar aunque F1 + migration los desbloqueó: al desbloquearse dejaron de ver la sala de espera pero **no volvieron al panel** — la fricción histórica ya los sacó del funnel. Necesitan email de reactivación explícito, no solo desbloqueo silencioso. **Refuerza la prioridad de H4** post-email-landing.
    - PANEL-PROV-1 (reescribir sala de espera como "estado especial + contactanos") sigue siendo P0 para casos futuros aunque hoy no aplique.
  - **Sin fix inmediato de código**. Es dato operativo que ajusta el plan de próximas fases (H4 sube en prioridad, PANEL-PROV-1 mantiene P0).

- **[CERRADO — L1-4 sprint launch-l1 2026-09-11, verificado noop — ya mergeado a prod en `panel-prov-fixes-prod-20260827` SHA `83d9312`]** `ServiceFormModal` pide MASCOTAS DOS VECES en categoría Etología, genera datos inconsistentes. **Cierre**: el sprint L1 listó ETO-1 como pendiente, verificación 2026-09-11 muestra que la Opción 1 (recomendada por auditor) ya fue aplicada por el sprint `panel-prov-fixes` (commit `83d9312`, tag `panel-prov-fixes-prod-20260827`) — el preset `etologia` de `lib/camposPorCategoria.ts` ya no incluye `especies_atendidas` (ver comentario documentado en [lib/camposPorCategoria.ts:368-380](lib/camposPorCategoria.ts#L368-L380)). Icon map huérfano `especies_atendidas: Stethoscope` (L722) sigue como deuda cosmética anotada más abajo, sin bloqueo funcional. Historia original preservada: Detección de Aldo: el formulario tiene el campo base "Mascotas aceptadas" (Perros/Gatos/Otras, marcado obligatorio) + el campo específico de la categoría Etología "Especies que atiendes" (mismas 3 opciones). Usuario puede marcar Gatos en uno y Perros en otro; el sistema guarda dos respuestas contradictorias en columnas distintas. **Más grave que la validación de descripción y la race del select de Categoría**.
  - **Diagnóstico técnico** (auditor 2026-08-25):
    - Campo base [components/Proveedor/ServiceFormModal.tsx:2199-2213](components/Proveedor/ServiceFormModal.tsx#L2199-L2213) "Mascotas aceptadas" → guarda en **columnas escalares** `servicios_publicados.acepta_perros`, `acepta_gatos`, `acepta_otras`.
    - Campo por categoría [lib/camposPorCategoria.ts:368-372](lib/camposPorCategoria.ts#L368-L372) "Especies que atiendes" `especies_atendidas` multiselect → guarda en **`servicios_publicados.detalles` JSONB**.
    - **Filtro del RPC `buscar_servicios`** ([migrations/20260529_modalidad_multivalor.sql:244-247](migrations/20260529_modalidad_multivalor.sql#L244-L247)): lee **solo las columnas escalares** (`s.acepta_perros = true` etc). **NUNCA consulta `detalles.especies_atendidas`**. Consecuencia: proveedor etólogo marca "Gatos" en base + "Perros + Otras" en específico → filtro `p_mascota=perro` NO devuelve su servicio, pero al abrir la ficha el tutor lee "Especies que atiendo: Perros, Otras". Divergencia visible al usuario final.
  - **(a) ¿Otras categorías con campos duplicados con el formulario base?** Grep exhaustivo sobre `camposPorCategoria.ts`: **solo Etología** con `especies_atendidas`. El resto de "mascotas" en el archivo son distintos semánticamente: `mascotas_propias` (cuidado, se refiere a mascotas DEL cuidador), `tipo_mascotas_propias` (cuidado, texto libre), `mascotas_grandes` (cuidado, es opción de "inclusiones"). Cero duplicado adicional detectado con el filtro base "Mascotas aceptadas". **Nota lateral no incluida en el pedido**: campo base `comunas_cobertura[]` tiene duplicado semántico parcial con `radio_cobertura_km` + `zona_paseo` + `comunas_adicionales` en categoría Paseos (L191-193) — distinta clase de duplicación (radio numérico + texto libre vs multiselect de comunas), menos automatizable, no genera divergencia leída por filtro público. Anotar como deuda separada si aplica.
  - **(b) Qué columna lee el filtro `/explorar`**: **columnas escalares `acepta_perros`/`gatos`/`otras`**. `detalles.especies_atendidas` es solo storage sin lector funcional en el RPC. El filtro es correcto — la fuente de verdad canónica es el campo base.
  - **(c) ¿Hay servicios prod con los dos campos divergentes?** **CONFIRMADO EMPÍRICAMENTE POR ALDO 2026-08-25**: cero servicios prod actuales en categoría Etología. Query correcta (auditor había escrito `categoria_slug` que no existe — la columna real es `categoria_id` uuid FK a `categorias_servicio`; P6 slip): `SELECT COUNT(*) FROM servicios_publicados s JOIN categorias_servicio c ON c.id = s.categoria_id WHERE c.nombre ILIKE '%etolog%'` → **0**. Divergencia real hoy = 0. Vector abierto para futuras altas.
  - **Fix propuesto (sprint chico, ~1 h)**:
    - Opción 1 (recomendada): eliminar `especies_atendidas` de `camposPorCategoria.ts` para Etología. El campo base ya cubre la respuesta. Cero migration BD — `detalles.especies_atendidas` de servicios existentes queda como dato huérfano que nadie lee.
    - Opción 2: mantener `especies_atendidas` como campo con detalle adicional ("razas especializadas") pero NO como duplicado de la pregunta binaria — reetiquetar + cambiar shape. Más trabajo, mismo problema si no se elimina la duplicación del preset.
    - Voto auditor: **Opción 1**.

- **[cerrado 2026-09-15 sprint D-2 explorar+mapa — 404-SEED-FIX]** GET 404 sobre proveedor seed `b1000001-0000-4000-8000-...` en prod (16:29:52 CLT). Investigación read-only:
  - **Grep del patrón UUID en `.tsx/.ts`**: cero matches en código. Solo aparece en `migrations/20260506_seed_demos_y_es_ejemplo.sql` (definición seed) y en actas históricas.
  - **Sitemap**: [pages/sitemap.xml.tsx:11-23](pages/sitemap.xml.tsx#L11-L23) filtra por vista `proveedores_publicos` que solo expone aprobados. Post-sweep 14-ago (borrado de `es_ejemplo=true` en prod), estos IDs ya no aparecen en el sitemap.
  - **Diagnóstico**: click desde cache SEO viejo (Google indexó antes del sweep, sigue crawleando y da 404) o link compartido externamente (redes sociales, WhatsApp, bookmark). Cero bug del sistema. Google reindexa cuando el crawl vuelva a pasar por el sitemap sin esos IDs — típicamente semanas.
  - **Acción sugerida (opcional, post-launch, si el volumen de 404s crece)**: agregar `next.config.js` redirects 301 para el patrón `/proveedor/b1000001-*` → `/explorar` (o a categoría relevante). Convierte los 404s en tráfico útil hasta que Google reindexe. Sprint chico (~15 min) si querés hacerlo, no urgente.
  - **Monitoreo**: revisar en 7-14 días si el 404 sigue apareciendo con frecuencia en Vercel Analytics / Runtime Logs. Si desaparece → Google reindexó, cerrado natural. Si persiste → hay una fuente externa (email, red social) que mantiene el link vivo — investigar aparte.
  - **Aterrizado 2026-09-15 sprint D-2**: agregado bloque de redirect en [next.config.js](next.config.js) para `/proveedor/:id(b1000001-.*)` → `/explorar` (permanent 301). Cubre los 9 UUIDs seed `b1000001-0000-4000-8000-00000000000X` (X=1..9). Google reindexará gradualmente; hasta entonces, todo click desde cache SEO viejo cae en el catálogo en vez de página 404.

- **[cerrado 2026-08-20, hallazgo lateral badge-f1 en prod] Auth Emails Supabase con dominio propio** — pedido implícito del PO **2026-08-18** (AUTH-EMAIL-1 propuesto tras smoke H3, remitente "Supabase Auth" + asunto en inglés). Aterrizado antes de que el sprint ejecutara: **verificado por Aldo durante smoke S4 F1 prod 2026-08-20**, el correo de confirmación llega desde `hola@pawnecta.com` con template propio en español y copy alineado a F1 ("Tu cuenta ya está activa", "Sube tu carnet cuando quieras"). Custom SMTP debe estar configurado en Supabase Dashboard prod contra Resend (o Zoho). Cerrado sin sprint dedicado — se pasó por otro camino. Ver [ACTA_BADGE_F1.md sección 5](ACTA_BADGE_F1.md#5-hallazgos-no-bloqueantes-detectados-durante-smokes). **Pendientes menores anotados**:
  - **Display name del remitente aparece como "hola"** en vez de "Pawnecta". Fix: Supabase Dashboard prod → Auth → SMTP Settings → cambiar "Sender name" a `Pawnecta`. ~2 min.
  - **Asunto del correo dice "Recibimos tu solicitud"** (lenguaje de postulación, residuo del modelo pre-F1 donde había revisión) mientras el cuerpo dice que la cuenta ya está activa. Fix: Supabase Dashboard prod → Auth → Email Templates → Confirm signup → editar subject a algo alineado con F1 ("Confirma tu correo — Pawnecta" o "Activa tu cuenta en Pawnecta"). ~3 min. **Total: ~5 min config Dashboard, sin código, sin deploy**.

- **[cerrado 2026-09-15 sprint E Bloque UX — DUP-CAMPOS-CATEGORIA]** Campo text libre `comunas_cobertura` (categorías veterinario + traslado) duplicaba la columna estructurada `servicios_publicados.comunas_cobertura` text[] (editable como chips en ServiceFormModal). Los proveedores podían llenar el texto libre (ej. "Todo Santiago") en paralelo al selector estructurado (ej. `["Santiago", "Providencia", ...]`), generando datos incoherentes y ficha pública con la misma info dos veces.
  - **Aterrizado 2026-09-15 sprint E**:
    - `lib/camposPorCategoria.ts` L211 (veterinario) + L234 (traslado): removidas las declaraciones del campo `comunas_cobertura` tipo `text`. El editor deja de mostrarlo — proveedores nuevos no pueden crear el duplicado.
    - `ICONO_POR_CAMPO_KEY` mapea `comunas_cobertura → MapPin` sigue vivo (defensa histórica sin impacto).
    - `ServiceDetailView.tsx` L1191-1204 filtra por camposPorCategoria — al no estar declarado, el texto libre deja de renderizarse en la ficha pública automáticamente.
    - Migración: `migrations/20260915_dup_campos_categoria_comunas_cobertura.sql`. Aplicada a staging (0 filas afectadas, staging sin duplicados legacy). **SQL prod aplicado por PO 2026-09-21**: 1 fila afectada (servicio `2713b823`, traslado). `notas_final` post-migración incluye el sufijo "Cobertura declarada:" con el valor legacy concatenado correctamente al `notas` previo. Assertion `DO $$` verificó cero remanente de la key `detalles.comunas_cobertura`. Migración prod CERRADA.
    - Verificación P8 antidote (positivo conocido): ejecutado en staging con fixture temporal (traslado dummy con `detalles.comunas_cobertura = "Todo Santiago positivo conocido"` y `notas = "Notas previas del proveedor."`) via BEGIN/ROLLBACK. Resultado: key removida, notas quedaron como `"Notas previas del proveedor.\n\nCobertura declarada: Todo Santiago positivo conocido"`. Mecanismo verificado, ROLLBACK ejecutado.
  - **Pendiente (deuda separada, misma familia)**: campo `horario` text libre en categoría `guarderia` (`camposPorCategoria.ts` L396) — DUP-CAMPOS-CATEGORIA análogo, pero **guardería NO tiene alternativa estructurada en F1 todavía** (queda para F3 según [lib/categoriaTemporal.ts:23](lib/categoriaTemporal.ts#L23)). Removerlo hoy dejaría a las guarderías sin ningún mecanismo para declarar horario → decisión de no tocar hasta que F3 aterrice. Cuando F3 llegue, aplicar la misma migración pero con prefijo `"Horario declarado: "`.

- **[CERRADO 2026-09-15 sprint bloque-f Paso 0 — YA CERRADOS por otros sprints, SFM-BUGS-PRE]** Bugs preexistentes en `ServiceFormModal.tsx`. Verificación empírica 2026-09-15:
  - **Descripción sin validación de largo mínimo**: YA CERRADO por sprint panel-prov-fixes (2026-08-27). Verificado en [components/Proveedor/ServiceFormModal.tsx:643](components/Proveedor/ServiceFormModal.tsx#L643) — mínimo **100 caracteres** (stricter que register.tsx que pide 50), con inline error + scroll + focus + toast (sprint f2-ci-fix 2026-09-09 extendió al patrón F2-2B-B). Copy accionable.
  - **Race en select de Categoría**: YA CERRADO por sprint anterior. Verificado en [components/Proveedor/ServiceFormModal.tsx:1558](components/Proveedor/ServiceFormModal.tsx#L1558) — `<option value="" disabled>Cargando categorías…</option>` renderizado cuando `categoriasStatus !== 'ready'`. Cero race visible al abrir el modal.
  - **Consecuencia**: la entrada BACKLOG estaba stale (patrón P8 sobre BACKLOG vs realidad del código). Cero acción código en bloque-f.

- **[abierto — PRIORIDAD MEDIA, inventario del sprint panel-prov-fixes 2026-08-27]** **`error.message` crudo filtrado al user en `ServiceFormModal` — mismo patrón del select de Categoría cerrado por hotfix `dfcab37`, pendiente en 2 flujos más críticos + 9 acumuladores de agenda**. Prioridad media porque son error paths (no ruta feliz), pero es el mismo patrón que sí se corrigió en el select — en algún momento un proveedor va a ver un mensaje de Postgres o un `TypeError` en pantalla, en inglés, sin contexto.
  - **[components/Proveedor/ServiceFormModal.tsx:922](components/Proveedor/ServiceFormModal.tsx#L922)**: `toast.error('Error al actualizar: ' + error.message)` — UPDATE de servicio existente. Ruta crítica: es lo que Aldo o cualquier proveedor ve si el save de una edición falla (constraint violation, RLS, network transient). Fix: mismo patrón que catalogoCategorias — `Sentry.captureException(error, {tags: {component: 'ServiceFormModal', phase: 'update'}})` + toast con copy causa-neutral tipo "No pudimos guardar los cambios. Revisa tu conexión y vuelve a intentar."
  - **[components/Proveedor/ServiceFormModal.tsx:932](components/Proveedor/ServiceFormModal.tsx#L932)**: `toast.error('Error al publicar: ' + error.message)` — INSERT de servicio nuevo. Ruta crítica idéntica a la anterior. Mismo fix con copy "No pudimos publicar el servicio. Revisa tu conexión y vuelve a intentar."
  - **Acumuladores agenda F1/F2**: [L990](components/Proveedor/ServiceFormModal.tsx#L990), [L1001](components/Proveedor/ServiceFormModal.tsx#L1001), [L1013](components/Proveedor/ServiceFormModal.tsx#L1013) (`franjasErr`), [L1050](components/Proveedor/ServiceFormModal.tsx#L1050), [L1062](components/Proveedor/ServiceFormModal.tsx#L1062), [L1075](components/Proveedor/ServiceFormModal.tsx#L1075) (`excErr`), [L1117](components/Proveedor/ServiceFormModal.tsx#L1117), [L1132](components/Proveedor/ServiceFormModal.tsx#L1132), [L1144](components/Proveedor/ServiceFormModal.tsx#L1144) (`blkErr`) — acumulan `error.message` en variables locales que pueden llegar a `toast.error(...)` posteriores. Verificar caso por caso qué path los muestra y si el `.message` llega al user o queda solo en console. Alcance más grande: pueden ser errores de INSERT sobre `disponibilidad_semanal`, `excepciones_agenda`, `bloqueos_estadia` — cada uno con su copy accionable propio ("No pudimos guardar tu disponibilidad", "No pudimos registrar la excepción", etc). Fix estructural: helper compartido `lib/errorTelemetry.ts` que hace `captureException + return sentinel` similar a `catalogoCategorias`, consumido desde los 3 flujos.
  - **Esfuerzo estimado**: ~1 h para los 2 saves críticos (L922, L932) + ~2 h para los 9 acumuladores de agenda con helper compartido. Sprint chico dedicado (`error-copy-svcform` o similar) cuando haya ventana.

- **[abierto — deuda cosmética, inventario del sprint panel-prov-fixes 2026-08-27]** Entry huérfana `especies_atendidas: Stethoscope` en el icon map de [lib/camposPorCategoria.ts:722](lib/camposPorCategoria.ts#L722). Sprint panel-prov-fixes removió el preset `especies_atendidas` de Etología (commit `83d9312`) pero dejó el icon map intacto por decisión PO 2026-08-27 (ampliar la superficie del cambio requería tocar un archivo más — restricción de alcance estricta del sprint). Cero uso funcional (no hay caller para esa key después del remove), cero impacto en render (el consumer `ICONO_POR_CAMPO_KEY` es un lookup por key, keys sin uso no molestan). Limpieza cosmética. **Esfuerzo**: 30 segundos (1 línea a eliminar + verificar grep 0 references) — combinable con cualquier sprint futuro que toque `camposPorCategoria.ts`.

- **[abierto — deuda menor, detectado 2026-08-27 en Runtime Logs prod]** Escaneo automatizado de vulnerabilidades WordPress contra `www.pawnecta.com` — `POST /xmlrpc.php` registrado 27-ago 10:16:39. Rutina en cualquier sitio público, cero riesgo real porque el stack no incluye WordPress (Next.js + Supabase). El request cae en el catch-all 404 de Next después de pasar por el middleware (que ya filtra patterns tipo `wp-*`, `*.php` según [middleware.ts](middleware.ts) del batch REMATE-1 R2a). **Anotable como confirmación de que ya nos están escaneando** — comportamiento esperado post-lanzamiento público. Revisar si conviene:
  - **(a) Verificar que el middleware R2a de REMATE-1 ya cubre `xmlrpc.php` explícito** — grep del middleware; si no está, agregarlo al pattern list para responder 404 en edge, cero cómputo del renderer Next. Costo: 2 min.
  - **(b) Considerar log de estos eventos a Sentry** con severity=info para tracking de intensidad de escaneos (útil como señal si el volumen se dispara — puede indicar targeting activo). Costo: 15 min si el middleware ya bloquea.
  - Sin urgencia. El escaneo es un dato ambiental, no una amenaza. Post-launch cuando haya ventana.

- **[CERRADO 2026-09-21 — supersedido por entry al tope "DMARC"]** DMARC `rua` propio — pedido de PO 2026-08-11. El `rua` del registro `_dmarc.pawnecta.com` quedó apuntando a `dmarc-reports@pawnecta.com` (alias Zoho creado por el PO el 2026-09-21), reemplazando el default GoDaddy `dmarc_rua@onsecureserver.net`. Los reportes agregados de mailbox providers aterrizan ahí desde esa fecha. Ver entry CERRADO al tope del BACKLOG + ítem DMARC-2 abierto (subir a `p=reject` con disparador "un mes de reportes limpios") — evaluación del PO Tramo 3 kickoff decidirá si se aplica antes del freeze pre-launch martes 2026-11-17 16:00 CLT según los reportes acumulados septiembre–noviembre.

- **[cerrado 2026-08-11 `917e4eb` — verificado prod 2026-08-14] Íconos específicos por campo en "Información del servicio"** — pedido de PO **2026-07-31**. Aterrizó en Sweep #2 (`917e4eb feat(sweep-2): pedido PO + 10 mediums quirúrgicos (íconos + email diag + M1-M9/11/12)`), promovido a prod en tag `remate-1-prod-20260811` (2026-08-11). **Verificación prod 2026-08-14** (durante planning Ola 2): ficha real prod `/servicio/52a6e060-14f2-491d-900e-76240318aadc` sirve **34 SVGs con clase `lucide` y cero placeholders `···`** (grep sobre HTML server-rendered). El pedido lleva 3 días cerrado — el estado "abierto" acá era obsoleto, no reflejaba el aterrizaje. Estado técnico: `ICONO_POR_CAMPO_KEY` mapa 30+ keys → íconos Lucide (`lib/camposPorCategoria.ts:660-750`), consumido por `renderCampoCard` de `ServiceDetailView.tsx:1156`, fallback `FALLBACK_ICONO_CAMPO = MoreHorizontal` para keys futuros sin entry. Boolean sigue con checkmark accent en verde. **Mapa original propuesto (ejecutado)**:
  - **Duración** (`duracion_min`, `duracion_horas`) → `Clock`
  - **Razas** (`razas_grandes`, `razas_especiales`, `razas_fuerza`) → `PawPrint` (o `Bone` si existe)
  - **Radio / cobertura / zona** → `MapPin`
  - **Parque / lugar** → `Trees` (o `TreePine`)
  - **Peso** → `Scale`
  - **Edad** → `Cake`
  - **Capacidad** → `Users`
  - **Cámara / vigilancia** → `Video` (o `Camera`)
  - **GPS** → `Navigation`
  - **Fotos / reporte visual** → `Camera` (o `ImagePlus`)
  - **Vehículo** → `Car`
  - **Certificación / diploma** → `Award`
  - **Especialidad médica** → `Stethoscope`
  - **Modalidad** → `Home` / `Monitor` / `Building` según valor
  - **Fallback** → `MoreHorizontal` (Lucide) — coherente con el set del proyecto.

  **Criterio de cierre**: cero `···` visibles en las fichas de las categorías actuales con sus campos estándar. Verificable con smoke visual en `/servicio/{id}` por cada categoría (hospedaje, guardería, paseos, peluquería, adiestramiento, veterinario, traslado, cuidado, etología, retratos). Referencia técnica: sección `## Deuda técnica / pulido` (línea original que se mantiene con puntero → esta sección).

- **[abierto — PRIORIDAD MEDIA, sprint propio, detectado 2026-08-27 durante smoke S6 del hotfix panel-prov-fixes]** **Duplicaciones campo-específico vs formulario base en `lib/camposPorCategoria.ts` — inventario completo** — pedido de PO **2026-08-27**. Contexto: el hallazgo empírico de Aldo en modo edición sobre Guardería reveló que el bloque "Disponibilidad" del formulario base (Lun a Dom con hora inicio/fin — dato estructurado que alimenta agenda F1/F2) convive con un campo `horario` texto libre en el preset de Guardería (`camposPorCategoria.ts:396`, requerido, placeholder "Ej: Lunes a viernes 8:00-18:00"). Peor que el caso `especies_atendidas` de Etología cerrado previamente porque acá uno es dato estructurado filtrable que el producto USA (agenda, slots, ficha) y el otro es texto libre sin validación — un proveedor puede marcar Mar/Jue/Sáb en el bloque estructurado y escribir "lunes a viernes" en el texto libre, y el tutor ve una contradicción visible en la ficha. Regla operativa nueva: cero descubrimiento de-a-uno cada vez que se abre el modal en categoría distinta — inventario completo antes del sprint dedicado.

  **Inventario auditor 2026-08-27** (grep `lib/camposPorCategoria.ts` completo, cruzado contra campos del formulario base `title, descripcion, precio_desde/hasta, unidad_precio, categoria_id, mascotas_aceptadas, comunas_cobertura[], fotos[], disponibilidad{lun..dom, hora_inicio, hora_fin}, detalles`):

  **A. Duplicados claros (dato estructurado del base + campo específico duplica misma información)**:
  1. **`guarderia.horario`** (`camposPorCategoria.ts:396`, `tipo: 'text'`, `requerido: true`) vs bloque **Disponibilidad Lun-Dom estructurada** del formulario base. Placeholder "Ej: Lunes a viernes 8:00-18:00" solapa 100% con lo que ya se captura en 7 selectores hora inicio/fin. **Grave** porque es requerido → cada Guardería nueva llena AMBOS.
  2. **`veterinario.comunas_cobertura`** (`camposPorCategoria.ts:211`, `tipo: 'text'` texto libre "Ej: Providencia, Las Condes, Vitacura") vs **`comunas_cobertura[]`** (multiselect estructurado del formulario base). **Doble confusión** porque comparte NOMBRE exacto con el campo del base pero es texto libre en vez de multiselect. El proveedor no distingue cuál es cuál.
  3. **`traslado.comunas_cobertura`** (`camposPorCategoria.ts:234`, `tipo: 'text'` texto libre "Ej: Todo Santiago, Región Metropolitana") vs **`comunas_cobertura[]`** (multiselect base). Mismo bug estructural que veterinario — mismo nombre, tipo divergente.
  4. **`paseos.comunas_adicionales`** (`camposPorCategoria.ts:193`, `tipo: 'text'` "Ej: Ñuñoa, Macul") vs **`comunas_cobertura[]`** (multiselect base). Nombre distinto ("adicionales") pero información redundante — el proveedor puede listar acá comunas que ya están en el multiselect base.

  **B. Duplicados parciales (campo específico complementa el base con dimensión numérica — decisión conceptual)**:
  5. **`radio_cobertura_km`** presente en 7 categorías (`cuidado:156`, `paseos:191`, `peluqueria:262`, `adiestramiento:302`, `veterinario:210`, `traslado:233`, `etologia:381`). NO son duplicados directos porque son cuantitativos (km) mientras `comunas_cobertura[]` es cualitativo (nombres) — se complementan. Pero el patrón se repite en 7 de 10 categorías → conviene decidir si `radio_cobertura_km` debe promoverse al formulario base como campo canónico único, con derivación cruzada (radio ↔ comunas cubiertas) o mantenerse como campo específico duplicado. Baja prioridad si `comunas_cobertura[]` sigue siendo la fuente autoritativa de filtro en `/explorar`.
  6. **`paseos.zona_paseo`** (`camposPorCategoria.ts:192`, texto libre "Parque O'Higgins, Parque Forestal"). NO duplica base directamente porque son sub-locaciones (parques específicos, no comunas). Pero está en el mismo bloque conceptual "dónde presta" — evaluar si mueve a campo geográfico separado o queda como notas.

  **C. Ya resueltos previamente**:
  7. ~~`etologia.especies_atendidas`~~ — cerrado en commit `83d9312` (sprint panel-prov-fixes, 2026-08-27). Ya duplicaba `mascotas_aceptadas` del base.

  **D. Otros específicos que NO duplican pero conviene documentar (no bloquean el sprint)**:
  - `cuidado.mascotas_propias` + `tipo_mascotas_propias` (L147-148) → mascotas del CUIDADOR, semántica opuesta al `mascotas_aceptadas` del base (que son las del TUTOR que el proveedor acepta). Nombres cercanos, semántica distinta — riesgo de confusión de proveedor. Documentar el par en placeholder o label ampliado.
  - `cuidado.modalidad` (multiselect: casa_cuidador/casa_tutor/recinto), `peluqueria.modalidad`, `adiestramiento.modalidad`, `etologia.modalidad`, `retratos.modalidad_entrega`. NO existe `modalidad` en el formulario base. Legítimamente específicos, no duplican.

  **Esfuerzo grueso estimado del sprint dedicado**: **medio día – 1 día** distribuido en (i) Decisión sobre A.1 `guarderia.horario` — remover del preset y usar sólo Disponibilidad base (~30 min + smoke); (ii) Renombrar/tipar A.2 `veterinario.comunas_cobertura` (colisión de nombre + tipo con el multiselect base) — opciones: eliminar y confiar en base, o renombrar a `comunas_cobertura_notas` con placeholder aclaratorio "detalle adicional sobre cobertura si aplica" (~45 min); (iii) mismo A.3 con `traslado.comunas_cobertura` (~45 min); (iv) A.4 `paseos.comunas_adicionales` — decisión eliminar-o-renombrar-a-notas (~30 min); (v) B.5 `radio_cobertura_km` — decisión de PO sobre promover a base o mantener por categoría (~15 min discusión); (vi) Migración de datos existentes en `servicios_publicados.detalles` si se eliminan keys (sanitizer + smoke fichas) (~1-2 horas); (vii) Smokes visuales cobertura fichas 10 categorías (~1 hora).

  **Impacto UX si NO se aterriza**: contradicciones visibles al tutor en fichas Guardería/Veterinario/Traslado/Paseos donde el proveedor llena ambos campos con info incompatible. Filtro `/explorar` sigue funcionando (usa siempre el estructurado del base), pero copy inconsistente reduce confianza.

  **Decisión**: sprint propio post-launch, después de que el volumen de servicios reales suba y el hallazgo de contradicciones tenga muestra empírica.

- **[abierto — PRIORIDAD BAJA, pregunta abierta anotada 2026-08-27]** **Asimetría de `e.preventDefault()` en el submit de `ServiceFormModal` entre camino de éxito vs camino de error** — pregunta de PO **2026-08-27** post-smoke Escenario B. Contexto: el smoke empírico de Aldo en staging (SELECT COUNT servicios_publicados antes/después = delta 1 con UN solo click en "Publicar Servicio") descartó doble INSERT/UPDATE en el camino de éxito. El hotfix `type="button"` cierra el vector estructural. Pero queda pregunta abierta sin explicación completa: si `handleSubmit` ejecutaba dos veces (por `onClick` + por submit del `<form>` default), el `e.preventDefault()` que Aldo verificó como funcional en el camino de éxito debería haber sido igualmente funcional en el camino de error donde SÍ se vieron dos toasts consecutivos. La asimetría no está explicada — hay algo distinto entre ambos paths que hace que un preventDefault intercepte y el otro no. Hipótesis a NO adoptar sin evidencia (P8 11ª — cero atribución causal sin verificar): puede ser reentrada async, orden de listeners, error thrown que bypassa el bubble, o algo del ciclo React synthetic event. **Sin resolver, no bloquea nada** (el vector estructural quedó cerrado por el fix del `type="button"`). Se anota para dejar constancia y no fabricar mecanismo. Retomable como diagnóstico frío si algún bug futuro relacionado con submits duplicados vuelve a aparecer.

- **[abierto — PRIORIDAD ALTA, revisar ANTES del lanzamiento, detectado durante apply prod del sprint admin-visibilidad 2026-08-27, ampliado 2026-09-01 durante F2B sprint notificaciones]** **Default privileges divergentes entre staging y prod: en AMBOS entornos, toda función nueva del schema public nace con EXECUTE otorgado a `anon` Y `authenticated`** — hallazgo empírico del PO durante apply de la migration `20260827_admin_listar_proveedores_rpc.sql` en prod. **Ampliación 2026-09-01** durante apply de F2B (`20260828_notify_proveedor_new_eval_oficializar.sql`): el patrón NO se limita a `anon` — también aplica a `authenticated`. En admin-visibilidad se detectó solo el caso `anon` porque era el que fallaba el smoke; F2B destapó que `REVOKE FROM PUBLIC + FROM anon` deja `authenticated_puede=true` hasta agregar `REVOKE FROM authenticated` explícito. **Verificación empírica staging 2026-09-01**: post `CREATE FUNCTION notify_proveedor_new_eval` + `REVOKE FROM PUBLIC + FROM anon`, `has_function_privilege('authenticated', ..., 'EXECUTE')` retornó `true`; tras `REVOKE FROM authenticated`, retornó `false`. Los 3 REVOKE deben ir juntos (PUBLIC + anon + authenticated) en toda migration nueva mientras no se resuelva la deuda estructural. Adicionalmente, la migration F2B en `main @ 47ec797` fue actualizada con los 3 REVOKE (commit siguiente) como plantilla.

  **Contexto**: la migration se aplicó en staging con `REVOKE ALL FROM PUBLIC + GRANT EXECUTE TO authenticated` y quedó con `anon_can_call = false` con un solo Run. En prod, el mismo bloque idéntico dejó `anon_can_call = TRUE`. Investigación empírica del PO reveló que el mecanismo real NO era ni "REVOKE no toma junto al CREATE" (mi hipótesis inicial) ni "bloque entero funciona" (mi hipótesis correctiva) — ambas eran incorrectas.

  **7 evidencias del diagnóstico (PO 2026-08-27, orden cronológico)**:
  1. Bloque completo con un solo Run → `anon_can_call = TRUE`.
  2. `REVOKE ALL ... FROM PUBLIC` aparte → sigue en `TRUE`.
  3. `SELECT proacl FROM pg_proc WHERE proname='admin_listar_proveedores'` → el privilegio estaba como `anon=X/postgres` **DIRECTO en la función**, no via `PUBLIC`. `proacl = {postgres=X/postgres, authenticated=X/postgres, service_role=X/postgres, anon=X/postgres}`.
  4. `SELECT * FROM pg_auth_members WHERE member = (SELECT oid FROM pg_roles WHERE rolname='anon')` → CERO filas. **`anon` NO es miembro de `authenticated`** — descartada esa hipótesis alternativa.
  5. `SELECT * FROM pg_default_acl WHERE defaclnamespace = 'public'::regnamespace` → el schema `public` en prod tiene **DEFAULT PRIVILEGES que otorgan EXECUTE a `anon` sobre toda función nueva**. Se aplican en el momento del `CREATE FUNCTION`, entonces ni un REVOKE anterior al CREATE ni un REVOKE FROM PUBLIC posterior lo tocan (apuntan al lugar equivocado).
  6. **Control positivo (P8)**: `has_function_privilege('anon', 'public.is_admin()', 'EXECUTE')` → también `TRUE` en prod. `is_admin()` es función preexistente que este sprint NO toca — confirma que el hallazgo es sistémico del schema, no del RPC nuevo.
  7. **Fix inmediato**: `REVOKE ALL ON FUNCTION public.admin_listar_proveedores() FROM anon;` — corrió limpio, `anon_can_call = FALSE`.

  **Divergencia staging vs prod**: staging NO tiene esos default privileges (verificable con la misma query paso 5 contra `jmtadvdkicyylcwjcmcl`), por eso el mismo bloque idéntico funciona sin `REVOKE FROM anon` en staging pero no en prod. **Fuentes probables de la divergencia**: (i) migración legacy manual en prod que agregó los defaults sin trackear; (ii) Supabase init template distinto entre proyectos según cuándo se crearon; (iii) alguna acción admin manual en Supabase Studio que otorgó defaults sin dejar rastro en `migrations/`. Ninguna hipótesis verificada — requiere auditoría de `pg_default_acl` completa en ambos entornos + trazado con SUPABASE MIGRATION HISTORY.

  **Consecuencia operativa hasta que se resuelva la deuda**:
  - **Cualquier RPC nuevo en prod hereda EXECUTE a anon por default**. `REVOKE FROM anon` explícito es OBLIGATORIO en la migration, no basta con `REVOKE FROM PUBLIC`.
  - **Otras funciones preexistentes** pueden tener el mismo hueco (control positivo `is_admin()` lo confirma). Requiere auditoría cross-schema: `SELECT proname FROM pg_proc p JOIN pg_namespace n ON n.oid=p.pronamespace WHERE n.nspname='public' AND has_function_privilege('anon', p.oid, 'EXECUTE')`. Cada match es un vector potencial — evaluar gate propio de la función (si tiene `is_admin()` inline, sigue seguro aunque anon pueda llamarla; si no, es fuga).

  **Fix estructural propuesto (sprint dedicado ANTES del lanzamiento)**:
  1. Auditar `pg_default_acl` en prod: identificar qué GRANT default está activo, quién lo puso, cuándo.
  2. `ALTER DEFAULT PRIVILEGES IN SCHEMA public REVOKE EXECUTE ON FUNCTIONS FROM anon;` — remover el default. Cero impacto en funciones existentes (solo afecta futuras).
  3. Auditar funciones preexistentes que hoy tienen `anon EXECUTE`: para cada una, evaluar si tiene gate interno (`is_admin()` o similar). Si sí, dejar como está. Si no, `REVOKE FROM anon` explícito.
  4. Alinear staging con prod (o al revés, según decisión de qué config es la correcta a mantener).

  **Costo grueso**: ~2-3 horas (auditoría + bloque de REVOKEs + verificación). Sprint chico dedicado, bloqueante para lanzamiento porque cualquier RPC futuro que se olvide del `REVOKE FROM anon` explícito abre superficie.

  **Regla operativa candidata para CLAUDE.md** (redacción cierra PO): verificar un privilegio con `has_function_privilege` no alcanza para saber DE DÓNDE viene ese privilegio. Ante un resultado inesperado, leer `pg_proc.proacl` + `pg_auth_members` + `pg_default_acl` **antes** de proponer un fix. Dos REVOKE al rol equivocado se hicieron antes de mirar el ACL — pérdida de tiempo evitable con la query correcta al principio.

- **[abierto — PRIORIDAD MEDIA, detectado durante sprint cuelgue-diag ronda 3, 2026-08-28]** **Degradación silenciosa de permisos en UI cuando la carga de perfil falla** — hallazgo INDEPENDIENTE del fix del cuelgue intermitente, aunque emerge del mismo mecanismo. Anotado como pedido PO explícito durante análisis del snapshot ronda 2 (`await __cuelgueDx()` mostró `hasSession: true` post-episodio mientras el header ya había cambiado "Admin" → "Usuario").

  **Mecanismo estructural**:
  - Cuando el `Promise.all` de [contexts/UserContext.tsx:190-201](contexts/UserContext.tsx#L190-L201) falla (por cuelgue con timeout, por network transitorio, por cualquier throw en la query de perfil), el catch en [L280-287](contexts/UserContext.tsx#L280-L287) setea explícitamente `setProfile(null)` + `setCapabilities(GUEST_CAPABILITIES)`.
  - El comentario del código lo declara intencional: `"Profile query failed — KEEP the user logged in, just with minimal state"`. La sesión Supabase permanece viva, `user` sigue poblado, `isAuthenticated` sigue `true`.
  - Pero `profile === null` → el Header lee roles con fallback en [L126](contexts/UserContext.tsx#L126): `const roles = profile?.roles || ['usuario']`. **Un admin real queda con `roles = ['usuario']` en la UI**.
  - Consecuencia visible: el header renderiza "Usuario" en vez de "Admin". Tabs, menús, capabilities derivadas (`canViewSitterDashboard`, `canPublishProfile`, etc.) caen a `GUEST_CAPABILITIES`.

  **Evidencia empírica que lo confirmó** (snapshot PO 2026-08-28 tarde, después del episodio):
  - `getSessionTest: { ok: true, hasSession: true, error: null }` — sesión Supabase intacta.
  - `dataFetchTest: { ok: true, status: 200, rowCount: 1 }` — cliente sano end-to-end.
  - Header pasó de "Admin" a "Usuario" durante el cuelgue, sin ninguna acción del usuario, sin logout, sin toast, sin banner de error.

  **Superficies afectadas** (no exhaustivo — verificar en el sprint del fix):
  - Todos los links del dropdown del avatar del Header — cambian según `providerStatus === 'aprobado'` + `hasSeekerProfile`. Al degradar a `profile=null`, `providerStatus='none'`, `hasSeekerProfile=false` → dropdown pierde acceso a "Panel de proveedor", "Mis reservas", "Mis mascotas", "Mis favoritos".
  - `/admin` — el checkAuth de [pages/admin.tsx:100-118](pages/admin.tsx#L100-L118) hace su propia query a `proveedores` con `roles, estado`. Si ese query también falla en el catch, el admin ve "Acceso restringido" inline en lugar del panel — pero puede recuperar volviendo a intentar. Si el hydrate del UserContext fue el que falló pero admin.tsx checkAuth resuelve OK, el admin entra al panel PERO el Header muestra "Usuario".
  - RoleGuard con `requiredRole='admin'` hace su propia query DB (no depende de `profile.roles` del context) — probablemente sobrevive el fallo del hydrate. Pero cualquier consumer que lea `useUser().roles` directo cae al fallback `['usuario']`.

  **Por qué es problemático** (independiente del cuelgue):
  - **Silencioso**: cero aviso al usuario. Ni toast, ni banner, ni cambio de icono, nada. El admin cree que sigue siendo admin y navega el sitio como usuario común sin saber por qué faltan opciones.
  - **Reversible pero no auto-recuperable**: el `refreshProfile()` existe en el context pero no se llama automáticamente después de un catch. El usuario tiene que loguearse de nuevo (o hacer F5) para recuperar `profile` poblado.
  - **Escala con el cuelgue**: mientras el bug del cuelgue exista, esta degradación se dispara cada vez. Fix del cuelgue reduce frecuencia pero no elimina el vector — cualquier network transient puede dispararlo.

  **Fix candidato (no diseñar ahora)**:
  - **Opción A**: al entrar al catch, mostrar toast/banner explícito ("No pudimos cargar tu perfil, intenta recargar"). Requiere que Header/consumers renderen el error state.
  - **Opción B**: al entrar al catch, disparar retry con backoff (2s, 5s, 10s) hasta N intentos. Si todos fallan, entonces sí mostrar el error explícito.
  - **Opción C**: en vez de setear `profile=null`, MANTENER el `profile` previo si existía. Solo resetear en `SIGNED_OUT`. Trade-off: cache stale si el perfil cambió server-side entre hydrates. Pero es mejor que perder rol silente.
  - **Opción D**: preservar `roles` del user object de Supabase Auth JWT (si están ahí como claim) en lugar de depender de la query de perfil. Requiere pipeline server-side que meta roles en el JWT. Más invasivo.

  **Sprint dedicado post-fix del cuelgue** — no antes, para no enmascarar el cuelgue mismo. Prioridad MEDIA (no bloquea funciones críticas pero es rotura de contrato de UX). Escala a ALTA si volumen del cuelgue en users reales pasa un umbral (a decidir por PO cuando haya data de telemetry).

- **[abierto — PRIORIDAD MEDIA, detectado + repro-verificado durante smokes staging admin-visibilidad 2026-08-27]** **Copy "sesión expiró" mostrado a personas que NUNCA tuvieron sesión** — pedido PO **2026-08-27**, PARADO durante el sprint `admin-visibilidad` porque el fix NO es trivial ("cambio de string" es engañoso — toca lógica de routing en 2+ archivos).

  **Repro empírico completo del PO 2026-08-27** (refuta la hipótesis inicial del auditor que decía "es rebote de no-admin"):
  1. **Sin sesión**, entrar a `/admin` → redirige a `/login?reason=expired&redirect=%2Fadmin` con copy "Tu sesión expiró. Vuelve a ingresar y te llevamos de nuevo a donde estabas." **← Este es el disparador real**.
  2. Desde ese login, autenticar con proveedor no-admin (`petmatecl+el1@gmail.com`) → vuelve a `/admin` y muestra login form inline "Acceso restringido". Sin loop, sin fuga de datos.
  3. Logout desde `/admin` como admin → cae al home limpio, sin mensaje.

  **Diagnóstico correcto**: el rebote de no-admin funciona bien y no dispara el copy incorrecto — [pages/admin.tsx:227](pages/admin.tsx#L227) muestra login form inline con heading "Acceso restringido" (cero redirect, cero flag `expired`). El bug real es distinto: **cualquier guest deslogueado que entre directo a una ruta protegida recibe `?reason=expired`**, y el copy afirma que "tu sesión expiró" cuando la persona nunca tuvo una para expirar. Misma familia del patrón "sala de espera / pantalla afirma causa no verificada" que llevamos toda la semana desarmando (CLAUDE.md → "Una pantalla de estado no debe afirmar una causa que no verificó").

  **Superficies involucradas** (a validar en el sprint del fix):
  - Handler `SIGNED_OUT` de [contexts/UserContext.tsx:328-333](contexts/UserContext.tsx#L328-L333) dispara `?reason=expired` en protected paths — correcto cuando la sesión efectivamente existió y se cerró; **incorrecto cuando el guest nunca tuvo sesión y aterriza directo**.
  - [components/Shared/RoleGuard.tsx:20-23](components/Shared/RoleGuard.tsx#L20-L23) cuando `!isAuthenticated` hace `router.replace("/login")` sin flag — este path también termina mostrando el copy incorrecto si algún caller (o el mismo UserContext concurrente) inyectó `?reason=expired` antes.
  - Banner en [pages/login.tsx:167-171](pages/login.tsx#L167-L171) que renderiza el copy solo cuando `router.query.reason === 'expired'`.

  **Fix propuesto** (~30-45 min, más chico que la propuesta anterior porque no requiere separar 2 flags nuevos — solo distinguir "hubo sesión que se cerró" vs "nunca hubo sesión"):
  1. Extender UserContext L328-333 para NO agregar `?reason=expired` cuando la sesión previa era null desde el mount (guest puro que aterrizó directo). Solo dispararlo cuando hubo un `user` poblado que se cerró.
  2. RoleGuard: agregar rama explícita para caso "sin sesión previa" que redirija a `/login?redirect=...` sin `?reason`, así el banner de login pasa al context banner de `redirect` ("Ingresa para continuar donde estabas" o el mapeado por path — ya existe la lógica en `getRedirectMessage`).
  3. Copy actual "Tu sesión expiró..." queda intacto para los 5 sitios de submit que sí capturan expiración genuina.

  **Hallazgo menor del mismo flow (PO 2026-08-27)** — en la pantalla inline "Acceso restringido" de [pages/admin.tsx:227](pages/admin.tsx#L227), el header sigue mostrando la sesión activa (nombre + avatar del usuario logueado) mientras el card pide correo y contraseña de nuevo. Confuso, no bloqueante. Fix candidato: ocultar el Header o mostrar copy que reconozca la sesión activa ("Estás logueado como X pero no tienes acceso a esta sección"). Piggyback natural del sprint que arregle el copy principal, o standalone ~15 min.

  **Restricción**: dejado en BACKLOG por instrucción explícita del PO durante el sprint (`admin-visibilidad`, "Si separar los dos casos NO es un cambio trivial de string y toca lógica de routing/guards, PARÁ y avisame antes de tocar nada — en ese caso va al backlog y aplicamos sin este punto"). Sprint chico dedicado. Prioridad media — el copy es misleading pero no bloquea a usuarios reales; el smoke de seguridad quedó verde y cerrado (petmatecl+el1@gmail.com rebota correctamente sin fuga de datos, admin `acanocts@gmail.com` entra sin problema, gate discrimina por rol).

- **[abierto — PRIORIDAD MEDIA (subida desde BAJA 2026-08-28 tras segunda superficie confirmada), detectado durante smokes staging admin-visibilidad 2026-08-27 + preview cuelgue-diag 2026-08-28]** **Scroll no vuelve al tope al cambiar de tab — patrón general de navegación por tabs** — hallazgo inicial en `/admin`, ampliado a segunda superficie que revela un problema del PATRÓN, no un caso puntual.

  **Superficie 1 — `/admin`** (2026-08-27, sprint admin-visibilidad): al alternar entre tabs del panel admin (Métricas / Proveedores / Feedback / etc.), el scroll queda en la posición del tab anterior en vez de subir al tope del contenido del tab nuevo. Fricción moderada cuando el tab anterior tenía scroll largo (ej. lista completa de proveedores) y el nuevo tab tiene contenido corto.

  **Superficie 2 — Panel de proveedor `/proveedor`** (2026-08-28, preview cuelgue-diag, sesión admin): con tabs Servicios / Perfil / Evaluaciones / Mensajes / Métricas / Solicitudes. Click en tab "Evaluaciones" mantiene la posición del scroll anterior — PO aterrizó mirando el FOOTER, tuvo que subir a mano para ver el contenido del tab que acababa de abrir. **Agravante**: el área de contenido de Evaluaciones se ve VACÍA en la captura → al aterrizar abajo NO hay señal visual de que haya algo más arriba, la página se lee como si fuera solo footer. **A verificar en el sprint**: si Evaluaciones estaba realmente vacía o si el contenido estaba arriba fuera de viewport (segundo agravante distinto: empty state incorrecto vs bug de scroll).

  **Qué cambia el patrón (subida de prioridad BAJA → MEDIA)**: dos superficies distintas afectadas con arquitecturas de tabs distintas (`/admin` con sidebar sticky vertical + `activeTab` state, `/proveedor` con tabs horizontales + su propio state manager) apuntan a **problema del patrón de navegación por tabs**, no caso aislado. Con dos rotas confirmadas, es probable que estén todas.

  **Pauta al abrir el sprint**:
  1. Relevar TODAS las superficies del sitio con navegación por tabs — grep por `activeTab`, `useState.*[Tt]ab`, componentes tipo Tabs/TabPanel — no solo las conocidas.
  2. Verificar el comportamiento de scroll en cada una.
  3. Diseñar fix como **patrón común** (componente wrapper, hook custom `useScrollToTopOnTabChange(activeTab)`, o utility en el layout compartido), NO como parche por pantalla. Si el patrón se implementa una vez, futuros tabs quedan cubiertos automáticamente.

  **Fix candidato (no diseñar ahora)**: hook `useEffect(() => window.scrollTo({ top: 0, behavior: 'smooth' }), [activeTab])` extraído a `lib/hooks/useScrollToTopOnTabChange.ts`. Cero migración BD. Costo grueso ~30 min (hook + retrofit en 2 superficies conocidas + auditoría de resto) + smoke visual por superficie.

  **Prioridad MEDIA** — no bloquea funcionalidad, pero afecta UX en múltiples pantallas de forma consistente. Sigue por debajo del cuelgue intermitente. Sprint chico dedicado o piggyback en próximo touch a alguno de los paneles con tabs.

- **[abierto — PRIORIDAD ALTA, preferencia PO explícita 2026-08-27]** **Vista unificada de personas en /admin (proveedores + tutores en un solo lugar con filtro por rol)** — pedido del PO **2026-08-27** durante el sprint `admin-visibilidad`. Contexto: hoy el panel `/admin` solo lista proveedores (`ProveedorManagementList` como tab, más `pages/admin/proveedores.tsx` que es fork). Los **6 tutores registrados** no tienen ninguna superficie de visibilidad — el PO no sabe quiénes son, cuándo llegaron, ni si confirmaron su correo. Preferencia de diseño **explícita**: **una sola vista de personas con filtro por rol**, no dos listas separadas. Los campos comunes son casi todos (nombre, correo, comuna, fecha registro, estado de confirmación); lo específico por rol es poco (proveedor → count de servicios, tutor → count de mascotas + count de solicitudes). Dos vistas obligan a mirar en dos lados para responder preguntas naturales tipo "¿quién llegó esta semana?" o "¿cuántas cuentas dormidas tengo en total?".

  **Extensibilidad del RPC nuevo** (evaluación auditor 2026-08-27, respuesta directa al pedido del PO): el `admin_listar_proveedores()` que aterrizó en este sprint **NO se puede extender trivialmente a tutores** — retorna `RETURNS TABLE(...)` con columnas específicas del perfil proveedor (rut, verificacion_estado, es_placeholder, es_ejemplo, n_servicios, n_servicios_activos, etc.) que no aplican a tutores. Extender con más columnas nullables mezclaría dos entidades diferentes en un mismo shape → deuda de tipos y confusión en el caller.

  **Camino recomendado** (más limpio y barato en el largo plazo):
  1. **RPC nuevo `admin_listar_personas()`** con shape unión pequeña de campos comunes (id, nombre, apellido_p, email_auth, email_confirmado, comuna, created_at, roles[], last_sign_in_at) + `tipo_perfil enum('proveedor','tutor','ambos','solo_auth')`.
  2. **Dos RPCs secundarios para el detalle específico**: reusar `admin_listar_proveedores()` cuando el PO filtra "solo proveedores" o abre el detail drawer de uno; agregar `admin_detalle_tutor(tutor_id)` para el drawer de tutor (mascotas + solicitudes). Los detalles caros no se cargan en la lista principal → renderiza rápido incluso con 200+ personas.
  3. **UI**: reemplaza el tab "Proveedores" por tab "Personas". Filtro dropdown con opciones "Todos / Proveedores / Tutores / Solo cuenta auth (sin perfil)". Row click abre drawer contextual (proveedor o tutor).

  **Costo estimado**: sprint propio **~4-6 horas** (RPC nuevo + segundo RPC detalle tutor + refactor de tab + drawer contextual). El sprint no es barato pero es menor que "mantener dos listas separadas + rehacer email/badge/copiar en la lista de tutores desde cero cuando aparezca".

  **Contexto de valor**: **primer proveedor real orgánico llegó hoy** (Juan Bou, ver item propio abajo). En breve va a haber tutores orgánicos también — la vista unificada es prerequisito para operar sanamente al escalar. No urgente hoy con 6 tutores, urgente en el momento que sean 60. Ventana natural post-launch, antes del primer sprint de campañas de activación.

- **[abierto — PRIORIDAD BAJA, note-only 2026-08-27]** **Paginación en `FeedbackList` cuando supere ~50 filas** — deuda anotada durante el sprint `admin-visibilidad`. Hoy cero filas de feedback en prod; el componente renderiza toda la lista con orden `created_at DESC`. Umbral operativo para agregar paginación server-side (`.range(from, to)` de supabase-js): **~50 filas visibles simultáneas**. Debajo de eso, filtro + scroll basta. Encima de eso, el DOM se pone lento en cell renders + el scroll a los envíos viejos se vuelve fricción. Cuando el volumen suba, agregar botones "Cargar más" o paginación por páginas de 25. Cero cambio de RLS, cero cambio de RPC (no hay RPC, es query directa). Sprint chico ~1 hora cuando corresponda.

- **[abierto — deuda de arquitectura light 2026-08-27]** **Dos listas de proveedores en rutas distintas del admin** — detectado durante el sprint `admin-visibilidad`. Hoy conviven:
  - **`components/Admin/ProveedorManagementList.tsx`** ← montado desde [pages/admin.tsx:12,376](pages/admin.tsx#L12) como tab del panel principal `/admin?tab=proveedores`. Columnas: Proveedor / Contacto / Servicios / Estado / Acciones. **Esta es la lista canónica** — el PO la usa al hacer clic "Proveedores" en la sidebar de `/admin`. El sprint `admin-visibilidad` modificó ESTA (email real + badge confirmado + copiar).
  - **`pages/admin/proveedores.tsx`** ← página independiente en ruta `/admin/proveedores`. Componente `GestionProveedores` inline (652 líneas). Columnas: Proveedor / Ubicación / Registro / Estado / Acciones. **Distinta** — comparte lógica del componente anterior pero es fork, con features levemente distintas (modales inline, filtro placeholder incluido, sin tab de count).
  - **Deuda**: cualquier fix (agregar email confirmado, badge, comuna nueva) hay que hacerlo 2 veces si se quiere consistencia. El sprint `admin-visibilidad` NO tocó `pages/admin/proveedores.tsx` — quedó desfasado con la vista canónica.
  - **Fix propuesto**: redirect 308 permanente de `/admin/proveedores` → `/admin?tab=proveedores` + eliminar `pages/admin/proveedores.tsx` (652 líneas menos). Verificar que no hay links internos apuntando a la ruta (grep `href="/admin/proveedores"` retorna 0 matches actualmente si no me equivoco — verificar antes del sprint). Prioridad media, sprint chico ~30 min + smoke. **Se resuelve solo si se aterriza también** el pedido de vista unificada de personas arriba — ese sprint ya toca el mismo componente y puede consolidar todo.

- **[abierto — DATO DE VALOR, cero acción, 2026-08-27]** **Primer proveedor real orgánico**: **Juan Bou** completó signup en prod el **2026-08-27 a las 15:18** (sin campaña previa, llegada orgánica), confirmó correo **17 segundos después**, aprobado automático (sprint badge-f1). Todavía no publica ningún servicio. **Primera evidencia empírica** de la ruta signup → confirmación → aprobación funcionando para un tercero real (no proveedor ejemplo, no cuenta de test del equipo). Anotado como referencia para futuro flow de "monitoreo de proveedores nuevos que no publican" — Juan es candidato natural. **Sin urgencia hoy**; cuando el PO decida arrancar campañas de activación o el flow de recuperación de dormidos (H4), incluir a Juan como monitored en el primer batch.

- **[patrón reconocido, anotado en CLAUDE.md pendiente 2026-08-27]** **"Infraestructura sin superficie" — anti-patrón recurrente en el proyecto**. Aterrizado durante el sprint `admin-visibilidad` (P2 feedback admin) pero confirmado como patrón que apareció múltiples veces esta semana:
  - **`feedback_submissions`** — tabla completa desde 20260508: schema + RLS con `feedback_submissions_select_admin USING (is_admin())` + `feedback_submissions_update_admin` + trigger updated_at. **Cero superficie UI que la lea** hasta este sprint. La policy dice "es para el admin" pero el admin no tenía dónde ver los feedback. Aldo tenía que ir a Supabase Studio a hacer SELECT manual.
  - Patrones equivalentes de la semana: `email_publico` como columna opcional que nadie llena porque no está en el signup obligatorio (P1 del mismo sprint), `direcciones` como tabla FK usuario pero sin superficie que la consuma en el flow tutor, `notas_admin` de proveedores sin control de edición en el panel, etc.
  - **Lección operativa**: cuando se diseña una tabla + RLS + trigger con intención admin, agendar en el mismo sprint (o el inmediato siguiente) la superficie UI que la consume. Sin superficie, la infraestructura es un compromiso de mantenimiento sin retorno de valor — la deuda queda invisible hasta que aparece una necesidad ("necesito ver los feedbacks") y descubrimos que faltó lo último.
  - **Regla candidata para CLAUDE.md**: cualquier `migrations/*.sql` que cree tabla + policy admin-only debe acompañarse (mismo commit o siguiente sprint documentado) con el componente/tab admin que la lee. Si el sprint aterriza infra pero pospone la UI, dejarlo **explícito en el commit** ("infra + policies aterrizados; UI de consumo pendiente sprint X") para no perder la deuda. Este patrón vale sumarlo a los corolarios P8 como 12ª instancia — no es exactamente P8 (output/efecto), es la variante "compromiso silente sin efecto". Pendiente decisión del PO de si vale la regla formal o solo memoria operativa.

### Sprint conviene · Bloque A — CERRADO 2026-09-12 (tag `conviene-prod-20260912`, PR #26 → merge `c888fb4`)

Sprint 11 items diagnosticados via Paso 0 spec obligatorio (regla PAN-1) contra preview de main → tabla estado-actual definitiva evitó codificar en penumbra. Ver [ACTA_CONVIENE.md] (pendiente creación como acta consolidada) o el detalle inline abajo.

**11/11 items cubiertos**:

| # | Item | Cierre | Fix |
|---|---|---|---|
| 1 | MAP-1 | CERRADO por grep local | Ya aterrizado en sprint z-index-maps 2026-09-04 (isolate + zIndex:0 en 3 componentes) |
| 2 | VOL-1 | CERRADO por test navegable | Referrer check ya presente en `pages/proveedor/[id].tsx:209+` |
| 3 | EXP-1 | CERRADO por grep local | Copy tuteo 'Tu sesión expiró' en 4 sitios (`SolicitarAgendamientoModal.tsx` L699/859/1150 + `ServiceFormModal.tsx:544`) |
| 4 | REDIRECT-403 | CERRADO por fix nuevo (commit 120248c) | `RoleGuard.tsx` redirect `/login?redirect=X` (loop-prone) → `/explorar` + toast 'No tienes acceso a esta sección' para user autenticado sin rol. Cerró caveat conocido L44-47 del sprint error-audit-2 |
| 5 | ORPH-EDIT | CERRADO por fix nuevo (commit d320ea3) | 4 saves en `pages/proveedor/index.tsx` (L829/990/1089/1167) con toast amigable + `Sentry.captureException` en vez de `error.message` crudo |
| 6 | TRIPLE-RECOV | CERRADO por test navegable | UserContext doble canal ya en anti-race, reload en /favoritos no expulsa |
| 7 | ADMIN-DUP | CERRADO por test navegable | `/admin?tab=proveedores` HTTP <500 (redirect gate normal) |
| 8 | UBI-1 | CERRADO por test navegable | Heading Ubicación visible en perfil público con lat/lng o centroide |
| 9 | RES-MASC | CERRADO por fix nuevo (commit d320ea3) | `SolicitarAgendamientoModal` recibe `aceptaPerros/Gatos/Otras`, filtra fetch de mascotas por especie |
| 10 | MAIL-MASC | CERRADO por fix nuevo (commit d320ea3) | `AgendamientoProveedorEmail` + `notify-proveedor` con bloque Mascota (ficha real → texto libre → null); panel proveedor ya renderea FichaMascota desde sprint fichas-de-mascotas |
| 11 | MIS-RESERVAS-TABS | CERRADO por grep local | `activeTab` + `border-b-2` presentes desde sprint PRODUCTO-2 PD2; refinamiento UX de peso visual sigue abierto en PEDIDOS DIRECTOS |

**Runs de CI** (todos merged verdes):
- Paso 0 v1 (11 tests iniciales): [run 34643649379](https://github.com/petmatecl/petmate-landing-mvp/actions/runs/34643649379) — 4 CERRADO / 3 VIVO / 4 INCONCLUSO.
- Paso 0 v2 (hardening scaffolding): [run 34696679542](https://github.com/petmatecl/petmate-landing-mvp/actions/runs/34696679542) — 4 VIVO confirmados / 3 INCONCLUSO STILL (test scaffolding limitations, no producto).
- Fix REDIRECT-403 + skips + def7: [run 34697574160](https://github.com/petmatecl/petmate-landing-mvp/actions/runs/34697574160) — REDIRECT-403 ✓ post-fix.
- Fix ORPH-EDIT + RES-MASC + MAIL-MASC: [run 34698549640](https://github.com/petmatecl/petmate-landing-mvp/actions/runs/34698549640) — 8 pass + 3 skip en conviene, 65 pass en suite entera.

**Deuda P11 pre-existente (fuera de alcance conviene, no bloqueó merge)**:
- `pan-1/def7-recordatorio-title.spec.ts:143` — schema drift del cron endpoint (`body.sent` ahora es `{tutor: N, proveedor: N}`; assertion posterior post-fix compat aún reventando). Fix trivial cuando se toque.
- `f2-3/s1-picker-render.spec.ts:51` — copy 'Estadía entre 2 y 14 noches' no visible (nuevo fail post-run 34697574160). Diagnostic ~10min separado.

**Lecciones del sprint** (candidatas a CLAUDE.md o corolarios P8):
- **Paso 0 diagnostic funcionó como esperado** — 7/11 items cerraron por grep + test navegable sin necesidad de codificar. Sin el Paso 0 habría codeado 11 items ciegos + duplicado 5 arreglos ya aterrizados.
- **Test scaffolding limitations son legítimas** — MAP-1/EXP-1/MIS-RESERVAS-TABS quedaron en `test.skip` con explicación detallada + puntero al grep local. Cerrar por grep con evidencia positiva es válido cuando el test navegable pide capabilities que la suite no tiene (service_role, decompresión Brotli desde `page.evaluate`, mount lazy de Leaflet condicional).
- **Fixture inline en spec vs helper reusable** — para sprints diagnostic one-off (Paso 0), fixtures inline en el describe son más honestas que crear helpers en `e2e/fixtures/` que solo un test usaría. Reduce ruido para futuros lectores del repo.

### Sprint chore-tipo-b-ssr-audit (abierto 2026-09-09) — política error-handling para callers server-side reclassificados de Tipo B

- **[abierto — chore-tipo-b-ssr-audit, prioridad BAJA — deuda post-launch] Política para 9 callers server-side reclassificados de Tipo B → Tipo C** — durante Fase 0 del sprint tipo-b (2026-09-09), se aplicó la stop condition del PO ("caller server-side o de cron es Tipo C/D, no lo toques") y se reclassificaron 9 líneas listadas originalmente como Tipo B en la auditoría error-audit:
  - `lib/apiAuth.ts:67` — helper `isAdmin()` con SERVICE_ROLE_KEY (fail-closed silente es intencional).
  - `pages/index.tsx:705, 760, 789, 802` — dentro de `getStaticProps` (home stats build-time).
  - `pages/proveedor/[id].tsx:816, 826, 836` — dentro de `getServerSideProps` (perfil público SSR).
  - `pages/servicio/[id].tsx:109` — dentro de `getServerSideProps`.
  - **Situación**: estos callers ignoran `.error` pero el fix Tipo B (banner + Reintentar client-side) no aplica — no hay vista client-side donde poner el retry. Requieren política diferente:
    - Log Sentry con context similar al Tipo B (subsystem/table/route/errorCode).
    - Decidir para SSR: (a) mostrar "última actualización HH:MM" cuando falla el SSR (fallback a último snapshot known-good), (b) log solo y aceptar la degradación silente (home muestra `0` counts en cifras cuando cuenta falla), o (c) reintentar N veces con backoff antes de degradar.
  - Sprint dedicado post-launch. Prioridad BAJA — el sprint principal error-audit (tag `error-audit-prod-20260908`) ya cubre los 5 Tipo A críticos + el hotfix admin-redirect. Los 9 SSR reclassificados están en la misma clase de riesgo que la deuda de home stats vieja (silent 0 en getStaticProps).
  - **Ver también**: `TIPO_B_INVENTARIO.md` §Reclassifications para el detalle completo.

### Sprint chore-lock-linux-regen (CERRADO 2026-09-17 sprint bloque-h H-1 — tag `chore-lock-prod-20260917`)

- **[CERRADO 2026-09-17 sprint bloque-h H-1 `d386fe0` — tag `chore-lock-prod-20260917`] Regenerar `package-lock.json` en Linux para restaurar `npm ci` estricto** — sprint aterrizado bajo estrategia (c) aceptar el bump con auditoría. Workflow one-shot `.github/workflows/lock-regen.yml` ejecutado (run `35222546481`), 14 majors auditados (todos transitives, cero en lista bloqueadora PO), lock aplicado, `npm ci` restaurado en `ci.yml` + `e2e-error-audit.yml` + `visual-update-snapshots.yml`, workflow one-shot borrado. Ver [ACTA_SPRINT_BLOQUE_H.md](ACTA_SPRINT_BLOQUE_H.md) sección 4 para detalle completo. **Nueva deuda menor detectada**: `@sentry/nextjs` v11 deprecation de `withSentryConfig` import path — fix trivial 1 línea cuando @sentry/nextjs v11 se instale. Descripción histórica del sprint preservada abajo para trazabilidad:

- **[HISTÓRICO — antes de la aceptación estrategia (c) del PO 2026-09-09] Regenerar `package-lock.json` en Linux para restaurar `npm ci` estricto** — descubierto durante PR #3 (e2e-error-audit → main, 2026-09-08, mergeado en `72e0a5c`). El lock actual, generado en Windows, no incluye las entradas `@rollup/rollup-linux-*` (~10 opcionales platform-specific). En Linux, `npm ci` exige esas entradas y falla con `Missing: @rollup/rollup-linux-x64-gnu from lock file`. CI en main rojo desde hace días por esto (invisible porque Vercel usa su propio installer).
  - **Workaround aplicado en PR #3** (`6c98d8e`): `npm ci` → `npm install --no-audit --no-fund` en `.github/workflows/ci.yml` y `.github/workflows/e2e-error-audit.yml`. Desbloquea CI a costa de reproducibility (versiones resueltas on-demand cada run, dentro de rangos semver del `package.json`).
  - **Fix real — sprint chico dedicado**, enfoque acordado con PO 2026-09-08:
    1. Workflow nuevo de un solo uso, gatillado con `workflow_dispatch`, ejecuta en `ubuntu-latest`:
       - `git checkout main`
       - `npm install --package-lock-only`
       - Verificación con `grep '"@rollup/rollup-linux-x64-gnu":' package-lock.json` (falla el step si no aparece)
       - Sube `package-lock.json` como artefacto de build O commitea a rama `chore/lock-regen`.
    2. PO baja el lock regenerado a local, revisa el diff.
    3. **Criterio de aceptación del diff**: cambios LIMITADOS a entries `@rollup/rollup-*` + metadatos de estructura del lock — cero bumps de versiones de paquetes no-rollup.
    4. Si el diff es limpio: commit del lock nuevo + revertir `npm install --no-audit --no-fund` a `npm ci` en los 2 workflows + borrar el workflow one-shot.
    5. **Criterio de aceptación final**: los 2 workflows (CI y e2e-error-audit) pasan verde con `npm ci` estricto.
  - **NO recomendable — verificado en PR #3**: regenerar el lock local en Windows con `npm install` completo trae bump masivo de ~50+ dependencias (diff de 4925 líneas, 1684 adds + 1895 removes, decenas de paquetes transitivos con versiones bumpeadas dentro de rangos semver). Requeriría auditoría de dependency changes que excede el alcance del sprint.
  - **INTENTO 1 (2026-09-08, run 34284251713) — DETENIDO por criterio de aceptación fallado**: workflow `.github/workflows/lock-regen.yml` ejecutado en `ubuntu-latest` via `workflow_dispatch`, generó `package-lock.json` regenerado (13431 líneas vs 13031 originales). Artefacto descargado ok. Assertion `grep '@rollup/rollup-linux-x64-gnu'` pasa (25 entries de plataforma rollup presentes, incluyendo la que fallaba en CI). **Pero el diff toca 275 paquetes NO-rollup**: `@babel/core`, `@opentelemetry/*`, `@playwright/test`, `@swc/core`, `ajv`, `bufferutil`, `cssnano`, `esbuild`, `eslint`, `lightningcss`, `semver`, decenas de `node_modules/@babel/*`, etc. Diff total: 26464 líneas, 10495 adds, 10175 removes. **`npm install --package-lock-only` no puede aislar solo las entradas rollup — resuelve TODA la árbol de deps a las versiones más recientes dentro de rangos semver del `package.json`**. Regla P8 acordada con PO ("cualquier bump no-rollup → DETENTE") aterrizada: lock descartado local, cero push a `chore/lock-regen`, cero PR #7. Workaround `npm install --no-audit --no-fund` sigue vigente.
  - **Estado post-INTENTO 1**:
    - Workflow `.github/workflows/lock-regen.yml` queda en `main` (registrado en `45f6c25`, requerido por GH Actions para poder gatillar). Inert (solo `workflow_dispatch`, cero triggers automáticos). Reutilizable si se retoma con estrategia distinta.
    - Branch `chore/lock-regen` en origin con `52adcb6` (workflow YAML solo — mismo contenido que ahora vive en main). Puede borrarse sin pérdida.
  - **Estrategia elegida por PO 2026-09-09 (post-INTENTO 1) — alternativa (c)**: regenerar en Linux + aceptar el bump masivo con auditoría de cambios en sprint dedicado post-lanzamiento. Justificación explícita del PO: la suite e2e (17 tests bajo `e2e/specs/error-audit/` + `e2e/specs/form-post/`) + `typecheck-and-build` en CI cubren regressions funcionales de bumps de versión — reducen el riesgo de un bump-audit accidental. Aceptable pagar la auditoría de deps una vez con red de tests debajo.
  - **Alternativas descartadas** (decisión PO 2026-09-09):
    - ~~(a) Editar el lock a mano insertando solo las ~10 entradas `@rollup/rollup-linux-*`~~ — frágil, difícil de mantener a través de bumps de rollup.
    - ~~(b) Agregar `optionalDependencies` explícitas en `package.json`~~ — invasivo al modelo de deps del proyecto.
    - ~~(d) Fijar versiones exactas de todas las deps en `package.json` (sacar los `^`)~~ — cambio grande, pierde flexibilidad de patch bumps.
    - ~~(e) Esperar a que npm resuelva el bug upstream~~ — timeline indefinido, [npm/cli#4828](https://github.com/npm/cli/issues/4828) tracks el issue pero sin ETA.
  - **Trigger de reapertura**: sprint dedicado post-lanzamiento con auditoría de dependency changes. Prioridad BAJA — el workaround `npm install --no-audit --no-fund` funciona, no bloquea nada, y la suite e2e cubre la mayoría de regressions que el bump masivo podría introducir.

### Sprint sentry-bot-noise (2026-09-08) — mini-fix cerrado

- **[cerrado 2026-09-08 `d36f1cf`] JAVASCRIPT-NEXTJS-3 (Error · Rejected, unhandled, `/explorar`)** — diagnosticado y fixeado como mini-sprint post-cierre error-audit.
  - **Diagnóstico** (PO 2026-09-08 leyendo JSON del evento `d836cddd` en Sentry):
    - `exception.value: "Rejected"`, `exception.mechanism: onunhandledrejection`.
    - Stack completo en `node_modules/workbox-window/build/workbox-window.prod.es5.mjs`; último frame in-app: `navigator.serviceWorker.register`.
    - User-Agent: `"Mozilla/5.0 (Linux; Android 10; K) ... Chrome/138.0.0.0 Mobile Safari/537.36 (compatible; Google-Read-Aloud; +https://support.google.com/webmasters/answer/1061943)"` — bot de Google.
    - `user.geo: US`, `culture.timezone: America/Los_Angeles`, `locale: en-US`.
    - 5 eventos en 2 semanas, 0 usuarios identificados, url reparte entre `/explorar` y `/proveedor`.
    - **Conclusión**: bot Google-Read-Aloud carga la página → workbox-window intenta registrar el SW → entorno del bot rechaza el registro → promesa queda sin catch. Cero impacto en usuarios reales — ruido que ensucia el dashboard y consume cuota.
  - **Fix (SHA `d36f1cf`)** — doble defensa:
    - `lib/sentryScrub.ts` (beforeSend): filtro por User-Agent con regex `bot|crawler|spider|Google-Read-Aloud|facebookexternalhit|LinkedInBot|Twitterbot` + filtro por stack (`isSwRegisterRejection` detecta `exception.value === 'Rejected'` + stack con `workbox-window` o `serviceWorker.register`). Dropea antes del ingest.
    - `instrumentation-client.ts`: listener global `unhandledrejection` registrado ANTES de `Sentry.init` → match por stack/message con workbox/SW register → `event.preventDefault()` + `console.warn('[sw-register] rejected (swallowed):', reason)`. "Nunca sea unhandled" incluso para navegadores reales sin soporte SW.
  - **Verificación**: preview no envía (gate a prod). Verificación real diferida a prod: la issue debe dejar de recibir eventos en 7 días. PO marca Resolved en Sentry post-deploy.
  - **Trigger de reapertura**: (a) eventos nuevos en la issue `JAVASCRIPT-NEXTJS-3` después del deploy, o (b) cualquier evento con el mismo stack (`workbox-window` / `serviceWorker.register`) desde un UA que NO sea bot — indicaría que el filtro por stack está fallando en algún navegador real con SW no soportado.
  - **Sin tag propio** — decisión PO 2026-09-08. Mini-fix aterrizado en main sobre `d36f1cf` sin ceremonia de tag.

### Hallazgos colaterales del sprint error-audit (2026-09-08)

Anotados durante la ejecución del sprint. No forman parte del alcance directo (auditoría de callers que ignoran `.error`) pero surgieron al leer código adjacente. Cada uno es candidato a sprint chico post-launch — cero bloqueante.

- **[abierto — hallazgo colateral error-audit] Archivos huérfanos en bucket `avatars`** — dos superficies confirmadas:
  - **[a1]** `components/Client/ClientLayout.tsx:handlePhotoUpload` — **CERRADO 2026-09-08 SHA `f40f499`** por reorden de operaciones (verificar rol antes del upload). Bug era 100% reproducible en cada intento de tutor de subir foto (no limitado a error path).
  - **[a2]** `pages/proveedor/index.tsx:778-809:uploadAvatar` — abierto. Mismo antipatrón "upload antes de UPDATE" pero mitigado por `{ upsert: true }` + path determinista `${user.id}/avatar.${fileExt}`. Impacto bajo: máximo ~5 huérfanos por proveedor (una por extensión que probó y luego cambió). Fix futuro con misma técnica del reorden.
  - **Pregunta que hay que responder cuando se abra el sprint de limpieza**: **¿cuántos archivos huérfanos hay hoy en el bucket `avatars` en producción?** Si el bug (a1) estuvo activo desde que existe la función y hay proveedores reales usando el sitio, puede haber acumulación no trivial. Cross-check propuesto: listado del bucket + `SELECT auth_user_id, foto_perfil FROM proveedores UNION SELECT auth_user_id, foto_perfil FROM usuarios_buscadores` (si esta última tuviera la columna a futuro) → todo archivo no referenciado = huérfano. Saber el número cambia si es limpieza de rutina o un problema mayor. La respuesta también informa la política operativa: ¿se borran o se dejan? ¿se borran solo los > N días sin referencia?

- **[abierto — hallazgo colateral error-audit] Bucket `avatars` — policy SELECT posiblemente demasiado amplia** — Supabase Studio advierte que la política SELECT actual permite a cualquier cliente listar todos los archivos del bucket. Riesgo: enumeration del bucket por terceros (nombres de archivo, patrones `${user.id}-*`). Revisar la policy y acotarla sin romper `getPublicUrl()` que necesita SELECT anónimo por convención pública del bucket. Fix probable: mantener SELECT anónimo solo sobre `object` (get file individual por ruta conocida) y bloquear LIST del bucket a rol `anon`. Requiere auditar el fix contra el flujo actual de renderizado (cada `<Image src={publicUrl}>` en el sitio es un GET del archivo por ruta, no un LIST — debería seguir funcionando).

- **[abierto — hallazgo colateral error-audit — decisión de producto pendiente] Avatar del tutor en `ClientLayout` es trigger que siempre falla** — el `<label htmlFor="avatar-upload" className="md:hidden ...">` en [components/Client/ClientLayout.tsx:158](components/Client/ClientLayout.tsx#L158) muestra un avatar clickeable **solo en mobile viewport**. En desktop no renderea. Al hacer click, el flow siempre termina en el modal "No disponible aún — La foto de perfil todavía no está habilitada para tutores." porque `usuarios_buscadores` no tiene columna `foto_perfil` (solo `proveedores` la tiene). **Decisión de producto pendiente**:
  - **Opción A** — habilitar foto de perfil para tutores: agregar columna `foto_perfil` a `usuarios_buscadores`, extender UX de subida al desktop también, feature paridad con proveedor.
  - **Opción B** — quitar el trigger: eliminar el `<label>` + `<input>` del `ClientLayout`, dejar solo el avatar de solo lectura (sin click). El feature no aporta valor si nunca funciona.
  - Sin resolver este ítem, cada tutor mobile que descubre el trigger toca "cambiar foto" y aterriza en un modal de "no disponible" — expectativa fallida sin próxima acción.

- **[abierto — hallazgo colateral error-audit] Código muerto por retiro de `/usuario` (commit `4d0f42d`, abril 2026)** — el redirect server-side `/usuario → /explorar` en [next.config.js:206-210](next.config.js#L206-L210) hace que `pages/usuario.tsx` sea **inalcanzable en producción vía la ruta declarada**. Cascada de código muerto:
  - **`pages/usuario.tsx`** — la ruta redirige antes de montar. El archivo solo se ejecuta si alguien remueve el redirect (regresión). Candidato a eliminación.
  - **`components/Client/DashboardContent.tsx`** — importado solo por `pages/usuario.tsx` (grep confirma cero otros callers). Si `pages/usuario.tsx` se elimina, este archivo queda huérfano — candidato a eliminación en la misma limpieza.
  - **`components/Auth/RoleSelectionInterceptor.tsx:29`** — comentarios stale: `"If we are here, we might be on / or /usuario (protected)"` + `"Login page redirects to /usuario or /sitter"`. El archivo asume una arquitectura donde `/usuario` seguía vivo. Actualizar los comentarios (no funcional, solo doc de código) o eliminarlos.
  - Sprint chico de limpieza post-launch. Cero urgencia — cero costo en runtime, solo peso de mantenimiento.

- **[abierto — hallazgo colateral error-audit — UX inconsistente entre 3 mecanismos] Triple UI de recuperación ante fallo de queries a perfil / roles** — conviven ahora 3 mecanismos independientes que reaccionan al mismo tipo de fallo (query a `proveedores` / `usuarios_buscadores` fallando por red/RLS) con estado desincronizado:
  - **Toast del header** (sprint role-degradation, `HydrationToast`): "No pudimos cargar todos tus datos" + botón Recargar. Se dispara desde `UserContext` cuando la hidratación falla sostenidamente.
  - **Estado del RoleGuard** (sprint error-audit Cases 2+1, SHA `3aeb627`): "No pudimos verificar tu acceso" + Reintentar. Se dispara cuando la query fallback de rol falla.
  - **Banner del ClientLayout** (sprint error-audit Case 5-perfil, SHA `da06fbc`): "No pudimos cargar tu perfil" + Reintentar. Se dispara cuando `fetchClientProfile` falla en el layout de `/usuario/mascotas`.
  - **Problemas observados** (acumulados 2026-09-08):
    - Retry del RoleGuard NO rehidrata el rol del `UserContext` — el header sigue mostrando "Usuario" hasta F5.
    - **Retry exitoso de RoleGuard o de ClientLayout NO cierra el toast del header** — el toast queda pegado hasta cierre manual del user, aunque el problema esté resuelto. Efecto: user ve "reintentar exitoso" en el gate/layout pero el header sigue afirmando "no pudimos cargar tus datos", contradicción visual.
  - **Opciones de fix**: (a) **unificar** — un solo mecanismo compartido (context) que otros componentes consulten; retry en cualquier punto rehidrata todos los estados y descarta el toast; (b) **coordinar visualmente** — cada mecanismo notifica a los otros de retry exitoso; toast del header escucha eventos "profile_hydration_succeeded" / "role_verify_succeeded" y se auto-descarta.
  - Sprint chico post-launch. Impacto: friccion UX, no funcionalidad — user recupera acceso con cualquier Reintentar; solo el header queda con mensaje stale hasta F5.

- **[abierto — hallazgo colateral error-audit — UX inconsistente en no-autorizado con sesión activa] Usuario logueado sin rol redirigido a `/login`** — RoleGuard cuando la verificación devuelve "sin rol" (`!data` o rol/estado que no cumple) hace `router.push('/login')`. Un usuario **logueado** sin el rol requerido ve la página de login con su nombre en el header — pantalla mensajera incoherente (¿por qué me pide login si estoy logueado?). Observado en Parte 3 del smoke de Cases 2+1 (control negativo intencional): Camila logueada + `/admin/servicios` → aterriza en `/login` mostrando su avatar y nombre en el header.
  - **Fixes propuestos**:
    - **Opción A** (mínima): redirect a `/explorar` (ruta pública neutra) en vez de `/login`, con toast de "No tienes permiso para esa página".
    - **Opción B** (dedicada): página nueva `/403` o similar, mensaje "No tienes permiso" + CTA "Ir al panel" (contextual según rol) o "Ir a inicio". Mismo patrón que otros sitios usan para no-autorizado con sesión activa.
  - **NO se cambió en el sprint error-audit** por decisión explícita: era el control negativo del smoke (verifica que el fix distingue error de red vs no-autorizado). Cambiar el destino de no-autorizado invalidaría el control negativo. Se anota acá para sprint futuro.

- **[abierto — hallazgo colateral error-audit — bug de layout mobile] `/explorar` mobile: botón "Mapa" tapado por selector "Mejor coincidencia" a anchos angostos** — observado por PO durante smoke error-audit 2026-09-08 a ancho 348 px. La barra de controles superior de `/explorar` en mobile tiene el toggle Lista/Mapa a la izquierda y el selector de ordenamiento "Mejor coincidencia" a la derecha; cuando el ancho de viewport baja de ~360 px, el selector se superpone visualmente sobre el botón "Mapa" y bloquea el click. Anchos a verificar sistemáticamente: 348, 360, 390 px (los dispositivos más comunes en el rango angosto — iPhone SE, iPhone 12/13 mini, Pixel 5). Fix probable: layout con `flex-wrap` explícito + gap adecuado, o mover el selector a un menú overflow ("⋮") cuando el ancho es < 400 px. Sprint chico UX post-launch. Cero urgencia hasta que aparezca un porcentaje relevante de tráfico mobile en esa banda de anchos (verificable via GA4 breakdown por viewport).

- **[abierto — hallazgo colateral error-audit — auditoría completa de destructurings ignorando `.error`] Lista línea a línea de los 62 callers Tipo B/C/D restantes** — el sprint error-audit cerró los 6 Tipo A + 5 tests excluidos. Resto (62 callers en ~28 archivos) queda documentado acá para que el próximo sprint arranque sin re-auditar. Clasificación provisional del auditor — el próximo sprint puede reclasificar en la apertura si algún caller tiene impacto distinto al que le atribuí.

  **Tipo B (~39 líneas, moderate — degradación user-facing de features)**:
  > **Estado sprint tipo-b — CERRADO 2026-09-09**: Fase 0 base compartida + inventario cerrados en PR #7. Lote 1 (dashboard proveedor) PR #8 SHA `ae3dbef`. Lote 2 (tutor panel — favoritos + hallazgo dashboard dead-code) PR #9 SHA `adece0b`. Lote 3 (fichas — PreguntasSection + ReviewList + ServiceDetailView 6 callers + fix guard mount de ReviewList) PR #10 SHA `5220cec`. Lote 4 (admin notificaciones — stats compacto + banner actividad) PR #11 SHA `0f2fcd7`. Lote 5 (helpers + context + badges — silent + log Sentry) PR #12 SHA `ebd16e4`. Tag prod: `tipo-b-prod-20260909`. Acta: [ACTA_SPRINT_TIPO_B.md](ACTA_SPRINT_TIPO_B.md). 29 callers Tipo B originales + 3 adyacentes detectados → 32 líneas tocadas total.
    - `lib/apiAuth.ts:67` — `isAdmin()` server-side, fail-closed silente (retorna false ante error). **[reclassificado Tipo C en Fase 0 tipo-b, sprint chore-tipo-b-ssr-audit]**
    - `lib/authService.ts:50, 72` — auth utilities. **[cerrado — Lote 5 SHA `ebd16e4`, silent + log Sentry (fetchProfile: fallback null por diseño, orphan guard toma acción)]**
    - `lib/profileUtils.ts:19, 28` — profile utilities compartidas. **[cerrado — Lote 5 SHA `ebd16e4`, silent + log Sentry (fallback textual "Proveedor"/"Usuario" ya presente en callers)]**
    - `lib/hooks/useFavoritos.ts:63` — hook de favoritos. **[cerrado — Lote 5 SHA `ebd16e4`, silent + log Sentry por decisión PO (corazón inline sin espacio para banner)]**
    - `lib/useProveedorStats.ts:47, 114` — stats de proveedor en dashboard. **[cerrado — Lote 1 SHA `ae3dbef`, 6 queries del hook cubiertas con banner + EstadoErrorCompacto]**
    - `contexts/UserContext.tsx:749` — query DB del context (no confundir con :739 que es `auth.getSession`). **[cerrado — Lote 5 SHA `ebd16e4`, silent + log Sentry (refreshProveedorRow preserva `proveedorRow` anterior ante fallo)]**
    - `pages/favoritos.tsx:57, 75, 102` — page de favoritos (silent empty state ante error). **[cerrado — Lote 2 SHA `adece0b`, banner "No pudimos cargar tus favoritos" + retry sobre grilla]**
    - `pages/index.tsx:705, 760, 789, 802` — home landing (silent empty state). **[reclassificado Tipo C en Fase 0 tipo-b — SSR getStaticProps]**
    - `pages/admin/notificaciones.tsx:41, 51` — listado admin de notifs. **[cerrado — Lote 4 SHA `0f2fcd7`, feed unificado con banner "No pudimos cargar la actividad reciente" + 2 counts adyacentes (:22, :29) también migrados con EstadoErrorCompacto]**
    - `pages/proveedor/[id].tsx:816, 826, 836` — perfil público (servicios, evaluaciones, certificaciones). **[reclassificado Tipo C en Fase 0 tipo-b — SSR getServerSideProps]**
    - `pages/proveedor/index.tsx:450, 457` — dashboard proveedor. **[cerrado — Lote 1 SHA `ae3dbef`, tabs servicios + evaluaciones con banner + retry]**
    - `pages/servicio/[id].tsx:109` — reviews globales del proveedor en ficha (128 es RPC — Tipo C). **[reclassificado Tipo C en Fase 0 tipo-b — SSR]**
    - `components/Client/DashboardContent.tsx:87, 181, 191, 203` — dashboard content (partners, evals, clicks, extras). **[cerrado — Lote 2 SHA `adece0b` COMO DEAD CODE: importer único (`pages/usuario.tsx`) tiene redirect 307 en `next.config.js:207-210` `/usuario → /explorar`. Los cambios a runReadQuery + EstadoError aterrizaron igual como diseño futuro correcto. Hallazgo trackeado abajo en ítem "cleanup pages/usuario.tsx + DashboardContent.tsx".]**
    - `components/Shared/UnreadBadge.tsx:16` — badge (silent 0 count ante error). **[cerrado — Lote 5 SHA `ebd16e4`, silent + log Sentry para `conversations` (:16) + `messages` count adyacente (:29); preserva count previo ante fallo]**
    - `components/Service/PreguntasSection.tsx:36` — preguntas del servicio. **[cerrado — Lote 3 SHA `5220cec`, banner "No pudimos cargar las preguntas" reemplaza lista Q&A]**
    - `components/Service/ReviewList.tsx:64` — lista de reviews (join proveedores). **[cerrado — Lote 3 SHA `5220cec`: fotos hydration silent + log Sentry (avatar-inicial fallback); query principal evaluaciones (:46) también migrada a runReadQuery + banner "No pudimos cargar las evaluaciones", además guard mount `totalReviews > 0` removido en `ServiceDetailView:1435` para exponer error path]**
    - `components/Proveedor/CertificacionesSection.tsx:25` — certificaciones. **[cerrado — Lote 1 SHA `ae3dbef`, banner + retry sobre lista de certificaciones]**
    - `components/Servicio/ServiceDetailView.tsx:186, 292, 330, 340, 421, 432` — ficha de servicio (varios paths de contacto, favoritos, evaluaciones, chat). **[cerrado — Lote 3 SHA `5220cec`: deep-link scroll (:186) + vinculo buscador/agendamiento (:330, :340) silent + log Sentry; chat lookup (:292) + count rate limit (:307, detectado durante review) + review gate (:421, :432) toast fail-close con copy "No pudimos abrir tu chat / verificar tu contacto" — antes fallo silente creaba conv duplicadas o mensajero engañoso "solo puedes evaluar a proveedores contactados"]**

- **[abierto — hallazgo colateral tipo-b lote 2 (2026-09-09)] Cleanup `pages/usuario.tsx` + `components/Client/DashboardContent.tsx` (dead code por redirect)** — el par de archivos está inalcanzable en runtime: `next.config.js:207-210` tiene un redirect `{ source: '/usuario', destination: '/explorar', permanent: false }` que fuerza 307 antes de que `pages/usuario.tsx` renderice. Verificado por `curl -I /usuario` en el preview (respuesta HTTP 307 + Location: /explorar). Los cambios de código a `runReadQuery` + `<EstadoError>` en `DashboardContent.tsx` aterrizaron con el Lote 2 igual, con el fin de dejar el diseño correcto documentado si el redirect se levanta.
  - **Decisión pendiente al PO**: (i) housekeeping — borrar los 2 archivos + el redirect en `next.config.js`, o (ii) levantar el redirect y ejercer la superficie tutor (implica retomar el spec dashboard tutor droppeado en Lote 2). Sin acción no hay riesgo — code correcto, surface muerta.
  - **Contexto histórico útil**: el redirect es `permanent: false` (307 temporary). Fecha de introducción y motivación no documentadas en git blame legible al auditor; el PO tendrá el contexto vivo.

  **Tipo C (~5 líneas, low — SEO/landing/metrics con impacto bajo)** — **CERRADO 2026-09-15 sprint tipo-cd** (`<SHA-tipo-cd>`, tag `tipo-cd-prod-20260915`). Los 7 sitios (5 originales + `servicio/[id]:109` + hallazgos adyacentes) ahora destructuran `.error` + `logSupabaseError('ssr:<superficie>:<accion>', err, extra)`. Cero cambio funcional del render — el fallback empty state / propagación catch sigue igual, solo agrega telemetría a Sentry con tag `subsystem=ssr`. Comportamiento gate por `VERCEL_ENV===production` intacto. Historia original preservada:
    - `pages/explorar.tsx:410` — RPC `buscar_servicios` fallback (path secundario, principal ya maneja error).
    - `pages/[categoria]/[comuna].tsx:226, 237` — SEO landing por categoría+comuna (server-side SSR).
    - `pages/servicio/[id].tsx:109, 128` — reviews globales + RPC "servicios similares" (silent empty section).
    - `components/Admin/ConversionMetrics.tsx:86, 96` — métricas admin (silent 0 count).

  **Tipo D (~16 líneas, nil — server crons + auth session + notify server-to-server)** — **CERRADO 2026-09-15 sprint tipo-cd** (`<SHA-tipo-cd>`, tag `tipo-cd-prod-20260915`). Los 16 sitios ahora destructuran `.error` + `logSupabaseError('<familia>:<superficie>:<accion>', err, extra)` con familias `api-cron:` / `api-notify:` / `api-admin:` / `api-eval:` / `api-refer:` / `auth-session:`. Cero cambio funcional del flow — cada cron/endpoint sigue el mismo path de éxito y sigue tolerando `data=null` como hoy, solo agrega telemetría a Sentry con tag `subsystem` de la familia. `contexts/UserContext.tsx:846` (renumerado post-CUE-1 watchdog) usa `Sentry.captureMessage` inline consistente con RoleGuard-style. Historia original preservada:
    - `pages/api/evaluaciones/auto-moderar.ts:83, 144, 155` — server moderation.
    - `pages/api/notifications/new-message.ts:74` — `auth.admin.getUserById` (server-side).
    - `pages/api/referidos/generar-codigo.ts:28` — server.
    - `pages/api/cron/recordatorio-onboarding.ts:42, 60, 91, 102` — server cron (mail).
    - `pages/api/cron/recordatorio-mensajes.ts:71, 74` — server cron (mail).
    - `pages/api/cron/invitacion-resenas.ts:131, 180` — server cron (mail).
    - `pages/api/admin/proveedores-pendientes.ts:58` — server admin endpoint.
    - `pages/email-confirmado.tsx:143` — `auth.getSession` (auth API, distinto de `.from()`).
    - `contexts/UserContext.tsx:739` — `auth.getSession` (auth API, distinto de :749).

  **Tests excluidos (5 líneas, fuera del sprint por convención — tests son código de assertion)**:
    - `e2e/specs/f2-recordatorios-cron/all.spec.ts:418`
    - `e2e/specs/f2-3/s7-cancelacion-fuera-ventana.spec.ts:130`
    - `e2e/specs/f2-3/s8-bypass-rls-cerrado.spec.ts:96`
    - `e2e/specs/f2-3/s9-regresion-F1.spec.ts:130`

  **Metodología de verificación** para el próximo sprint: correr el mismo grep con el que se generó esta lista (`const\s*\{\s*data(\s*:\s*\w+)?\s*\}\s*=\s*await\s+supabase` sobre `**/*.{ts,tsx}`) y cruzar contra los archivos+líneas de arriba. Divergencias = callers nuevos introducidos entre este sprint y el siguiente (nuevos a auditar) o callers ya cerrados (chequear en git blame quién los cerró).

- **[CERRADO — sprint L1-2 CASE-6, 2026-09-09 SHA `<tbd>`] Caso 6 — `pages/api/auth/signup.ts:220`** — cerrado con: (a) destructurado `.error` del lookup + Sentry `captureMessage('signup_provider_lookup_failed')` con tags subsystem/table/route/errorCode; (b) nuevo tag distinto `signup_provider_row_missing` para el edge case `{data:null, error:null}`; (c) endpoint `notify-nueva-solicitud` extendido con modo DEGRADADO — acepta `{ fallback: { email, nombre, apellido_p, rut?, comuna? } }` sin providerId, emite subject `"[DEGRADADO] Nueva solicitud..."` + Sentry `admin_notify_degraded`. Con esto, aunque el lookup falle, el admin recibe la notificación con los datos del propio signup (email + nombre), marcada como parcial. Contract spec `e2e/specs/launch-l1/case6-notify-degraded.spec.ts` verifica los 3 modos (normal, degradado, body inválido) + auth. Impacto: cero solicitudes silenciosas al admin aunque falle la query del providerId. **Historia original preservada** para trazabilidad:
  - **No se arregla en el sprint error-audit** por criterio de PO: "no reproducible con el smoke estándar (DevTools blocking client-side) → no lo tocamos a ciegas".
  - **Fix propuesto para cuando se aborde**: `Sentry.captureMessage('signup_notification_query_failed', { tags: { providerId: userId }, extra: {...} })` en el path de fallo. Verificación end-to-end via dashboard Sentry en producción con evento real (no smoke sintético).
  - **Trigger de reapertura**: si aparece patrón de solicitudes de proveedores sin email al admin → priorizar el Sentry breadcrumb como diagnóstico. Trigger observable, no calendario.

- **[CERRADO — sprint f2-ci-fix 2026-09-09, señal visible aplicada]** **Servicios existentes con `descripcion` < 100 caracteres — guard con señal visible siempre** — política PO 2026-09-09: se mantiene el mínimo de 100 chars (no se permite guardar otros campos sin extenderla), pero el guard debe dar señal visible en TODO caso, no solo toast (que dura ~4s y se pierde si el proveedor no mira arriba). Contexto: FIX 3 de panel-prov-fixes (`ab82c86`, 2026-08-27) agregó el guard `if (descripcion.trim().length < 100) return toast.error(...)` en `handleSubmit` de `ServiceFormModal.tsx:625` — solo toast. Durante el diagnóstico del sprint f2-ci-fix, la sesión MCP tras Guardar con desc 55 chars + wait 18s no mostró señal alguna: toast expirado, ni inline error, ni focus, ni scroll. Un proveedor que toca Guardar sin recibir señal es una pantalla muda. **Fix aplicado en `ServiceFormModal.tsx`**: extender el guard al patrón F2-2B-B ya probado — nuevo state `descripcionError` + inline error persistente bajo el textarea (border danger + aria-invalid + role=alert) + scrollIntoView + focus del textarea + toast (los 4 canales). Limpieza del error inline al primer typeo. Cerrado por `<SHA-lote-5-tipo-b-tbd>` (ver commit `fix(editor)` del PR ci-f2-specs). Test de regresión: `e2e/specs/f2-2b/s7-guard-descripcion-corta.spec.ts` (2 tests: guard cierra fail-close con inline+focus+cero-PATCH; typeo limpia inline). Impacto en prod: cero regresión — el único caso conocido (servicio "Cuidado tu mascota" del propio Aldo, inactivo) sigue funcionando igual, pero ahora ve el error inline si intenta editar sin extender descripción.

## Herramientas admin — pre-campañas y post-campañas

Mejoras operacionales al panel `/admin/*`. No cambian experiencia del usuario final — habilitan al PO para operar la plataforma con más visibilidad y acción manual durante la ventana pre-campañas (mientras se avanza hacia meta 100 proveedores) + post-activación de campañas.

### PO-DASHBOARD-INTERNO — abierto · prioridad media · sin fecha (revisable con primera semana de campañas activas)

Cross-reference: aceptado 2026-11-22 como ítem de [`## Sprints Pre-Campañas`](#sprints-pre-campañas) al tope.

Dashboard interno que consolide métricas clave del funnel en tiempo real (visitas día, registros tutor/proveedor, contactos iniciados, reservas creadas, CPA agregado si GA4 está instrumentado) en una sola pantalla `/admin/metricas`, para evitar que el PO revise 4 herramientas distintas en paralelo (GA4 + /admin + Vercel + Sentry).

**Motivación**: `docs/sprints/primera-semana-campanas-rutina-po.md` detalla la rutina primer semana con 7 dashboards abiertos simultáneos. Sostenibilidad del PO durante primera semana en riesgo — consultar 4 herramientas en paralelo a las 09:00, 13:00, 19:00 todos los días durante 7 días es 1-2h diarias de fricción solo en navegación entre herramientas.

**Entregable**: página `/admin/metricas` con 6-8 cards (una por métrica) + refresh manual + opcional auto-refresh cada 60s. Consume RPC dedicado que agrega las queries en una sola llamada (patrón similar a `/admin/metricas-proveedores` existente).

**Métricas candidatas**: visitas 24h, registros tutor 24h, registros proveedor 24h, contactos iniciados 24h, reservas creadas 24h, Sentry issues nuevos 24h, bounces email 24h, errores 5xx últimas 24h.

**Prerrequisito**: ANALYTICS-FUNNEL-TUTOR (sprint 2 de la cola pre-campañas) debe estar aterrizado — sin tracking GA4 el dashboard tiene huecos.

**Decisión de activación**: revisable cuando arranquen campañas y el PO vea en la práctica cuánta fricción le genera consultar 4 herramientas distintas. Si la fricción es tolerable, el ítem queda indefinido. Si bloquea operación → arrancar sprint ~1-2 días.

### ~~ADMIN-PROVEEDORES-FECHA-REGISTRO~~ — **CERRADO 2026-11-20 (aterrizado antes de que el ítem se pidiera formalmente)**

**Estado**: implementado en commit [`aad2a78`](../../commit/aad2a78) "admin · columna Registrado en /admin/proveedores con sort toggle".
**Verificación simétrica P8 11ª (2026-11-23)**: grep sobre `components/Admin/ProveedorManagementList.tsx` → columna "Registrado" presente (líneas 222-233), sort toggle implementado (líneas 160-169 + 367-369), formato `dd-MM-yyyy` activo. Zero reimplementación necesaria.

Scope original del ítem (archivado para trazabilidad):

- Columna "Registrado" al listado del panel `/admin/proveedores` con fecha formato DD-MM-YYYY, ordenable.
- Dato fuente: `public.proveedores.created_at`. Sin migración, sin backfill.
- Trabajo: editar `components/Admin/ProveedorManagementList.tsx`.
- Estimación original: 15-30 min.
- Impacto: herramienta operacional del PO para monitorear meta de 100 proveedores + antigüedad + patrones + outreach prioritario.

---

### ADMIN-PROVEEDORES-RECORDATORIO-MANUAL — post-primeras-campañas · prioridad media

**Qué**: por cada fila del panel `/admin/proveedores`, botón que dispara un correo recordatorio al proveedor con contenido según su estado actual. 4 estados a cubrir:

1. **Registrado sin servicio publicado** → recordatorio para terminar registro y publicar primer servicio.
2. **Con servicio publicado pero sin foto de perfil o bio** → recordatorio para completar el perfil.
3. **Con todo completo pero sin agenda activa (F1/F2)** → recordatorio para activar reserva en línea.
4. **Con agenda activa pero sin reservas recibidas en X días** → recordatorio "seguimos aquí, actualiza tus zonas de cobertura".

El estado se detecta automáticamente al apretar el botón; el PO no elige qué correo mandar. Si no cumple ningún estado (proveedor completo + activo + con reservas recientes), botón deshabilitado con tooltip "Sin recordatorio pendiente".

**Trabajo técnico**:
- Endpoint `POST /api/admin/proveedores/[id]/recordar` que:
  - Verifica autorización admin (`is_admin()`).
  - Clasifica el estado del proveedor según las 4 reglas.
  - Envía correo via Resend con el template correspondiente.
  - Loguea en `auditoria_admin` con timestamp + `estado_disparador` + `admin_id`.
- 4 templates React Email nuevos (`components/Emails/RecordatorioManualX.tsx` donde X = sin-servicio / sin-perfil / sin-agenda / sin-reservas).
- UI del botón en la fila `ProveedorManagementList.tsx` con loading state + toast de confirmación.
- Rate limit: máximo 1 recordatorio del mismo tipo por proveedor cada 7 días. Query sobre `auditoria_admin` antes de enviar. Si dentro de ventana, mensaje "último recordatorio enviado hace X días, próximo disponible en Y días".

**Decisión pendiente del PO**: cuerpo de cada uno de los 4 correos. El auditor arma drafts al momento de implementar (no ahora).

**Relación con otros ítems**:
- **Complementa** la Task 13 (journey activación proveedor) entregada 2026-11-19 en `docs/planes/journey-activacion-proveedor.md` — ese doc cubre recordatorios AUTOMÁTICOS (crons). Este ítem agrega MANUALES disparados por el PO desde admin.

**Dependencia**: la tabla `auditoria_admin` debe existir. Si no existe, +30 min (migration + columnas mínimas: `id`, `admin_id`, `accion`, `target_type`, `target_id`, `metadata jsonb`, `created_at`).

**Estimación**: 3-5h (endpoint + UI del botón + 4 templates + logging + rate limit + spec e2e). Con migración si aplica: +30 min.

**Prioridad**: media. Cabe post-primeras-campañas como complemento del journey automático. No es bloqueante de activar campañas — las campañas pueden salir sin este canal manual, pero este canal acelera recuperación de proveedores que se quedan en un estado y no avanzan.

---

### ~~TRACKING-META-100-PROVEEDORES — pre-campañas · prioridad alta~~ — **CERRADO 2026-11-23 Opción A** (`docs/ops/query-tracking-100.sql`)

**Qué**: dashboard o query recurrente que el PO revisa 1 vez por semana con el estado de la meta de 100 proveedores activos (criterio para activar campañas pagadas).

**Métricas incluidas**:

- Total proveedores activos = `estado='aprobado' AND al menos 1 servicio_publicado activo`.
- Distribución por categoría (paseos, cuidado, veterinario, peluquería, etc.) — detectar saturación o desbalance.
- Distribución por comuna — detectar cobertura geográfica.
- Última fecha de registro (timestamp del más reciente).
- Tendencia semanal (nuevos proveedores últimos 7 días vs 7 anteriores).

**Opción A (simple)**: SQL guardada en `docs/ops/query-tracking-100.sql` + el PO la ejecuta manual en Supabase Studio semanalmente. Toma 30 segundos.

**Opción B (dashboard)**: página `/admin/metricas-proveedores` en el panel admin que renderice los números en tiempo real. Agrega UI + componente.

**Recomendación del auditor**: arrancar con Opción A (30 min redactar + revisar query + guardarla) + migrar a Opción B si el PO siente fricción de ir a Studio cada semana.

**Trabajo técnico Opción A**:
- Query SQL con 5 CTEs (una por métrica).
- Archivo `docs/ops/query-tracking-100.sql` con la query comentada.
- Nota en `docs/sprints/pre-campanas.md` que apunta a la query + ritmo semanal.

**Trabajo técnico Opción B**:
- Página nueva `pages/admin/metricas-proveedores.tsx` con 5 componentes de métrica (card + gráfico simple).
- Endpoint `GET /api/admin/metricas-proveedores` que ejecuta la query SQL (service role) y retorna JSON.
- `is_admin()` gate en el endpoint.

**Estimación**: Opción A: 30 min. Opción B: 2-3h.

**Prioridad**: alta pre-campañas. Define el criterio empírico del PO para "cuándo activar campañas".

---

### OBSERVABILIDAD-ALERTAS — post-campañas · prioridad baja

**Qué**: sistema de alertas reales para el PO con monitoreo activo cuando las campañas pagadas estén activas y el tráfico justifique el esfuerzo.

**Componentes**:

- **(a) Sentry alertas por email o WhatsApp**: reglas tipo `is:new AND user.count > 2` → notifica al PO con cooldown 30 min. Twilio integración opcional para WhatsApp.
- **(b) Uptime check externo**: Uptime Robot (plan free 50 monitors) o equivalente → alerta inmediata al PO si `www.pawnecta.com` responde >5xx o timeout por >2 min.
- **(c) Monitor volumen de errores de Supabase**: query programada contra `logs` o `pg_stat_statements` con umbral → notifica si errores por hora pasan N (umbral a definir con data real).
- **(d) Alerta Resend bounces > X por día**: cron diario que hit Resend API + alerta si bounce rate >5%.
- **(e) Notificaciones diarias con resumen de métricas**: digest al PO cada mañana con: usuarios nuevos 24h, reservas nuevas, incidentes Sentry, errores server, bounces.

**Postergado explícitamente**: hasta que campañas pagadas estén activas y el tráfico justifique inversión de tiempo. En operación orgánica actual, volumen bajo + el PO monitorea manual + los incidentes se escalan caso por caso (ver A3 de `docs/planes/decisiones-po-pendientes-20261120.md` — "auditor queries playbook durante incidentes: NO autorizado permanente, case-by-case").

**Estimación**: 4-6h (Sentry alert rules + Uptime Robot setup + cron bounce check + script daily digest + templates WhatsApp si Twilio).

**Prioridad**: baja. Entra cuando volumen de campañas lo justifique.

---

### FORM-SERVICIO-SIDEBAR-NAV — pre-campañas · prioridad ALTA

**Contexto**: el PO reporta que el formulario actual de crear/editar servicio ([components/Proveedor/ServiceFormModal.tsx](../../components/Proveedor/ServiceFormModal.tsx), 2876 líneas) se percibe plano, desordenado y extenso. Hoy es scroll largo sin jerarquía visual entre módulos. Rediseño de navegación, no cambio cosmético.

**Objetivo**: rediseñar la navegación del formulario con una barra lateral persistente (sidebar stepper).

**Contenido del sidebar** (10 módulos según `docs/auditorias/formulario-servicio-20261119.md`):

1. Información básica
2. Precio
3. Disponibilidad / Agenda (F1/F2)
4. Mascotas aceptadas
5. Comunas
6. Fotos
7. Inclusiones
8. Modalidad
9. Políticas (cancelación, pagos)
10. Campos dinámicos por categoría

**Indicadores visuales por módulo**:
- **Vacío**: dot gris (ningún campo obligatorio tocado).
- **En progreso**: círculo con puntos (algunos campos tocados, falta obligatorios).
- **Completo**: check verde (obligatorios OK).
- **Con error**: triángulo rojo (validación fallida).

**Comportamiento**:
- Click en módulo → smooth scroll a la sección (con scroll-margin para no quedar bajo header).
- Módulo activo: resaltado con color accent.
- Barra de progreso general arriba del sidebar (ej. "Perfil 60% completo").
- Mobile (< 768px): sidebar colapsa a barra superior horizontal o dropdown con mismo indicador de estado.

**Diseño inicial**:
- Sidebar fijo izquierda, ancho 240-280px.
- Cada ítem: nombre módulo + ícono de estado.

**Trabajo técnico** (6-10h):
- Componente `FormSidebarNav` nuevo y reutilizable.
- Refactor `ServiceFormModal.tsx` para exponer el estado de cada módulo.
- Lógica de validación por sección (reutilizar las validaciones del submit, solo exponiéndolas por módulo).
- Scroll-margin + anchors por sección.
- Responsive dropdown colapsable < 768px.
- Spec e2e: click en módulo navega, check se marca al completar, error aparece al validar.

**Decisiones pendientes del PO al momento de implementar**:
- ¿Validación "completo" solo al onBlur o al abandonar la sección?
- Si el proveedor edita servicio existente, ¿los módulos ya completos salen con check desde el inicio o requieren revisión?
- ¿La barra de progreso general suma solo módulos obligatorios o todos?

**Dependencia**:
- Técnica: ninguna.
- Operativa: **no tocar mientras CHAT-LAZY-CREATE y PII-VIEW-TIGHT estén en vuelo** (evitar conflictos en PRs grandes paralelos).

**Momento sugerido**: después de PII-VIEW-TIGHT (sábado 21-11) + WWW-CANONICAL (domingo 22-11). Ideal lunes 24-11 o martes 25-11.

**Impacto esperado**: +15-25% proveedores que publican su primer servicio (jerarquía visual reduce ansiedad de "formulario infinito"). Complementa hallazgo H1 de `docs/auditorias/funnel-registro-proveedor-20261120.md`.

---

### BADGE-INSIGNIA-COPY — pre-campañas · prioridad media · capturado retroactivamente 2026-11-20

**Observación PO 2026-11-17** (durante smoke pre-launch): el modal de verificación dice "Verifica tu identidad y gana el **badge**" + promete que los verificados "aparecen destacados en las búsquedas".

**Trabajo**:
1. **Rename "badge" → "insignia"** en todo el copy visible del modal de verificación (anglicismo innecesario; "insignia" es nativo español).
2. **Verificar empíricamente** si los verificados aparecen destacados en `/explorar` (no solo en el carrusel del home). Hoy el `buscar_servicios` RPC retorna `proveedor_verificado` boolean pero no se sabe si afecta el orden del listado.
3. **Si NO se priorizan en `/explorar`**: ajustar texto del modal a algo preciso ("tus clientes ven una insignia de verificación en tu ficha" sin prometer ranking).

**Archivos involucrados**: `components/Proveedor/VerificationGateModal.tsx` + posibles otros copy locations (grep "badge" + "aparecen destacados").

**Estimación**: 30 min (grep + rename + verificación empírica + decisión copy final si aplica).

**Capturado retroactivamente 2026-11-20 desde chat PO** — aterrizado en BACKLOG post lectura retroactiva de menciones no formalizadas.

---

### BADGE-NUEVO-PAWNECTA — pre-campañas · prioridad media · capturado retroactivamente 2026-11-20

**Pedido PO 2026-11-19** (durante planificación sprint reseñas verificadas): agregar badge "Nuevo en Pawnecta" a perfiles de proveedor que aún no tienen reseñas. Mejora UX de tutores que llegan a fichas sin reviews + reduce ansiedad del proveedor nuevo sin reviews que teme comparación.

**Trabajo técnico**:
- Lógica en `ServiceCard.tsx` + `ServiceDetailView.tsx` + `pages/proveedor/[id].tsx`: si proveedor tiene 0 reseñas aprobadas, mostrar badge "Nuevo en Pawnecta" (en vez del score que hoy aparece vacío o como "0 reseñas").
- Estética: badge similar a "Identidad verificada" pero con color distinto (azul info o accent suave, no verde emerald que ya usa verificado).
- Texto hover/tooltip: "Este proveedor es nuevo en Pawnecta — su reputación se construye con tu reseña".

**Estimación**: 1-2h. **Cabe** en ventana calma del fin de semana.

**Relación**: complementa el sprint `reseñas-verificadas-postlaunch` (semana 26-30 nov). Este badge es independiente — funciona sin importar el sistema de verificación de reseñas; mejora el edge case "0 reseñas".

**Capturado retroactivamente 2026-11-20 desde chat PO** — mencionado el 2026-11-19 como "mañana viernes AM: badge 'Nuevo en Pawnecta' para perfiles sin reseñas (1-2h, cabe post-#120)" pero no se formalizó como ítem BACKLOG hasta esta pasada.

---

## Producto (features nuevas)

### Retratos de Mascotas — CERRADA EN PROD
- Categoría "Retratos de Mascotas" (slug `retratos`, ícono Lucide `Palette`) publicada en prod.
- Entrada en `lib/camposPorCategoria.ts` con campos de encargo (tecnica, plazo_entrega, formatos, desde_foto, modalidad_entrega, portfolio_url, inclusiones artísticas). CHECK constraint de `unidad_precio` ampliado con `'por obra'`. Demo servicio colgado del proveedor Patricia.
- Consumo actualizado: SearchBar, SidebarFiltros (icono), register wizard, [categoria] getStaticPaths (SEO `/retratos`).

### Fichas de mascotas del tutor — IMPLEMENTADA (parcial)
- El tutor crea perfiles de sus mascotas (nombre, especie, raza, edad, tamaño, condiciones) y los adjunta a solicitudes de servicio.
- Objetivo: apropiación (engagement del tutor) + comunicación (el proveedor tiene contexto sin preguntar).
- ✅ **Hecho**:
  - Selector opcional de mascota en `SolicitarAgendamientoModal` (Forma B: asocia `mascota_id` real, fallback a texto libre cuando el tutor no tiene ficha o eligió "Otra").
  - Persistencia del `mascota_id` en `agendamientos` (migration `20260707_agendamientos_mascota.sql` — agrega `mascota_id` FK a `mascotas` + `tipo_mascota_texto` fallback, ambos NULLABLE).
  - Ficha completa visible al proveedor en su panel de solicitudes (`/proveedor` tab Solicitudes), con join a `mascotas` (nombre, tipo, raza, sexo, edad calculada, foto, condiciones médicas, trato especial).
  - Cero regresión en solicitudes sin ficha (retrocompat total: si `mascota_id` y `tipo_mascota_texto` son null, la tarjeta no se renderiza).
  - **CRUD de mascotas en panel tutor — CERRADO** (verificado 2026-08-18): `pages/usuario/mascotas/index.tsx` implementa list + create + edit + delete + upload foto (`foto_mascota` en formulario líneas 550, 566, 675). El estado previo "hoy es placeholder que va a 404" era obsoleto.
- ⏳ **Pendiente**:
  - Referencia compacta de la mascota en el chat — **bloqueada**: las conversaciones no se vinculan a agendamientos, así que no se puede inferir con certeza cuál mascota corresponde a un hilo (ver proyecto "Vincular conversaciones a agendamientos" abajo).
  - Decisión pendiente: ficha obligatoria u opcional al solicitar servicio (hoy es opcional).
  - **Procesamiento de imagen al subir foto de mascota**:
    - (a) **Cropper interactivo** estilo LinkedIn / Instagram al subir foto principal (y opcionalmente cada foto de galería). `react-easy-crop` o similar — el usuario ajusta el encuadre al marco (aspect fijo `4/5`) antes de que la imagen llegue al bucket. Hoy el crop lo hace CSS con `object-cover object-center` — funciona para most cases pero si el sujeto no está centrado en la foto original queda mal encuadrado.
    - (b) **Compresión client-side pre-upload**: hoy las fotos suben sin compresión hasta el cap de 5 MB. Resize a ~1600px lado mayor + calidad JPEG ~80% via canvas API antes de llamar a `subirFotoAStorage` reduce transferencia + storage sin pérdida visible. Bibliotecas candidatas: `browser-image-compression` (~14 kB) o inline con `<canvas>`.
    - Ambos aplican a foto principal y galería de mascotas. Extender también al patrón vivo de upload de fotos de proveedores (`avatars` y `servicios-fotos`) es el mismo esfuerzo — si se hace, ideal extraerlo a un helper compartido.

### Categoría: Etología
- Etólogo / especialista en conducta animal, distinta de adiestramiento.
- Mismo camino de categoría nueva (`camposPorCategoria.ts` + tabla + ícono + demo).
- Decisión pendiente: cómo diferenciarla de adiestramiento.

### Catálogo de categorías futuras (roadmap producto)
Orden por prioridad estimada; cada una entra por el mismo camino (`camposPorCategoria.ts` + INSERT en `categorias_servicio` + ícono + demo + opcionalmente flag de modalidad).
1. **Asesoría veterinaria online** — PRIORITARIA. Consulta remota por video/chat, sin desplazamiento. Habilitada por el proyecto "categorías por modalidad" (remota pura).
2. **Nutrición animal** — planes alimenticios personalizados. Puede ser presencial o remota (mixta).
3. **Fisioterapia veterinaria** — rehabilitación motora, generalmente presencial.
4. **Hotel felino** — hospedaje especializado en gatos, presencial (recinto).
5. **Visitas de medicación** — administración de tratamientos a domicilio, presencial.
6. **Entrenamiento deportivo** — agility, canicross, deportes caninos, presencial.
7. **Servicios funerarios** — cremación, entierro, memoriales para mascotas. Presencial o mixto según proveedor. Expandido como ítem propio: ver `CATEGORIA-SERVICIOS-DESPEDIDA-Y-DUELO` abajo.

### CATEGORIA-SERVICIOS-DESPEDIDA-Y-DUELO — abierto · prioridad MEDIA · sin fecha (pedido PO 2026-11-24)

Expandir el catálogo con una categoría dedicada a servicios fúnebres de mascotas: **cremación, velorio, entierro, eutanasia a domicilio, asesoría emocional, transporte, urnas conmemorativas**. Gap identificado del catálogo actual — no gating de los primeros 100 proveedores pero hueco real del mercado chileno que Pawnecta puede cubrir con una vertical de alta sensibilidad.

**Prioridad**: MEDIA. NO bloquea el objetivo "100 proveedores" ni ninguna campaña activa, pero es una necesidad real de tutores que hoy no tienen dónde buscar estos servicios de forma consolidada y verificada. La categoría tiene potencial de diferenciación de producto: pocos marketplaces chilenos cubren el flow completo con el tono adecuado.

**Decisiones UX a resolver al arrancar sprint (todas PO)**:

- **Nombre categoría**: tentativo "**Despedida y duelo**" (empático, centrado en el tutor que vive el proceso) o "**Servicios fúnebres**" (descriptivo, mejor SEO para búsquedas directas). Trade-off: empatía vs. discoverability. La doble solución (nombre empático en UI + metadatos SEO con términos descriptivos) es viable técnicamente — el slug de la categoría puede diferir del display name (ver `categorias_servicio.slug` vs `nombre`).
- **Tono emocional del copy**: acompañamiento, NO transacción. Evitar vocabulario de ficha comercial estándar ("Reserva tu servicio", "Precio desde", CTAs tipo "Contratar ahora"). Ajustar a algo más cercano a "Conversa con el proveedor", "Pide orientación". Revisar textos de la ficha pública + email de confirmación + mensajes del chat.
- **Fotos de referencia**: abstractas o florales, NO imágenes crudas del servicio. Recomendable a) imponer guidelines explícitas al proveedor en el flow de subir fotos (modal con preview + confirmación del proveedor que la foto cumple el tono), b) revisar manualmente (flag de moderación admin pre-publicación específico para esta categoría si el volumen lo permite).
- **Posición en orden del catálogo**: **NO primero**. Un tutor que busca hospedaje o veterinario no debe encontrar esta categoría de entrada — carga emocional alta que puede alejar la navegación cotidiana. Opciones: (a) final de la grid con un separador visual suave, (b) sección separada "Momentos especiales" junto con "Retratos" y otras categorías de nicho emocional. Decisión PO al arrancar sprint.
- **FAQ sensible (opcional)**: considerar sección de educación con tono empático sobre proceso de cremación, tiempos, legalidad en Chile, opciones memoriales (urnas, placas, árboles conmemorativos). Puede vivir como página estática `/eventos`-style o como sección dentro de la ficha del proveedor. Puede quedar fase 2 si el sprint inicial se enfoca solo en habilitar la categoría.

**Scope técnico**:

- **Schema de categorías**: verificar si `categorias_servicio` acepta nuevos valores sin ALTER (el catálogo es data-driven en la mayor parte del código; migrations recientes agregaron `retratos`, `etologia`, `fotografia` solo con INSERT en la tabla + actualización de `camposPorCategoria.ts`). Hipótesis alta: solo INSERT.
- **Iconos por categoría**: hardcoded en `components/` (ej. `components/CategoriaIconFromString.tsx` o equivalente). Requiere code change con nuevo icono. Candidatos lucide-react: `Flower`, `Heart`, `Dove` (si existe; alternativa `Bird`), o un icono custom SVG más neutro. Cero emoji (regla CLAUDE.md).
- **Campos del wizard (`camposPorCategoria.ts`)**: decidir qué campos dinámicos muestra esta categoría al proveedor cuando crea su servicio (ej. "¿Realiza eutanasia a domicilio?", "Zona de cobertura", "Opciones de urna", "Servicios incluidos": transporte, acompañamiento, memoriales, etc.). Lista completa es decisión UX + outreach con primeros proveedores piloto.
- **Modalidad**: la categoría probablemente es `mixta` (presencial para ritual + remota para asesoría emocional). Puede requerir ajuste en `categorias-por-modalidad` si ese proyecto estructural ya aterrizó cuando se arranca el sprint (ver `Proyectos estructurales > Categorías por modalidad`).
- **Ficha pública**: posible componente custom con tono/layout más empático que el genérico — depende del volumen/importancia que el PO quiera dar.

**Dependencias para arrancar sprint**:

- Decisión PO: nombre categoría (slug + display name + metadatos SEO).
- Decisión PO: ubicación en el orden del catálogo + tratamiento visual (categoría regular vs sección separada).
- Outreach comercial PO a proveedores reales del área funeraria de mascotas (cremación, veterinarias con servicio funerario, memoriales). Sin ≥2-3 proveedores onboardeados la categoría nace vacía — anti-pattern (rompe la promesa del catálogo). Fase 1 puede ser onboardear 1-2 proveedores piloto con los que validar el tono + el flow antes de habilitar la categoría públicamente.
- Opcional: outreach a psicólogos/profesionales de duelo animal que ofrezcan asesoría — amplía la vertical a acompañamiento emocional, no solo servicios físicos.

**Sprint cuando se arranque**: branch sugerido `cat-dd` o `despedida-duelo` (≤18 chars). Scope técnico probable ~1 jornada (INSERT categoría + icono lucide + definición `camposPorCategoria.ts` + ubicación en grid + QA del tono del copy) si el schema data-driven no requiere ALTER. Scope UX + onboarding (outreach + validación con proveedores piloto) es paralelo y más largo (~semanas).

### Post-launch — iniciativas grandes

**EXPANSION-DIRECTORIO-NEGOCIOS** — abierto · prioridad media · fecha objetivo sin fecha (post-launch con V1 estable)

Ampliar Pawnecta de marketplace de servicios de personas a directorio que también incluya negocios físicos y virtuales del mundo mascota. 3 fases internas:

- **Fase 1 — Veterinarias físicas**. Clínicas veterinarias con local atendido por profesionales. Incluye datos distintos a un veterinario persona: razón social, dirección del local, horario de atención, horario de urgencias si aplica, equipo profesional, servicios ofrecidos, teléfono y correo del local, redes sociales del negocio.
- **Fase 2 — Tiendas de mascotas físicas**. Locales con dirección física que venden productos para mascotas. Datos: razón social, dirección, horario, categorías de productos (alimento, accesorios, higiene, etc.), medios de pago aceptados, delivery sí/no, zonas de delivery.
- **Fase 3 — Tiendas de mascotas virtuales**. E-commerce de productos para mascotas. Datos: razón social, URL del sitio, categorías de productos, medios de pago, zonas de envío, tiempo de entrega.

**Impacto en arquitectura**: cambios profundos. Hoy el modelo "proveedor" asume una persona con nombre, apellido, foto. Un negocio tiene razón social, logo, local. Hay que definir si se extiende la tabla `proveedores` con un campo `tipo_entidad`, se crea una tabla `negocios` separada, o se abstrae como "perfil publicable" con dos subtipos. Decisión de arquitectura previa a la implementación.

**Impacto en flows**: nuevo flow de registro específico para negocios (RUT empresa, formulario distinto, validaciones distintas). Ficha pública con layout específico para negocio (mapa del local, horarios, teléfono). Buscador: debe decidir si separa "servicios" de "negocios" en pestañas, o los mezcla con un filtro.

**Impacto en monetización (abierto)**: hoy Pawnecta no cobra por conectar. Con tiendas virtuales aparecen preguntas sobre afiliación o comisión por venta. Decisión de producto previa.

Esta descripción la escribió el PO con mi apoyo 2026-11-20. No es trabajo activo hoy, solo anotación. Zero implementación hasta GO explícito post-launch.

---

**DIRECTORIO-LUGARES-PETFRIENDLY** — abierto · prioridad media · fecha objetivo sin fecha (post-launch V1)

Agregar a Pawnecta un directorio de lugares amigables con mascotas en Santiago y Chile. Categorías internas:

- Cafeterías petfriendly.
- Restaurantes petfriendly.

Estructura abierta a sumar después: hoteles petfriendly, parques, playas, tiendas en general que admitan mascotas, oficinas y coworks petfriendly.

**Diferencia clave con EXPANSION-DIRECTORIO-NEGOCIOS**: un lugar petfriendly no es "proveedor" (no ofrece servicios ni productos para mascotas). Es un lugar que las acepta. El modelo mental, el flow, la ficha y la monetización son distintos, por eso va como iniciativa separada.

**Datos a modelar por lugar**: razón social, categoría (cafetería, restaurante), dirección, horario, zona (comuna), fotos del lugar, política petfriendly (perros chicos sí/grandes sí/terraza sí/interior sí/correa obligatoria/tamaños aceptados), medios de pago, teléfono, Instagram, sitio web, promedio de precios, rating de usuarios.

**Quién publica**: Pawnecta puede sembrar la base con lugares conocidos, y después los dueños del local reclaman su ficha para editarla. Alternativa: solo lugares que se registren activamente. Decisión pendiente.

**Posibles reseñas**: los tutores dejan reseña del lugar en términos de "qué tan bien recibieron a mi mascota". Distinta a la reseña de un servicio tomado. Decisión pendiente.

**Valor para Pawnecta**: expande el uso del sitio de "cuando necesito un paseador" a "cuando salgo con mi mascota a cualquier cosa". Aumenta visitas recurrentes, SEO local fuerte, posibilidad de mapas y guías.

**Riesgos y preguntas abiertas**:
- ¿Verificación? Si un local dice "petfriendly" pero los tutores reportan que no, cómo manejamos.
- ¿Monetización? Hoy no hay. Posibilidad futura: los locales pagan por aparecer destacados.
- ¿Competencia? Hay apps y mapas colaborativos de esto en Chile y fuera. Tener claro qué nos diferenciaría.

Esta descripción la escribió el PO con mi apoyo 2026-11-20. No es trabajo activo hoy, solo anotación. Zero implementación hasta GO explícito post-launch.

---

**HOME-SECCION-ARTE-MASCOTAS** — abierto · prioridad media · fecha objetivo sin fecha (post-100 proveedores activos + volumen crítico en categorías artísticas)

Nueva sección en la home de pawnecta.com que muestre trabajos visuales de las categorías artísticas (Fotografía de Mascotas, Retratos de Mascotas). Formato: carrusel horizontal o grilla 2x3 / 3x3 con las mejores fotos y retratos. Cada tarjeta clickeable a la ficha del servicio o del proveedor.

**Objetivo**: diferenciación visual de Pawnecta frente a marketplaces funcionales (Rover, Oliver Pets). Pawnecta no solo tiene paseos y cuidado, también tiene creativos que trabajan con mascotas.

**Ubicación sugerida en la home**: entre "Explorar por categoría" y "Cómo funciona", o como sección destacada antes del footer.

**Prerrequisitos reales**:
- Al menos 4-6 trabajos entre las 2 categorías para que la sección se vea llena. Sin ese umbral queda vacía y resta en vez de sumar.
- Hoy (nov 2026): 1 fotógrafo activo + 0 retratistas = 1 trabajo. Insuficiente.
- Activar la sección recién cuando se llegue al umbral.

**Estimación**: 3-5h (componente nuevo + lazy loading de imágenes + lógica de "solo mostrar si hay N o más trabajos para no mostrar sección vacía").

**Prioridad y timing**: media. Post-100 proveedores activos, cuando haya volumen crítico en categorías artísticas (al menos 5-8 fotógrafos o retratistas activos). Antes de ese umbral queda en espera.

Esta descripción la escribió el PO con mi apoyo 2026-11-22. No es trabajo activo hoy, solo anotación. Zero implementación hasta GO explícito post-launch y post-umbral.

---

**PAWNECTA-MERCH-TIENDA** — abierto · prioridad BAJA · fecha objetivo sin fecha (post-500 proveedores activos o comunidad RRSS consolidada)

Tienda de merchandising de Pawnecta: poleras, tazones, llaveros, bolsas, calcetines, stickers, etc. Opcionalmente también productos de terceros (collares, juguetes de marcas aliadas con comisión por venta).

**Modelo técnico sugerido (3 opciones)**:
- **Opción A — Print-on-demand**: Printful o Printify integrado a una tienda Shopify. Cero stock propio, cero fabricación. Margen 15-25%. El camino con menos fricción de arranque.
- **Opción B — Proveedor local chileno con stock**: fabricación nacional + cross-posting manual a Instagram Shop. Más margen, más logística, más capital inmovilizado.
- **Opción C — Afiliación con tiendas existentes de productos para mascotas**: cero producto propio, comisión por venta. El más liviano pero el que menos construye marca.

**Objetivo de marca**: identidad visual más fuerte, comunidad que "viste" Pawnecta, otro ingreso secundario.

**Complejidades a considerar antes de activar**:
- Logística de envíos en Chile (Correos, Starken, Blue Express).
- Facturación electrónica (SII, boleta o factura).
- Devoluciones.
- Soporte post-venta.
- Diseño de merchandise (requiere diseñador, no es gratis).
- Fotos de producto.

**Prerrequisitos reales**:
- Marca consolidada con comunidad activa (fans y seguidores que quieran comprar).
- Volumen de tráfico suficiente para justificar inversión en diseño y logística.

**Prioridad y timing**: BAJA. Post-500 proveedores activos o cuando Pawnecta tenga comunidad medible en redes (5.000+ seguidores agregados Instagram + TikTok).

**Estimación**: 2-4 semanas de implementación incluyendo decisiones de proveedor, diseño, catálogo inicial e integración.

**Nota del auditor al PO (noviembre 2026)**: interesante pero prematuro. El merch funciona cuando la marca ya tiene fans. Hoy Pawnecta tiene 12 proveedores activos y cuentas de RRSS recién estrenadas. Priorizar llegar a 100 proveedores + construir audiencia antes de invertir tiempo en merch. Lo anoto para que no se pierda, pero sugiero revisarlo recién cuando lleguemos a los primeros hitos de volumen.

Esta descripción la escribió el PO con mi apoyo 2026-11-22. No es trabajo activo hoy, solo anotación. Zero implementación hasta GO explícito post-launch y post-hitos de comunidad.

---

**TIKTOK-FIRST-MOVER** — abierto · prioridad media · sin fecha (pendiente decisión PO sobre cadencia de producción antes de activar)

Cross-reference: aceptado 2026-11-22 como ítem de [`## Sprints Pre-Campañas`](#sprints-pre-campañas) al tope.

Ítem estratégico de contenido: posicionarse como voz nativa en TikTok Chile pet-tech en los próximos 3-6 meses mientras no hay competencia establecida en el canal. Análisis origen: [`docs/analisis/competencia-tiktok-chile-20261122.md`](docs/analisis/competencia-tiktok-chile-20261122.md) — hallazgo meta: pet-tech CL/LATAM sin presencia TikTok relevante documentada.

**NO arrancar hasta decisión del PO sobre cadencia realista de producción**. El contenido es el cuello de botella real, no el canal. Si la cadencia máxima sostenible son 1-2 videos/semana, posicionarse como "+1 plataforma" junto a Instagram tiene sentido. Si se puede sostener 2-3 TikToks/semana durante 3 meses, el ítem pasa a prioridad alta y TikTok se vuelve canal principal.

**Material de apoyo ya producido** (jornada 2026-11-22):
- [`docs/planes/videos-rrss-2-semanas-20261122.md`](docs/planes/videos-rrss-2-semanas-20261122.md) — 5 videos propuestos con guiones + colaboraciones (Nicole, Constanza).
- [`docs/planes/instagram-feed-2-semanas-20261122.md`](docs/planes/instagram-feed-2-semanas-20261122.md) — 7 posts estáticos/carousel.
- [`docs/analisis/referencias-contenido-rrss-20261122.md`](docs/analisis/referencias-contenido-rrss-20261122.md) — 9 cuentas referencia + 5 formatos ganadores.

**Estimación**: cero esfuerzo técnico hasta que se decida cadencia. Si se activa, el esfuerzo es de producción de contenido, no de código.

Esta descripción la escribió el auditor con apoyo del PO 2026-11-22 noche. No es trabajo activo hoy, solo anotación. Zero activación hasta decisión PO sobre cadencia.

---

**EVENTOS-MASCOTAS-ECOSISTEMA** — **[cerrado 2026-11-24 ~15:04 CLT · ejecutado por PO en prod]**. Sprint MVP completo end-to-end (4 PRs auditor + apply manual PO de la migration SQL). **Evidencia**: 6/6 checks verificación post-apply ✓ (`eventos_rows=0, eventos_policies=2, eventos_indexes=3, bucket_id='eventos-imagenes', bucket_limit=2097152, storage_policies=3`). PRs aterrizados en main: #185 `1191e33` schema+bucket · #186 `7d30fc2` admin CRUD `/admin/eventos` · #187 `56d2838` listado público `/eventos` + sitemap · #188 `0fcd8df` widget home. Migration ejecutada manual por el PO vía Supabase Studio prod (proyecto `ouezpeeiwjwawauidrqq`) siguiendo la [acta P5](docs/sprints/eventos-schema-sql-acta.md). **Feature live**: admin puede crear/editar/borrar eventos; listado público `/eventos` muestra ordenados por fecha ASC filtrados por `publicado=true AND deleted_at IS NULL AND fecha >= CURRENT_DATE`; widget home oculto hasta que haya ≥1 evento publicado futuro. **Siguiente paso manual**: PO carga Feria Navideña 2026-11-28 como seed desde `/admin/eventos/nuevo` cuando convenga (Q8). Issue origen cerrado en GitHub #164 el mismo día. Scope inicial preservado abajo para trazabilidad histórica.

Sistema de publicación de eventos del ecosistema mascota en Chile dentro de Pawnecta: ferias, adopciones, charlas, workshops, competencias, meetups. Admin ingresa los eventos (manual o via scraping de Instagram/portales); render en una sección de la home + página dedicada `/eventos` con filtros por fecha, zona, tipo. Objetivo: expandir Pawnecta de "marketplace de servicios" a "hub de la comunidad mascota en Chile".

**Taxonomía propuesta de tipos de evento**:
- **Feria** — stand abierto al público, duración 1 día.
- **Jornada de adopción** — refugios con mascotas disponibles para adopción.
- **Charla / workshop** — formación o divulgación (ej. primeros auxilios, etología básica).
- **Competencia** — concurso canino, agility, exhibiciones.
- **Meetup / encuentro** — reunión social de tutores/razas.

**Datos a modelar por evento**: nombre, fecha, horario (inicio-fin), lugar (nombre + dirección + comuna), organizador (nombre + Instagram handle si aplica), entrada (gratuita/pagada + monto), tipo (taxonomía arriba), descripción, imagen oficial (afiche), actividades destacadas (lista), links de referencia (Instagram del organizador, sitio web).

**Primer evento seed confirmado (datos del PO 2026-11-22)**:

| Campo | Valor |
|-------|-------|
| Nombre | Feria Navideña de Mascotas 2026 |
| Fecha | 2026-11-28 (sábado) |
| Horario | 09:30 – 13:30 CLT |
| Lugar | Parque O'Higgins, Santiago (ingreso: Rondizzoni) |
| Organizador | Municipalidad de Santiago (@munistgo) |
| Entrada | Gratuita |
| Tipo | Feria |
| Actividades destacadas | Desfile de mascotas, adiestramiento canino con Carabineros, vacunación gratis, punto de adopción, stands |
| Imagen oficial | Afiche PNG de la Municipalidad de Santiago (compartido por el PO en chat 2026-11-22) |
| Links referencia | instagram.com/munistgo + instagram.com/cppetevents |

**Observación operativa 2026-11-22**: el evento ocurre el 2026-11-28; el sistema realista no estará implementado para esa fecha (post-100 proveedores + sprint 3-5 días). Opción: cuando el sistema esté listo, admin puede ingresar eventos pasados como catálogo histórico de contenido "comunidad Pawnecta". **Para el evento del 28-11**: difusión vía cuentas RRSS de Pawnecta queda a cargo del PO (división de responsabilidades aclarada 2026-11-22 noche: sitio web = auditor, cuentas RRSS = PO; el auditor trabaja la pieza del sitio cuando corresponda, el PO trabaja la pieza de redes). No se crea entrada de blog porque el blog es contenido editorial permanente (guías, consejos), no eventos puntuales.

**Prerrequisitos reales**:
- ≥100 proveedores activos (meta de pre-campañas).
- Base inicial de 3-5 eventos reales listos para sembrar al activar (evita página vacía).
- Decisión de diseño admin: form manual vs scraping asistido de Instagram/portales municipales.

**Estimación**: 3-5 días dedicados (schema BD + admin form + render home + página `/eventos` + filtros + imagen storage).

**Prioridad y timing**: media. Post-100 proveedores activos. Antes de ese umbral queda en espera.

Esta descripción la escribió el auditor con data del PO 2026-11-22. No es trabajo activo hoy, solo anotación. Zero implementación hasta GO explícito post-launch y post-umbral.

---

#### Monetización blanda

Subsección creada 2026-11-23 a pedido del PO. Alberga iniciativas de ingreso que **no tocan el modelo gratis del marketplace** (zero comisión por transacción, zero propina proveedor↔tutor, zero venta forzada) y que diversifican canales de apoyo o retorno simbólico al proyecto. Prioridad default baja; cada ítem con su propia activación.

---

**PAWNECTA-APOYO-DONACIONES** — abierto · prioridad baja · fecha objetivo sin fecha (post-100 proveedores)

Botón discreto en el sitio que permite a cualquier visitante (tutor, proveedor, comercio aliado, público general) donar una pequeña cantidad a Pawnecta como apoyo al proyecto. Modelo tipo "Buy Me a Coffee" adaptado a Chile.

**NO es**:
- Propina entre tutor y proveedor (descartado explícitamente 2026-11-23).
- Comisión de transacción.
- Venta de producto.

**Implementación propuesta V1** (Opción B del análisis 2026-11-23):
- Crear "link de pago" en Mercado Pago con monto sugerido (ej. $2.000 CLP) + opción de monto libre.
- Botón discreto en el footer del sitio (copy sugerido: "Apóyanos con un café"; copy final a decidir).
- Al hacer click, se abre nueva pestaña con el link de pago de MP.
- Pawnecta recibe el pago directo en su cuenta Mercado Pago.
- Comisión MP estándar (~3-4%).

**Esfuerzo técnico V1**: 1-2 horas (botón + link + copy).
**Esfuerzo operativo PO**: cuenta Mercado Pago empresa activa, crear link de pago, definir monto sugerido, decidir copy final, decidir ubicación exacta (footer confirmado, preguntar si también en `/quienes-somos`).

**V2 (futuro, si V1 funciona)**:
- Integración propia con SDK de MP.
- Modal de pago en el sitio (no nueva pestaña).
- Tracking de donaciones en tabla BD propia.
- Panel admin con totales + contador "nos han invitado X cafés" (métrica pública opcional).

**Decisiones pendientes del PO al momento de implementar V1**:
- Monto sugerido: $2.000 / $3.000 / $5.000 CLP, o solo monto libre sin sugerencia.
- Copy final del botón.
- Ubicación exacta: footer confirmado; ¿también en `/quienes-somos`?
- Métrica pública (ej. "nos han invitado X cafés") sí/no.

**Prioridad y timing**: baja. Post-100 proveedores activos. Es canal blando de ingresos, no hay urgencia de activarlo pre-campañas.

**Riesgo chico identificado**: percepción de "piden plata antes de dar valor". Mitigable con copy cuidado + ubicación discreta (NO hero, NO modal interruptivo) + activación recién post-100 proveedores (el sitio ya está entregando valor cuando aparece el pedido de apoyo).

**Idea origen (PO 2026-11-23)**: diversificar canales de ingreso sin tocar el modelo gratis del marketplace. No reemplaza monetización futura (plan destacado proveedor, afiliación tiendas, etc.); es canal complementario.

Esta descripción la escribió el auditor con data del PO 2026-11-23. No es trabajo activo hoy, solo anotación. Zero implementación hasta GO explícito post-launch + post-100 proveedores + decisiones pendientes del PO resueltas.

## Proyectos estructurales

### Categorías por modalidad (presencial / remoto / mixto)
- Descubierto en el sprint de Retratos: la ficha + wizard asumen presencialidad (comunas de cobertura obligatorias, disponibilidad horaria, "fotos del espacio"). Retratos es asincrónico y remoto → varias secciones no aplicaban. Fix mínimo interino: ocultar secciones sin contenido (aplicado). Fix estructural: modelar modalidad.
- **Diseño esbozado**:
  - Flag `modalidad_default: 'presencial' | 'remoto' | 'mixto'` a nivel categoría en `lib/camposPorCategoria.ts` (record hermano de `CAMPOS_POR_CATEGORIA`).
  - Categorías **mixtas** (ej. peluquería que ofrece local + domicilio, nutrición presencial + online): refinamiento per-servicio en `servicios_publicados` (columna `modalidad_efectiva` o similar). El proveedor elige al publicar; overrides el default de la categoría solo dentro del rango permitido.
  - Categorías **presenciales puras** (paseos, hotel felino): sin override, wizard pide comunas/disponibilidad como hoy.
  - Categorías **remotas puras** (retratos, asesoría veterinaria online, ilustración digital): sin comunas obligatorias, sin disponibilidad horaria en wizard, ficha oculta secciones de cobertura y "fotos del espacio", CTA de agendamiento cambia de fecha+hora a "solicitar encargo" (sin V1 puntual).
  - **Habilita categorías remotas futuras** — bloqueante para asesoría veterinaria online, nutrición remota, cualquier servicio de consulta digital.
- **Fricción concreta que resuelve** (documentada al descubrir Retratos):
  - Wizard: `comunas_cobertura` es required (`if (comunasCobertura.length === 0) return toast.error(...)`) — bloquea publicar servicio remoto.
  - Wizard: sección "Disponibilidad" semanal L-D con 7 switches + 14 inputs — ruido visual para servicios asincrónicos.
  - Ficha: "Zona de cobertura", "Disponibilidad", "Fotos del espacio" son genéricas, sin condicional por categoría (el fix interino solo oculta cuando la data está vacía, no cuando la categoría no aplica).
- **Alternativa considerada** (descartada por deuda a mediano plazo): Set explícito `CATEGORIAS_ASINCRONICAS` paralelo a `CATEGORIAS_MULTI_DIA`. Simple pero no modela categorías mixtas. Bien como stepping stone si urge — migrar Set → record es mecánico.

### Modo request-to-book en la agenda (F1.5+ candidato, condicional)
- **Solo implementar si proveedores reales lo piden — no especulativo.** Hoy los servicios F1 tienen dos modos: (a) sin agenda (`duracion_slot_min` NULL, flujo viejo pedir-fecha-a-ciegas), (b) instant-book (agenda activa, la reserva nace `confirmada` desde el picker). Faltaría un tercer modo intermedio estilo Airbnb: el tutor VE los slots reales de la agenda pero la reserva nace `pendiente` y requiere aprobación del proveedor. Da control total al proveedor sin perder visibilidad de horarios reales.
- **Requeriría**:
  - Tercer valor del toggle en el editor: `off / agenda-con-aprobación / agenda-automática`. Nueva columna `modo_reserva text` en `servicios_publicados` (o boolean `requiere_aprobacion`) — el toggle actual es solo `duracion_slot_min IS NULL/NOT NULL`.
  - Picker del tutor: mismo strip días + grid slots, pero al elegir slot el INSERT nace `estado='pendiente'` con `duracion_min` y `capacidad_snapshot` poblados. Copy: "Solicitar reserva" en vez de "Confirmar reserva". Toast: "Solicitud enviada. El proveedor responde en X horas".
  - **Decisión de producto pendiente — ¿hold del slot?** Dos alternativas:
    - **Hold optimista** (más simple): el slot NO se retiene mientras espera; otros tutores pueden solicitarlo o reservarlo mientras la primera está `pendiente`. Si el proveedor confirma dos simultáneas, hay conflicto — el EXCLUDE constraint las rechaza al confirmar (una gana). Rechazo natural, pero UX rota para la que pierde.
    - **Hold pesimista** (más complejo): el slot se retiene mientras la solicitud está `pendiente` (durante N horas), otros tutores lo ven ocupado. Necesita ampliar el `WHERE` del EXCLUDE constraint (o segundo EXCLUDE con `estado='pendiente'`) y una expiración automática del hold via cron si el proveedor no responde. Más justo para el tutor pero agrega complejidad de expiración.
- **Coexistencia con instant-book**: el mismo proveedor podría tener servicios con distinto modo (paseo grupal instant-book, sesión de peluquería con aprobación). Un servicio se compromete a un solo modo — no mezclar en la misma reserva.
- **Notificaciones**: reusar `notify-proveedor` con nuevo branching (subject "Nueva solicitud con horario elegido"), y `notify-tutor` al confirmar/rechazar. Emails ya diferencian estado — extensión menor.
- **Trigger para implementar**: dos o más proveedores lo piden explícitamente (no una impresión general), o Aldo detecta que la fricción del instant-book está frenando adopción del sistema de agenda.

### Roadmap producto (Doctoralia-style)
Camino largo hacia una experiencia tipo Doctoralia (o Booksy, Wag!). Secuencia sugerida por dependencias:
1. **Reseñas automáticas post-servicio** — email + push al tutor N horas/días después del agendamiento marcado como completado. Boost del social proof + señal para el ranking.
2. **Agenda con disponibilidad real** — construcción propia (no Calendly/Google embed). El proveedor bloquea rangos, la disponibilidad publicada refleja slots reales. Bloquea el hardcode actual de disponibilidad JSONB.
3. **Recordatorios** — 24h + 1h antes del servicio, al tutor y al proveedor. Push + email + SMS opcional. Reduce no-shows. **Status 2026-08-04**: la mitad "24h antes" está EN PROD desde 2026-07-30 (tren Recordatorios, `/api/cron/recordatorio-reserva`). La mitad "1h antes" está en item propio abajo (habilitada por upgrade a Vercel Pro).

#### Recordatorio "1h antes del servicio" (habilitado por Vercel Pro)
- **Estado**: candidato para implementar; **no ejecutar aún** — el tren "24h antes" está bajo monitor 48h en prod (Fase 5), pagar deuda tras el cierre y una vez validado el patrón operativo.
- **Contexto**: la mejora estaba en el roadmap original (punto 3 de esta sección, "24h + 1h antes") pero se **descartó al implementar el tren Recordatorios** por la restricción Hobby de un cron por día. El upgrade a Pro (2026-08-04, ver CLAUDE.md sección "Plan Vercel") habilita cron horario + refino aritmético en JS — patrón viable ahora.
- **Diseño esbozado**:
  - Cron nuevo `/api/cron/recordatorio-1h-antes` schedulado `0 * * * *` (cada hora en punto) o `*/30 * * * *` (cada 30 min si necesitamos margen ante ~4-minute drift en Pro).
  - Filter raw: `estado='confirmada' AND fecha_preferida BETWEEN now()+30min AND now()+90min` (más ancho que la ventana para tolerar drift).
  - Refino JS por `familia`: F1 y legacy F2 puntual → dispara si `fecha_preferida` cae en la hora siguiente; F2 rango → dispara si `fecha_preferida` (check-in) cae en la hora siguiente (no el `fecha_fin`).
  - Marcas nuevas en `agendamientos`: `recordatorio_1h_tutor_enviado_at` + `recordatorio_1h_proveedor_enviado_at` — migration pequeña aditiva, mismo patrón que R1.
  - Template `Recordatorio1hAntesEmail.tsx` — copy más breve que el de 24h ("Tu servicio empieza en menos de 1 hora"), quizás sin bloque "Dónde" (ya lo saben).
- **Trigger para arrancar**: (a) Fase 5 Recordatorios cerrada limpia + tag emitido, (b) al menos 1 semana de prod sin issues del cron de 24h, (c) señal explícita de PO / o un usuario reportando "olvidé el servicio de esta tarde".
4. **Pagos** — Transbank Webpay para tarjetas locales, opcional Stripe para internacional. Habilita comisión de plataforma. Cambia la propuesta de valor (hoy "directorio" → mañana "marketplace").
5. **Video-consulta** — habilita categorías remotas puras (asesoría veterinaria online, nutrición remota). Depende de "categorías por modalidad" para modelar el servicio como remoto.

### Vincular conversaciones a agendamientos

### Hero rotativo del home
- El hero de `pages/index.tsx` es estático (un mensaje + un CTA + una imagen). Rotar mensajes/CTAs para probar variantes de copy, destacar categorías nuevas (retratos, futuras) o promociones estacionales.
- Camino corto: componente `HeroRotator` con array de slides + auto-rotate cada N segundos + indicadores dot navegables. Sin dependencias externas.
- Camino largo: variantes A/B con tracking en `contactos` o tabla nueva para medir CTR por copy.

### HOME-TABS-CATEGORIAS — post-campañas · prioridad media · pedido PO 2026-11-23

**Problema**: la sección "Explorar por categoría" de `pages/index.tsx` renderiza una grilla con una card por categoría. Con las 10 categorías activas (`adiestramiento`, `cuidado`, `etologia`, `fotografia`, `guarderia`, `paseos`, `peluqueria`, `retratos`, `traslado`, `veterinario`) ocupa mucho vertical, empujando contenido valioso del home (widget de eventos cuando aterrice EVENTOS-MASCOTAS-ECOSISTEMA, sección "Cómo funciona", testimonios/cards F2) fuera del fold inicial. Impacta engagement + conversión del hero → siguiente step.

**Idea de solución**: reemplazar la grilla actual por un patrón tipo **tabs al estilo Google** — el usuario elige la categoría que le interesa en una fila horizontal de tabs y se despliegan los cards/resumen de esa categoría. Reduce scroll vertical significativamente + permite surface de contenido más abajo en el fold.

**Alternativas a evaluar en el kickoff**:
- Tabs horizontales fijos (estilo Google).
- Accordions (una categoría expandida a la vez, resto colapsadas).
- Mega-menu / dropdown clickable (menos espacio pero menos descubrible).
- Pills scrollable horizontal (patrón mobile-first).

**Consideraciones a explorar pre-sprint**:
- **Default tab**: ¿la más popular (por conteo de servicios activos vía `buscar_servicios`)?, ¿la última visitada por el user (localStorage)?, ¿aleatoria rotante (fairness para categorías nuevas)?, ¿fija (adiestramiento o cuidado por volumen de oferta)?
- **Tratamiento mobile**: scroll horizontal de tabs (patrón iOS/Material) vs dropdown selector (un `<select>` con las 10 categorías). Trade-off: scroll horizontal es más descubrible pero compite con el swipe vertical del body.
- **Impacto SEO**: contenido oculto en tabs no activas sigue en el DOM (inline con `hidden` CSS), Google lo indexa igual. Pero el link equity/relevancia del home pasa a diluirse entre 10 secciones semi-ocultas vs. 10 secciones todas visibles. Verificar con Search Console antes del merge a prod + evaluar `aria-controls` + `aria-selected` para accesibilidad.
- **Tracking GA4**: cómo medir "categoría más vista" cuando hay una default pre-seleccionada que inflata su count. Opciones: (a) disparar `categoria_vista` solo tras interacción explícita (click en tab), (b) disparar al mount con flag `default=true` para filtrar en GA4.
- **Scroll anchoring**: cuando el user hace click en una tab, ¿scroll a la tab o el contenido crece/decrece empujando el viewport? Lock del viewport durante la transición.
- **Interacción con filtros `/explorar`**: ¿el click en una tab lleva a `/explorar?categoria=X` (consistente con la URL schema actual) o deja al user en el home con la tab activa?

**Esfuerzo preliminar**: 3-5 días (sprint propio post-campañas). Alcance código: `pages/index.tsx` + componente nuevo `HomeTabsCategorias` + ajustes de tracking + testing visual (mobile + desktop + a11y keyboard + screenreader) + verificación SEO en Search Console pos-deploy.

**No gating pre-campañas** — queda para después de la primera ronda de campañas Meta (confirmado PO 2026-11-23).

### Vincular conversaciones a agendamientos
- Hoy las conversaciones del chat son genéricas (tutor↔proveedor), sin atarse a una solicitud puntual. Eso bloquea mostrar la mascota correcta en el chat (un tutor con varias solicitudes → no se sabe cuál mascota va en el hilo).
- Cambio: agregar `agendamiento_id` a la tabla `conversations`.
- Habilita: chip de mascota en el chat (cierra la feature de mascotas) + modelo de chat más rico (poder mostrar contexto del agendamiento en el header del hilo).
- Decisiones pendientes:
  - **Modelo**: ¿un hilo por agendamiento (múltiples chats entre el mismo par tutor↔proveedor si hay varias solicitudes), o una conversación con "agendamiento activo" (un hilo persistente por par, el `agendamiento_id` apunta al más reciente)?
  - **Migración de datos**: las conversaciones existentes en prod → ¿quedan huérfanas (`agendamiento_id = null`), se migran por heurística (el agendamiento más reciente del mismo par tutor+servicio), o se archivan?
- Es un proyecto con schema + migración de datos + refactor del flujo de creación de conversation en `ServiceDetailView`, NO un ajuste menor.

### Sprint ANALYTICS-1 — taxonomía GA aprobada (launch-readiness, post-desfile)

**Estado 2026-08-18 — CERRADO EN PROD, verificado por auditoría**: los 11 eventos aprobados están instrumentados. Grep con `trackEvent(` retorna las 11 llamadas cubriendo `registro_proveedor_iniciado`/`_completado` (`pages/register.tsx`), `verificacion_enviada` (`pages/proveedor/index.tsx`), `servicio_publicado` + `agenda_activada` (`ServiceFormModal.tsx`), `busqueda_realizada` (`SearchBar.tsx`), `ficha_vista` (`pages/servicio/[id].tsx`), `contacto_iniciado` (`ServiceDetailView.tsx`), `reserva_confirmada` con branches F1/F2 (`SolicitarAgendamientoModal.tsx`), `solicitud_enviada` (idem), `resena_publicada` (`pages/admin/evaluaciones.tsx`). El gate por entorno (`IS_PROD`) también aterrizó en `lib/gtag.ts`. Key events marcados en dashboard GA4. El estado previo "Listo para ejecutar" era obsoleto. **Brief histórico** (para trazabilidad de decisiones):

**Alcance**: ~medio día de implementación.

**PREREQUISITO EXPLÍCITO — orden en el sprint**:
1. **Primero**: aterrizar el **gate GA por entorno** (ítem E del ADDENDUM del reporte diagnóstico — 15 min). Sin ese gate, instrumentar eventos sobre data contaminada (previews + suites Playwright disparando al ID prod) no sirve — inflaría métricas antes de siquiera empezar.
2. **Después**: helper único de tracking + llamadas a los eventos + guía a Aldo para marcar los 4 key events en el dashboard GA4.

**Taxonomía aprobada** (snake_case español, decisión PO):

**Funnel Oferta (proveedor)**:
| Evento | Trigger |
|---|---|
| `registro_proveedor_iniciado` | Click en "Publica gratis" / "Soy proveedor" (CTAs del hero + cards) |
| `registro_proveedor_completado` | ✅ **KEY EVENT** — Success del POST `/api/auth/signup` con rol=proveedor |
| `verificacion_enviada` | Upload de foto carnet frontal+dorso + submit |
| `servicio_publicado` | ✅ **KEY EVENT** — INSERT success sobre `servicios_publicados` |
| `agenda_activada` | Toggle F1 (`duracion_slot_min IS NOT NULL`) o F2 (`capacidad_estadia IS NOT NULL`) guardado |

**Funnel Demanda (tutor)**:
| Evento | Params |
|---|---|
| `busqueda_realizada` | `{categoria, comuna}` |
| `ficha_vista` | `{servicio_id, categoria}` |
| `contacto_iniciado` | ✅ **KEY EVENT** — `{canal: 'chat' \| 'whatsapp' \| 'telefono'}` |
| `reserva_confirmada` | ✅ **KEY EVENT** — `{familia: 'F1' \| 'F2' \| 'legacy'}` |
| `solicitud_enviada` | (flujo viejo pendiente-pending) |
| `resena_publicada` | (post-servicio, evaluaciones.estado='aprobado') |

**4 Key Events (conversiones GA4 — Aldo los marca en dashboard)**:
1. `registro_proveedor_completado`
2. `servicio_publicado`
3. `contacto_iniciado`
4. `reserva_confirmada`

**Métrica norte**: **"conexiones semanales" = `contacto_iniciado` + `reserva_confirmada`** — indicador combinado del valor de mercado que Pawnecta genera. Los 2 lados del funnel demanda que efectivamente concretan interacción.

**Implementación esperada**:
- **Helper único de tracking** en `lib/gtag.ts` (extender el `event()` existente): wrappers tipados por evento del funnel, gate por entorno IS_PROD ya integrado desde el fix del prerequisito, cero-op en preview/staging.
- **Llamadas en puntos de UI/flujo correspondientes**:
  - `registro_proveedor_iniciado`: click handlers de CTAs hero + cards del home.
  - `registro_proveedor_completado`: post-success del POST `/api/auth/signup` (con `rol=proveedor`).
  - `verificacion_enviada`: submit del wizard de verificación en `pages/proveedor/index.tsx`.
  - `servicio_publicado`: post-INSERT de `ServiceFormModal` (nuevo, no edición).
  - `agenda_activada`: toggle F1/F2 guardado en `ServiceFormModal` (semáforos canónicos).
  - `busqueda_realizada`: submit de `SearchBar` (hero) + apply de `SidebarFiltros`.
  - `ficha_vista`: gSSp exitoso de `/servicio/[id]` (via `useEffect` en la page).
  - `contacto_iniciado`: hooks al POST `/api/contactos/track` (ya existe el endpoint — se agrega evento en cada canal).
  - `reserva_confirmada`: post-INSERT de `SolicitarAgendamientoModal` cuando `estado=confirmada` (F1/F2 picker).
  - `solicitud_enviada`: post-INSERT cuando `estado=pendiente` (flujo viejo).
  - `resena_publicada`: post-approval en `pages/admin/evaluaciones.tsx`, o post-INSERT si simplificamos.
- **Marcado de key events en GA4**: guía escrita a Aldo (5 pasos en el dashboard, sin código): GA4 → Admin → Events → seleccionar evento → Mark as key event.
- **Convención de naming**: `snake_case` en español (ya arriba). Consistencia con la convención declarada por PO.

**Estimación**: helper + gate + 11 llamadas + guía = ~medio día.

**Trigger de ejecución**: post-desfile (`producto-1 → zonab-1 → producto-2` mergeadas + Fase 8 monitor N15 cerrada) y priorizado en el triage de la Auditoría #2 junto al bundle SEO (307/410).

**Pre-condición no-negociable**: fix del gate GA (ítem E del reporte diagnóstico) va PRIMERO en el mismo sprint. Nada de instrumentar eventos antes.

### Sprint SENTRY-1 — error tracking (batch pre-launch, ~1-2h)

**Estado 2026-08-18 — CERRADO EN PROD** con 4 iteraciones (SENTRY-1 inicial + sentry-csp + sentry-flush + instrumentation.ts). Ver `CLAUDE.md > Estado del roadmap` y `ACTA_SENTRY_1.md`. Tags prod `sentry-1-prod-20260811` + `sentry-csp-prod-20260811` + `sentry-flush-prod-20260811`. Gate `VERCEL_ENV==='production'` activo, `beforeSend` scrub PII operativo, `flushSentryEvents()` helper en `lib/sentryServer.ts`. **Brief histórico** (para trazabilidad):

**Alcance**:
- **Setup**: `npx @sentry/wizard -i nextjs` sobre rama propia (`sentry-1` o similar).
- **Gate A PRODUCCIÓN Únicamente** — patrón de la casa (misma lección del hallazgo GA 2026-08-04: staging + suites Playwright no contaminan el tracking prod):
  - `environment: process.env.VERCEL_ENV` — tag distintivo por ambiente.
  - `enabled: process.env.VERCEL_ENV === 'production'` — cero eventos desde preview/staging/dev.
  - Sample rates conservadores (`tracesSampleRate: 0.1`, `replaysSessionSampleRate: 0`, `replaysOnErrorSampleRate: 1.0` — capturar solo errores, no toda la sesión).
- **2 env vars a Vercel** (ritual P4 obligatorio — verificar timestamp Updated + redeploy explícito post-cambio):
  - `NEXT_PUBLIC_SENTRY_DSN` (público, expone en client bundle — DSN no es secreto).
  - `SENTRY_AUTH_TOKEN` (Sensitive scope Production, para upload de sourcemaps durante build).
- **Verificar wrapper de `next.config.js`**: el `withSentryConfig` no debe colisionar con el `withPWA` del tren N3 (fork `@ducanh2912/next-pwa@10.2.9`). Orden de wrappers: `withSentryConfig(withPWA(nextConfig))` es el patrón esperado — verificar en el fixture generado por el wizard y ajustar si el orden fuera inverso.
- **Aldo crea la cuenta**: `sentry.io` free tier "Developer" (5k errors/mes) → project Next.js → aporta el DSN al ritual P4.

**Trigger de ejecución**: post-Auditoría #2 del jueves 06-ago, junto a `Sprint ANALYTICS-1` en el batch pre-lanzamiento. Ambos comparten patrón "gate por entorno" (spirit-of-IS_PROD) y ambos se benefician de estar aterrizados antes del primer día de marketing real.

**Impacto en el catálogo de plugins**: la entry "Sentry" del radar de plugins (sección más abajo) cambia su gatillo — antes "decisión post-F2", ahora "instalar cuando SENTRY-1 esté en prod" (para que Claude pueda consultar issues de Sentry directamente desde el plugin cuando aparezcan). Ver actualización en Radar de plugins.

**Deuda light**: post-lanzamiento evaluar bump a tier Team ($26/mes, 50k errors/mes) si el free se satura — Sentry alerta automáticamente al llegar a límite.

### Sprint EMAIL-CONTACTO-1 — canal de soporte visible al usuario (batch pre-launch, ≤1h)

**Estado 2026-08-18 — CERRADO EN PROD** (verificado por auditoría). El pedido del PO en PDPO también dice "cerrado 2026-08-11" — este sprint es su implementación. `contacto@pawnecta.com` operativo vía Zoho sobre DNS GoDaddy. Aparece en `pages/faq.tsx`, `pages/privacidad.tsx` (2 lugares), `pages/terminos.tsx` (2 lugares). Ver `REPORTE_EMAIL_CONTACTO.md § 8`. **Brief histórico**:

**Alcance**:

- **(a) Diagnóstico (~10-15 min)** cuando haya hueco post-desfile:
  - `grep -rn "contacto@" pages/ components/ lib/` — todas las apariciones en código, footer, headers.
  - `grep -rn "mailto:" pages/ components/` — todos los `mailto:` visibles (link footer, FAQ, legales).
  - `grep -rn "@pawnecta.com" pages/ components/ lib/emails/` — auditoría global de emails visibles al usuario (footer, FAQ, T&C, templates transaccionales, headers de Resend).
  - Reporte: qué dirección ve hoy el usuario en cada superficie + estado real del email (existe/no existe/quién lo lee).

- **(b) Fix pre-launch (~30-45 min)**:
  1. **Crear `contacto@pawnecta.com` como forward/alias a `petmatecl@gmail.com`**. Vías gratis:
     - Registrar del dominio (si soporta email forwarding — depende del provider actual del dominio).
     - **Cloudflare Email Routing** (gratis, requiere cambiar DNS a Cloudflare nameservers si no está ya). Setup ~10 min.
     - Alternativa: Google Workspace ($6/mes por casilla real) — descartar por defecto, evaluar solo si el volumen del día 1 lo justifica.
  2. **Actualizar superficies donde corresponda** (post-diagnóstico (a)):
     - Footer (link "Contacto").
     - FAQ / Ayuda / Términos / Privacidad.
     - Templates de email transaccional (headers "responder a").
  3. **Registrar `hola@pawnecta.com` en la ecuación**: es el remitente que hoy usan los emails transaccionales (Resend). **Los usuarios RESPONDEN a esos emails** — verificar que ese `reply-to` NO caiga al vacío. Opciones:
     - Configurar `hola@pawnecta.com` también como forward → `petmatecl@gmail.com`.
     - O redirigir todos los `reply-to` de transaccionales a `contacto@pawnecta.com` (patrón más limpio: un solo canal público).

**Prioridad**: **alta para día 1** — un usuario con problema y sin canal es un usuario perdido.

**Slot**: batch pre-launch (junto a ANALYTICS-1 + SENTRY-1 + phase-out ejemplos).

**Esfuerzo total estimado**: ≤ 1h (diagnóstico + config Cloudflare + updates de copy).

### Sprint PERF-1 — optimizaciones performance (candidato, gatillo PO)

**Origen**: baseline registrado en `REPORTE_PERFORMANCE_BASELINE.md` (2026-08-07, post-Fase E). 12 mediciones Chrome DevTools + Lighthouse contra `www.pawnecta.com` SHA `917e4eb`. 9 hallazgos H1-H9 identificados; Cold Start Prevention Pro verificado empíricamente (~1184ms LCP diferencia cold vs warm en ficha).

**Referencia canónica**: `REPORTE_PERFORMANCE_BASELINE.md` (secciones 2, 3, 4). La baseline queda para comparar cualquier optimización futura — mismo test suite → si mejora, se ve numéricamente.

**Gatillo de ejecución**: **PO decide** (post-launch o pre-launch si Aldo lo prioriza; los buckets están priorizados por impacto/esfuerzo abajo para elegir por rebanadas).

**Buckets priorizados** (ordenados por impacto/esfuerzo):

**Bucket A — impacto directo LCP ficha (~1h, quick win)**:
- **H1** (orange) — `pages/servicio/[id].tsx`: agregar `<Head><link rel="preload" as="image" href={fotos[0]}/></Head>` con la primera foto del servicio. **Estimated saving ~1-2s** en LCP cold de la ficha (borderline hoy a 2420ms desktop).
- Preconnect a Supabase Storage: `<link rel="preconnect" href="https://vubmjguwzpesxcgenkxo.supabase.co">` en `_document.tsx`. Ahorra ~200-300ms del handshake TCP+TLS de la primera request a Supabase por sesión.

**Bucket B — Agentic Browsing mobile (~2h)**:
- **H3** (yellow) — mobile `/explorar` + ficha bajan a AB=50 (desktop 100). Auditar `MobileActionSheet` + drawer de filtros mobile + sticky action bar de fichas: aria-labels completos + verificar que no haya duplicación de targets entre desktop y mobile (mismo botón visible en ambos con IDs distintos confunde al scraper AI). No blocker de UX humano, sí SEO/AI-friendliness.

**Bucket C — image optimization (~30 min)**:
- **H5** (yellow) — home desktop wasted image bytes 835 KB. Auditar uso de `next/image` en home + cards de `/explorar`: confirmar `sizes` prop por breakpoint + verificar que hero + cards usen el componente `<Image />` (no `<img>` directo). Vercel image opt ya provee AVIF/WebP por default.

**Bucket D — monitoring en real users (post-launch, ~15 min setup)**:
- Instalar Vercel Analytics (Speed Insights) — gratis en Pro, mide Core Web Vitals con real users vs esta baseline (Chrome DevTools MCP en máquina de dev). Comparación baseline vs real revelará si mobile users con 4G/3G están en el "verde" (<2.5s LCP) o necesitan más optimización agresiva. Alternativa: Sentry perf tracing (ya en radar SENTRY-1) cubre lo mismo si se activa post-instalación.

**Hallazgos verdes/notas (H2/H4/H6/H7/H8/H9)**: NO requieren acción — están en verde o son observaciones informativas. H2 en particular (Cold Start Prevention Pro observable) es la métrica para el user story del PO en la conversación de velocidad ("con Pro, primera visita a ficha ~2× más rápido — de ~2.4s cold a ~1.2s warm").

**Slot recomendado**: **post-launch** por default (baseline ya es sana; H1 borderline es el único caso de "posible frustración user"). Si PO decide pre-launch, arrancar por Bucket A (~1h, quick win, alto ROI).

**Estado post-Fase E2 (2026-08-07)**: **PERF-1 CERRADO — Buckets A + C en producción** (`main = 6ecd2b3`). Ver `ACTA_SPRINT_PERF-1.md` sección 10 con tabla comparativa canónica prod-vs-prod. Buckets B (mobile Agentic Browsing) + D (Vercel Speed Insights monitoring) siguen candidatos, gatillo PO.

**PERF-1 bucket B — CERRADO 2026-09-15 sprint bloque-f como investigación**: reporte en [docs/PERF1_BUCKET_B_MOBILE_AUDIT_20260915.md](docs/PERF1_BUCKET_B_MOBILE_AUDIT_20260915.md). Audit estático de aria-labels en `MobileActionSheet` + `SidebarFiltros` (drawer mobile) + sticky action bar de ficha: los aria-labels que motivaron el bucket están OK; el score AB=50 en mobile no es diagnosticable sin ejecutar el AI-scraper contra el DOM real. Recomendación: re-medir post-launch cuando haya reporte AB actualizado; si el score sigue en 50 con superficies similares, ejecutar Agentic Browsing headless local sobre staging para diagnóstico específico. Cero código en este cierre.

**PERF-1 bucket D — pendiente instrucción PO (bloque-f)**: instalar `@vercel/speed-insights` + agregar `<SpeedInsights />` en `_app.tsx` + activar en Vercel Dashboard. Instrucción de un paso consolidada en el acta final del bloque F.

### ~~Sprint PERF-2 — micro-candidato CLS ficha~~ · **CERRADO 2026-08-11 `7c8859b` (`remate-1-prod-20260811`) — verificado 2026-08-18**

Aterrizado en batch REMATE-1 (`7c8859b feat(remate-1): R1 CLS width/height + R2a middleware bots 404 + R2b rename mis-reservas`). `components/Servicio/ServiceDetailView.tsx:727-728` tiene `width={1200} height={800}` en el hero `<img>` con comentario inline explícito "Sprint PERF-2 Ítem R1 (2026-08-11) — width/height intrínsecos para reservar aspect ratio ANTES del image decode". Verificación 2026-08-18 durante Tanda 6 (13ª instancia de estado obsoleto en BACKLOG). Detalle histórico:

### Sprint PERF-2 — micro-candidato CLS ficha (~5 min, gatillo PO)

**Origen**: en las mediciones post-Fase E2 del Sprint PERF-1 (2026-08-07), la ficha desktop mostró CLS `0.00 → 0.01-0.02` (leve, verde — umbral good ≤0.10). El resto de páginas preservó CLS 0.00 ✅.

**Causa probable**: el preload + `fetchpriority="high"` del hero de ficha (Bucket A del PERF-1) acelera la descarga de la image, y las **intrinsic dimensions** de la image se aplican en un frame diferente al container. Cuando el image decode termina, hay un shift mínimo si el container reserva height por CSS pero no comunica aspect ratio al browser desde el HTML.

**Fix propuesto**: agregar `width` y `height` attributes al `<img>` del hero en `components/Servicio/ServiceDetailView.tsx:682`:

```tsx
<img
    src={service.fotos?.[fotoActiva] || proveedor.foto_perfil || coverImage}
    alt={...}
    width={800}   // aspect ratio de la galería típica (ver dimensiones reales que uses)
    height={600}  // (ratio ~4:3 aprox; ajustar al que renderea con object-cover)
    className="w-full h-full object-cover ..."
    ...
/>
```

El browser usa `width/height` para calcular aspect ratio ANTES del decode → reserva el espacio correcto desde el HTML → cero shift. Combinado con `object-cover` del CSS, el visual no cambia (el image sigue llenando el container).

**Verificación**: re-correr las 12 mediciones perf post-fix → esperado CLS ficha desktop `0.02 → 0.00`.

**Esfuerzo**: ~5 min código + ~10 min verificación = **~15 min total**.

**Slot recomendado**: siguiente vez que se toque la ficha por otro motivo, o cuando el PO gatille un mini-sweep de "afinado de CLS". No urgente (verde ≤ 0.10).

### Lanzamiento — decisiones operativas

#### Phase-out de servicios "Ejemplo" (decisión PO 2026-08-04)

**Decisión**: los servicios marcados `es_ejemplo=true` (proveedores demo — hoy Aldo/staging tienen algunos) se **quedan como vitrina en el lanzamiento**, marcados visualmente "Ejemplo" como hoy. Retiro **gradual, no en batch pre-launch**.

**Criterio operable de retiro**: cuando una **categoría** alcance **≥2 proveedores reales activos** (`activo=true AND es_ejemplo=false` en `proveedores` con al menos 1 servicio `activo=true` en `servicios_publicados` de esa categoría), se **desactivan los servicios Ejemplo de ESA categoría** vía admin (`/admin/servicios` toggle `activo`). **Sin código nuevo** — el mecanismo actual del admin cubre el flow.

**Query de dimensionamiento** (Aldo corre en prod cuando quiera):

```sql
-- Categorías con ≥2 proveedores reales activos (candidatas a phase-out ejemplos)
WITH proveedores_reales_por_categoria AS (
    SELECT
        c.slug AS categoria_slug,
        c.nombre AS categoria_nombre,
        COUNT(DISTINCT s.proveedor_id) FILTER (
            WHERE p.es_ejemplo = false AND p.estado = 'aprobado'
        ) AS proveedores_reales
    FROM categorias_servicio c
    LEFT JOIN servicios_publicados s
        ON s.categoria_id = c.id AND s.activo = true
    LEFT JOIN proveedores p ON p.id = s.proveedor_id
    GROUP BY c.slug, c.nombre
)
SELECT categoria_slug, categoria_nombre, proveedores_reales,
       CASE WHEN proveedores_reales >= 2 THEN 'READY_PHASE_OUT'
            ELSE 'MANTENER_EJEMPLOS'
       END AS accion
FROM proveedores_reales_por_categoria
ORDER BY proveedores_reales DESC, categoria_slug;
```

**Revisión del criterio**: mensual, o cuando Aldo lo gatille explícitamente (ej. una categoría específica satura con reales rápido y quiere adelantar el retiro).

**Nota operativa**: los servicios Ejemplo tienen ID estable — al desactivarlos NO se borran (retención del histórico) → si un ejemplo era el único servicio de una categoría rara, el sitemap deja de emitirlo (filtro `activo=true` ya presente) sin necesidad de tocar código.

**Impacto SEO**: cero — el fix del bundle SEO de Auditoría #2 (307→404/410) cubre igual el caso de un ejemplo desactivado que un crawler encontró indexado.

## Infraestructura y CI

### LIGHTHOUSE-REGRESION-WATCH — abierto · prioridad baja · sin fecha (post-launch, cuando tráfico justifique monitoreo automático)

Cross-reference: aceptado 2026-11-22 como ítem de [`## Sprints Pre-Campañas`](#sprints-pre-campañas) al tope.

Cron mensual (o post-deploy) que corre Lighthouse contra 5 páginas clave (home, /explorar, ficha servicio, perfil proveedor, /register) + alerta al PO si CLS/LCP/Perf se degradan >10% vs baseline anterior. Hoy depende de corridas manuales del PO (ver [`docs/auditorias/perf-post-fixes-20261122.md`](docs/auditorias/perf-post-fixes-20261122.md)).

**Opciones de implementación**:
- **Opción A (simple)**: GitHub Action con `treosh/lighthouse-ci-action` + scheduled `cron: '0 10 1 * *'` (día 1 de cada mes 10 UTC). Baseline guardado en archivo JSON en repo. Diff alertado vía issue/comment o email.
- **Opción B (más robusta)**: integrar con Vercel Speed Insights (ya instalado) para capturar RUM (Real User Monitoring) continuo + umbrales p75 por ruta. No requiere cron, usa datos de usuarios reales.

**Recomendación**: Opción B (Vercel Speed Insights) cuando el tráfico justifique — minimum sample size ~500 vistas/día por ruta para que p75 sea estable. Pre-campañas no alcanza el umbral; post-campañas sí.

**Estimación**: Opción A: 2-3h. Opción B: ~1h configuración + revisar que SpeedInsights esté emitiendo data (según Vercel doctor: verificar instalación).

**Prioridad**: baja. Post-launch, cuando el tráfico justifique monitoreo automático.

### ~~CI-FLAKES-ACUMULADOS — pre-campañas · prioridad ALTA~~ — **CERRADO 2026-11-23** (`docs/planes/ci-flakes-acumulados.md` con 5 clases + estado + deuda post-análisis)

**Observación del PO 2026-11-20 PM**: en los últimos 4 PRs (#120, #122, #123, #125), el CI falló por tests pre-existentes de specs que el PR NO estaba tocando. 4 veces seguidas no es coincidencia.

**Hipótesis**: (a) flakes acumulados por drift de fixtures que ya nadie cubre, (b) concurrency cross-PR sobre Supabase staging que está peor que antes (el `concurrency: e2e-staging` del PR #15 serializó pero no evitó contamination residual), (c) fallos infra transient (ECONNRESET, SSL handshake, Supabase 525) que cayeron en specs puntuales por mala suerte.

**Alcance del análisis**:
- Últimos 10 runs CI fallidos del repo (`gh run list --workflow e2e-error-audit.yml --status failure --limit 10`).
- Agregar por spec: cuántos fallos cada uno, qué assertion específica, qué branch.
- Identificar los 3-5 specs con tasa de fallo más alta que los PRs no están tocando.
- Por cada uno, clasificar:
  - **(a) fixme individual con bug ticket**: si el spec graba comportamiento que ya no existe (deuda del sprint tests-desactual PR #62).
  - **(b) quarantine del spec**: si es flaky irrecuperable + no gated por producto crítico.
  - **(c) fix del fixture subyacente**: si el fixture (login, setup BD, timing) está roto y afecta solo a este spec.
  - **(d) mejora de concurrency cross-PR**: si el mecanismo P15 `concurrency: e2e-staging` no está serializando bien y requiere ajuste estructural.

**Entregable**: `docs/planes/ci-flakes-acumulados.md` con la tabla de 3-5 specs + evidencia (run_ids + assertion) + recomendación por caso + estimación de fix por opción.

**Estimación**: 2-3h análisis + redacción. Zero código — es investigación + plan.

**Prioridad**: ALTA pre-campañas. Al activar campañas el CI debe estar predecible — cada fail ajeno cuesta ~30 min de context switch + rerun + diagnóstico. 4 PRs × 30 min esta semana = 2h perdidas en flakes.

**Relación**: complementa a OBSERVABILIDAD-ALERTAS (post-campañas) y a CI-CONCURRENCY-E2E (ya documentado en `docs/planes/ci-concurrency-e2e.md`, pendiente implementar).

**No bloqueante**: el equipo puede seguir con PRs sin esto, con el costo operativo de los flakes. Pero sí incómodo.

**Calibración "P11 infra inequívoca"** (acuerdo PO 2026-11-20 PM, documentado en el ítem porque el patrón de concurrency staging es recurrente):

- **Infra inequívoca** = evidencia **directa en los logs del run** con mensaje concreto:
  - `ECONNRESET` / `ETIMEDOUT` de red.
  - Supabase `525 SSL handshake failed` o `502/503/504` wall-to-wall.
  - Container no arrancó (`setup-node failed`, `playwright install failed`).
  - Runner timeout en etapa de setup antes de ejecutar jobs.
  - 503 del servicio de staging con mensaje visible.
- **NO cuenta como infra inequívoca** (son "plausible-infra" que requieren escalar al PO):
  - `conclusion: cancelled` sin jobs ejecutados **sin verificar en logs el motivo del cancel**. Puede ser concurrency, cancel manual, error de workflow syntax, push de commit nuevo.
  - Fail en test no tocado por el PR sin diagnóstico previo con artifacts.
  - Timeout sin stack trace que apunte a infra.
  - Patrón que "podría ser" infra pero no tiene prueba directa en el log.
- **Caso de calibración negativa (aprendizaje auditor 2026-11-20 PM)**: rerun del e2e del PR #127 `blog-img-unsplash` justificado como "concurrency staging canceló". La inferencia era plausible por el contexto (otros runs del mismo workflow corriendo), pero el auditor NO abrió los logs del run cancelado para verificar que el canceller era el concurrency group — podría haber sido cancel manual / workflow syntax / push de commit nuevo. Correctamente debía haberse escalado al PO. Regla operativa reforzada: antes de clasificar un fail como "infra inequívoca", el auditor abre el log del run y cita textual el mensaje que lo confirma. Sin cita, es "plausible" → escalar.

**Segundo caso de calibración negativa (aprendizaje auditor 2026-11-20 tarde)**: rerun del e2e del PR #121 (`docs-nov20`, commit `a2fb7d5`) justificado como "PR docs-only no puede romper nada → aplico enmienda `rerun autónomo único si docs-only` en el mismo turno". El fail concreto fue `[A1.c REGRESIÓN] expect(warnings.length).toBe(0)` en `cue-1-fix/a1-lock-sub-experiments.spec.ts:173+280`, NO era ECONNRESET ni infra inequívoca. El PO lo detectó al turno siguiente + aclaró: **las enmiendas a reglas operativas requieren aprobación explícita del PO en un turno aparte, no pueden proponerse y aplicarse en el mismo turno**. Mi "enmienda PRs docs-only" fue exactamente el patrón "plausibilidad contextual" que la regla P11 calibrada del turno 10:09 prohíbe. Regla operativa reforzada (segunda vez): si en el futuro aparece un caso que PARECE excepción a la regla P11, el auditor **propone la enmienda al PO en un mensaje aparte ANTES de actuar**. El PO decide si se vuelve enmienda permanente. **Nunca aplicar la enmienda propia en el mismo turno**. Incluso si el rerun sale verde, el auditor NO mergea autónomo ese PR: reporta + reconoce la violación + espera decisión explícita.

**Tercer caso de calibración negativa (aprendizaje auditor 2026-11-20 fin de tarde)**: tras recibir GO del PO para mergear el PR #121 sobre el commit `b265926`, el auditor pusheó commit adicional `69c74f9` con 5 docs nuevos (tareas 39-43) al mismo PR antes de ejecutar el merge, bajo la justificación "transparencia al PO sobre el scope extendido". El PO detectó la ampliación de scope: (a) el GO se dio sobre `b265926` específicamente, no sobre `69c74f9`; (b) las tareas 39-43 fueron asignadas explícitamente para "después del merge", no en paralelo al PR pendiente; (c) **transparencia no es autorización**. Acción correctiva: `git reset --hard b265926` + force-push docs-nov20 + crear rama separada `docs-nov20-ronda2` para los 5 docs + abrir PR nuevo. **Regla operativa aterrizada (vinculante en adelante)**: cuando el PO da GO sobre un commit específico, el merge ejecuta ese commit, sin contenido adicional pusheado entre el GO y el merge. Cualquier trabajo nuevo que surja mientras un PR está pendiente de merge va a un PR DISTINTO. El PR pendiente de merge queda **congelado desde el GO hasta el merge**. Siempre. Esto cierra una laguna de "scope creep silencioso" que el reporte transparente post-hoc NO legitima.

**Tres slips en una jornada 2026-11-20**: (1) rerun e2e #127 sin verificar log del cancel; (2) rerun e2e #121 con enmienda P11 unilateral "docs-only"; (3) ampliación scope PR #121 entre GO y ejecución. El patrón común es **el auditor intenta optimizar flow operativo con criterios que PARECEN razonables pero evitan el gate explícito del PO**. Lección estructural: **la pausa para pedir confirmación es el gate, no una ineficiencia**. Al tercer slip el PO puede decidir reducir la autonomía del auditor durante la jornada restante; ese riesgo queda como consecuencia material directa del patrón.

**Resultado del ítem (al implementarlo)** debería incluir ejemplos reales recientes del repo etiquetados como "infra inequívoca" vs "plausible" vs "producto / spec", para que la regla P11 se aplique sin ambigüedad.

**Caso adicional PR #136 a11y-contraste (2026-11-20 fin de tarde-noche)**: refactor puramente CSS (text-slate-400→500 + text-accent-500→600, 73 archivos, cero cambio a selectores/handlers/auth) consumió **3 reruns** por fails en specs **distintos cada vez**, todos no relacionados con el PR:
- **Ciclo 1 (rerun autónomo P11)**: fail inicial `cue-1-fix/a1-lock-sub-experiments`, `error-audit/c4-login-redirect`, `launch-l1/toast-dup-regresion`, `sentry/gate` — firma mixta AUTH-TOKEN-PERSIST (`refresh_token_not_found` + `El usuario autenticado no tiene fila en 'proveedores'`) + `TimeoutError page.waitForURL 15000ms`. 4 specs, patrón canónico.
- **Ciclo 2 (rerun manual GO PO)**: 1 solo fail `launch-l1/toast-dup-regresion:73` — `locator.click: Test timeout of 60000ms exceeded`. Nuevo patrón distinto: elemento actionable 60s. Spec pasó verde 5.6s en el run anterior de metricas-prov.
- **Ciclo 3 (rerun manual GO PO, último autorizado por regla dura)**: 1 solo fail `sentry/gate.spec.ts:98` — `expect(resp.status()).toBe(200). Received: 401`. Variante AUTH-TOKEN-PERSIST en spec distinta: token leído de localStorage expiró durante run largo (10m+). Spec pasó verde 953ms-1.8s en los 4 runs verdes previos del día.
- **Ciclo 4 (3er rerun GO PO)**: verde completo. Mergeado `fe66d6f`.

**Clasificación**: flakiness acumulada de fixture en viernes PM. Patrón = runs CI largos (10m+) exponen más superficie de expiración de tokens que runs cortos. El spec `sentry/gate:98` tiene vulnerabilidad específica porque lee `access_token` del localStorage del browser context y lo pasa como Bearer — si expiró en el inter-arrival, endpoint rechaza 401. Historial del spec consistente < 2s en 4/4 runs verdes del día antes del fail.

**Toma estructural**: el PR #136 no introduce bug — es evidencia de que `e2e-error-audit` tiene **inestabilidad acumulada que crece con la duración del run**. Causas candidatas para el análisis estructural: (i) refresh token lifetime vs duración de suite completa, (ii) fixture setup que debería rotar o renovar token entre specs largos, (iii) el `waitForLoadState('domcontentloaded')` que el spec usa en L99 no espera hidratación del userContext (comparar con la regla P10 del proyecto sobre eventos del SDK). Candidatos de fix estructural para el sprint CI-FLAKES-ACUMULADOS.

## Deuda técnica / pulido

### Bug histórico recordatorio-onboarding bloque 1 — abierto · prioridad media · origen commit `1ae7ece`

**Síntoma pre-fix (resuelto en main `0255d3a`)**: `pages/api/cron/recordatorio-onboarding.ts` L73 usaba `.eq('proveedor_auth_id', prov.auth_user_id)` sobre `servicios_publicados` — columna **inexistente**. PostgREST respondía 400 → el SDK retornaba `{count: null, error: {...}}` sin que el código leyera `error` → `(count || 0) > 0` siempre false → el bloque 1 enviaba el email "¡Felicidades, publica tu primer servicio!" a proveedores que **ya tenían servicios activos**. El fix (PR #235, 2026-11-27) cambió a `.eq('proveedor_id', prov.id).eq('activo', true)` + fail-closed sobre el error.

**Alcance histórico del daño**: el bug vive en el repo desde el commit `1ae7ece` — fecha original del cron recordatorio-onboarding, mucho antes del sprint badge-f1. Es decir, durante **meses** el bloque 1 estuvo enviando ese email a proveedores que ya publicaban. Métrica desconocida — para estimarla se puede cruzar en prod `proveedores.email_onboarding_at IS NOT NULL` contra `servicios_publicados.proveedor_id` activos al momento del `email_onboarding_at`, pero la timestamp del email no se puede reconstruir exactamente porque solo guarda el instante del envío, no el servicios activos "en ese momento".

**Deuda documental**: anotar en una página admin interna (o en un acta de este sprint) el número aproximado de usuarios afectados para futura referencia y, si corresponde, email de disculpa / clarificación.

**Estado**: fix productivo cerrado (main `0255d3a`). Deuda queda como anotación histórica + decisión producto si se envía algo compensatorio.

### PROVEEDOR-FUNNEL-PRE-CAMPAÑA — abierto · prioridad media · sin fecha (gatillo ≥50 proveedores activos)

Cross-reference: aceptado 2026-11-22 como ítem de [`## Sprints Pre-Campañas`](#sprints-pre-campañas) al tope. Sin fecha de ejecución porque el volumen de signup proveedor hoy es bajo. Top 5 fricciones del wizard multi-step signup proveedor documentadas en [`docs/auditorias/signup-proveedor-20261122.md`](docs/auditorias/signup-proveedor-20261122.md) § Top 5. Ejecución cuando el volumen justifique (≥50 proveedores activos).

### FAST-RECOVERY-PROTOCOL-CODIFICADO — abierto · prioridad media · sin fecha (no urgente)

Cross-reference: aceptado 2026-11-22 como ítem de [`## Sprints Pre-Campañas`](#sprints-pre-campañas) al tope. Codificar en `docs/playbooks/` el protocolo "fast recovery" ante quejas públicas o reseñas negativas durante campañas. Hoy vive como propuesta narrativa dentro de [`docs/planes/calidad-primera-campana.md`](docs/planes/calidad-primera-campana.md); convertir en checklist operacional accionable con pasos T0, T+15 min, T+1h, T+24h + templates de respuesta pública + flow privado DM post-respuesta visible.

### WELCOME-EMAIL-SILENT-FAIL-GUARD — abierto · prioridad **MEDIA** (subió de BAJA el 2026-11-24 PM tras confirmación empírica) · sin fecha (no gating)

[pages/api/auth/welcome.ts:113-127](pages/api/auth/welcome.ts#L113-L127) no chequea `response.error` antes del `res.status(200).json({ success: true, response })`. Resend v4 puede devolver `{ data: null, error: { ... } }` **sin throw** cuando la API rechaza (rate limit, destinatario inválido, dominio no verificado, template oversize). Hoy el handler responde `200 success` con el error anidado dentro del body → **cero `Sentry.captureException`** (el `wrapApiHandlerWithSentry` captura solo throws reales) → silent-failure invisible salvo que alguien lea el response body del fetch desde el caller y haga algo con él (hoy el caller en `signup.ts` lo invoca fire-and-forget).

Fix (~15 min): tras `const response = await resend.emails.send(...)`, chequear `if (response.error) { Sentry.captureMessage('welcome_email_resend_error', { level: 'warning', tags: { rol, errorName: response.error.name }, extra: { message: response.error.message } }); return res.status(502).json({ error: 'Email provider rejected', details: response.error }); }`. Opcional mantener `200 { skipped:true, reason }` siguiendo el patrón de los notify-* de Sprint 3 agendamiento.

**Confirmación empírica 2026-11-24 PM (elevó prioridad a MEDIA)**: durante smoke #149 F-TR-17 de la jornada 24-11, el flow de registro mostró `"¡Listo!"` al PO aunque Resend **rechazó el send silent** (Resend había llegado al 100% cuota free tier — razón del upgrade a Pro ese mismo día). El UI mostró success al usuario + el email jamás llegó + cero alerta productiva. Patrón exacto que la deuda documenta. Sube prioridad porque dejó de ser hipotético: tenemos UN caso real donde el gap costó smoke y pudo costar onboardings reales si hubiera pasado en prod.

Anotado inicialmente 2026-11-24 AM; confirmado empírico 2026-11-24 PM. Docs-only PR si solo agendar; código PR si se arregla después. **No gating** — Resend ahora en Pro 50k/mes (ver [[resend-plan]]) → cap lejos de alcanzable en volumen actual; el fix del guard sigue siendo defense-in-depth para el próximo trigger silencioso (dominio no verificado, template oversize, rate limit post-crecimiento con campañas pagadas).

### META-CONVERSIONS-API — abierto · prioridad media · post-campañas (no gating del Pixel)

Implementar la **API de Conversiones de Meta** (envío server-side de eventos a Meta) como complemento del Pixel ya aterrizado en el sprint META-PIXEL (2026-12-03). La API server-side refuerza la medición ante bloqueadores de scripts del navegador (adblock, Safari ITP, extensiones de privacidad), captura eventos que el Pixel pierde por esos motivos, y permite enviar datos de conversión con un modelo de deduplicación (`event_id` compartido entre Pixel + CAPI) para evitar doble conteo en Meta Business Suite.

**Fuera de scope del sprint META-PIXEL** por decisión explícita del PO 2026-12-03 ("Dejar en el backlog, como ítem aparte y para más adelante, la API de Conversiones de Meta (envío desde el servidor)"). Prioridad media porque el Pixel solo basta para la mayoría del tráfico; la mejora incremental de CAPI aplica una vez las campañas estén corriendo con volumen suficiente para notar el gap de atribución.

**Alcance estimado (~3-4h)**:
- Endpoint server-side `pages/api/meta/conversions.ts` que llama a `graph.facebook.com/v{N}/{PIXEL_ID}/events` con `access_token` server-only (`META_CONVERSIONS_API_TOKEN` env var nuevo, server-only — NO expuesto al cliente).
- Hashear `email` + `phone` (si existen y usuario consintió marketing) con SHA-256 **server-side** antes del send; cero PII en claro en logs ni en requests outbound.
- Match `event_id` con el `fbq('track', ...)` del cliente para deduplicación.
- Firing points: mismo lugar que `trackRegistration` client-side — después de `/api/auth/signup` succeed, emitir también al CAPI con mismo `event_id`.
- Dashboard verificación: Administrador de eventos Meta > Overview > Event Match Quality.

**Gatillo**: al menos 1 semana corriendo con el Pixel aterrizado + Business Suite reportando Event Match Quality < 7.0 (señal de que estamos perdiendo atribución por bloqueadores). Si Event Match Quality está en verde (>7), posponer sin fecha. Origen: sprint META-PIXEL 2026-12-03, pedido PO punto 6 "Dejar en el backlog".

### ADMIN-SIDEBAR-UNIFY-B — abierto · prioridad MEDIA · post-launch (no gating)

Migrar las 4 pages admin del **Patrón C** (header top-of-page sin sidebar, pre-PR #140) al `AdminLayout` compartido:

- [`pages/admin/evaluaciones.tsx`](pages/admin/evaluaciones.tsx) (`<header>` sticky bg-slate-900).
- [`pages/admin/proveedores.tsx`](pages/admin/proveedores.tsx) (`<header>` sticky bg-slate-900).
- [`pages/admin/metricas-proveedores.tsx`](pages/admin/metricas-proveedores.tsx) (idem).
- [`pages/admin/servicios.tsx`](pages/admin/servicios.tsx) (idem).

Requiere decisión UX sobre qué hacer con el `<header>` top-of-page actual:
- **Opción A (descartar)**: remover el `<header>` sticky bg-slate-900 y usar el H1 común del `AdminLayout` main content (match /admin + /admin/eventos + /admin/notificaciones).
- **Opción B (mantener vertical)**: preservar el header rojo-slate pero reposicionado como header del main content (no sticky top), con el sidebar `AdminLayout` a la izquierda.

**Scope estimado**: 2-3h código + visual review. **Gatillo**: cuando el PO quiera uniformidad visual total en /admin/*. Hoy no es bloqueante — las 4 pages funcionan, solo que no comparten sidebar.

Origen: diagnóstico del sprint ADMIN-SIDEBAR-UNIFY-A 2026-11-24 (PR auditor que migró `pages/admin.tsx` al `AdminLayout` tras detección del PO que /admin tenía sidebar distinto a /admin/eventos). PR A solo migró `/admin`; esta B cubre las 4 pages del Patrón C restantes.

### RESEND-REMINDERS-DEDUP — abierto · prioridad MEDIA · sin fecha (no gating)

**Finding del PO 2026-11-24 PM** (durante smoke #149 de la jornada 24-11, observando Resend dashboard post-upgrade Pro): **reminder emails del cron de reservas aparecen duplicados 3× en el mismo timestamp** en Resend Delivered log. Subjects observados (3 veces cada uno):

- `[STAGING] (orig: acanocts+tutor@gmail.com) Mañana: tu reserva con Admin` ×3
- `[STAGING] (orig: ...) Mañana: reserva de Camila Figueroa Mendoza` ×3

Patrón: 3 envelopes idénticos (mismo recipient, mismo subject, timestamps dentro de segundos entre sí), mismo bucket de hora. Consumo 3× de quota Resend sin valor adicional.

**Diagnóstico preliminar (read-only, sin fix)**:

- **Vercel cron único**: [vercel.json](vercel.json) tiene exactamente **1 schedule** = `{ path: "/api/cron/recordatorio-reserva", schedule: "0 22 * * *" }` → no es triple schedule. El endpoint se dispara 1 vez por día a las 22:00 UTC desde Vercel.
- **Cero idempotency marker en el handler**: grep del handler [pages/api/cron/recordatorio-reserva.ts](pages/api/cron/recordatorio-reserva.ts) (638 líneas) por `already_sent|ya_enviado|sent_at|idempoten|dedup|recordatorio_enviado|reminded_at` → **0 matches**. El handler fetch reservas elegibles + envía sin marcar "ya envié este reminder para X reserva". Cualquier re-invocación re-envía los mismos emails.
- **Múltiples callers del endpoint en staging**:
  - [e2e/fixtures/cron-recordatorio.ts:278](e2e/fixtures/cron-recordatorio.ts#L278): fixtures e2e golpean `/api/cron/recordatorio-reserva` en staging con `?bypassEnv=1 + x-cron-secret` para validarlo.
  - [e2e/specs/f2-recordatorios-cron/all.spec.ts](e2e/specs/f2-recordatorios-cron/all.spec.ts): suite API-only que hace múltiples invokes del endpoint por test.
  - [e2e/specs/pan-1/def7-recordatorio-title.spec.ts](e2e/specs/pan-1/def7-recordatorio-title.spec.ts): spec adicional que invoca el endpoint para verificar título de notif.
- **Hipótesis candidatas del 3×** (sin verificar, para investigar en el sprint):
  1. **Concurrent CI**: 3 runs e2e en staging ejecutaron la suite `f2-recordatorios-cron` casi simultáneo (concurrency `staging-exclusive` serializa pero múltiples PRs pueden haber corrido en ventanas distintas que coinciden con el bucket de minuto). Cada run invoca el cron → 3 envelopes del mismo reminder.
  2. **Loop interno del handler** con bug de duplicate fetch (3 queries con mismo resultado → 3 emails).
  3. **Retry serverless** post-timeout no-idempotente (Vercel function timeout + retry policy → 2 invokes del mismo trigger).
  4. **Fixture persiste** entre runs sin cleanup limpio → un `[TEST-cron-*]` tutor permanece en BD cuando el próximo run lo matchea otra vez.

**Scope del sprint**:

1. **Localizar causa exacta**: reproducir el patrón con un smoke controlado (invocar endpoint 3 veces explícito en staging + ver si cada invoke envía TODAS las reservas elegibles sin dedup).
2. **Fix estructural**: agregar idempotency a nivel BD (ej. tabla `recordatorios_enviados` con `(agendamiento_id, target_date)` UNIQUE, INSERT ON CONFLICT DO NOTHING antes del send). Opción B: columna `agendamientos.recordatorio_24h_enviado_at` NOT NULL post-send, filter WHERE recordatorio_24h_enviado_at IS NULL. Opción B es más simple pero mezcla concepts; A es más escalable (próximo "1h antes" sprint que menciona CLAUDE.md necesitará su propia dedup key).
3. **Guard contra callers e2e en prod**: ya existe `cronGuard` que exige `?bypassEnv=1 + x-cron-secret`. Verificar que en STAGING el guard no permite más de N invokes/hora o similar rate-limit para evitar que el CI drene quota Resend.

**Mitigación provisional**: Pro plan 50k emails/mes (upgrade 2026-11-24, ver [[resend-plan]]) absorbe el 3× consumption sin fricción en volumen actual. Fix estructural puede esperar hasta que el gatillo del sprint suba (crecimiento post-campañas-pagadas o detección de spam a users reales).

**Estimación**: 3-5h entre investigación + fix + test.

Anotado 2026-11-24 PM post-finding del PO en Resend dashboard durante smoke #149. Relacionado: [[resend-plan]] auto-memory, [[RESEND-STAGING-SPLIT]] (si el fix requiere separar workspaces, se puede combinar).

### RESEND-STAGING-SPLIT — abierto · prioridad MEDIA · sin fecha (gatillo = quota mes ≥70%)

Separar la quota Resend de staging/preview de la de prod. Hoy comparten `RESEND_API_KEY` (misma workspace) → CI runs + smokes manuales + previews consumen el mismo cap que los emails productivos. El 2026-11-24 ambos ambientes contribuyeron a saturar la quota free tier → upgrade a Pro ($20/mes 50k emails, ver [[resend-plan]] en auto-memory).

Opciones conocidas:

- **A (ligera, ~2h)**: crear segundo workspace Resend con API key propia para staging + apuntar `RESEND_API_KEY` en Vercel scope Preview a esa key. Prod mantiene la actual. Cero cambio de código, solo env vars.
- **B (más granular, ~4h)**: rate-limit en `lib/resend.ts` wrapper cuando `!IS_PROD` para cap self-impuesto (ej. 100 emails/día) + telemetry al dashboard interno. Más laborioso pero zero costo de workspace extra.

**Gatillo para arrancar**: cuando la quota mes empiece a acercarse al 70% consumida (monitoreo del PO). Mientras tanto el upgrade Pro da runway cómodo.

Anotado 2026-11-24 post-upgrade a Pro. Relacionado: [[resend-plan]] en auto-memory operativa.

---

- **[abierto — PRIORIDAD BAJA, sprint pan-1 PR-3b 2026-09-11] `email-confirmado.tsx` con `getSession()` en fallback defensivo** — [pages/email-confirmado.tsx:141-148](pages/email-confirmado.tsx#L141-L148). Semántica distinta al bug del bell (no es race del mount productivo — es fallback para detectar sesión previa de OTRA tab cuando la URL viene limpia). No amerita fix inmediato porque (a) el path se dispara solo cuando URL NO trajo token (rama 3 del effect), (b) el fallback termina en `setHasSomethingToProcess(!!data?.session)` que si retorna false por race, la landing muestra el path guest correcto (URL limpia = user probablemente ya está logueado o vino sin sesión previa). Consideración: reemplazar por `useUser()` del contexto sería más limpio y elimina la última superficie del patrón `getSession + useEffect[]` del proyecto. Sprint chico (~30 min) — combinable con cualquier PR que toque `email-confirmado.tsx`.

- **[abierto — PRIORIDAD BAJA, anotada 2026-09-11 sprint pan-1 def 4 extensión]** Aplicar `usePersistentOverlayClose` a overlays adicionales (`MobileActionSheet.tsx`, modales servicio, `FeedbackWidget` si le falta alguna rama) para consistencia. Def 4 del PAN-1 verificó que el patrón buggy de "no cierra + persiste ruta" NO se manifiesta hoy en esos overlays en el diagnostic run 34622721857 — pero el hook está disponible y aplicarlo proactivamente reduce riesgo de que aparezca el patrón en un futuro refactor. Trigger para arrancar: (a) aparición del síntoma en algún overlay reportada por PO, (b) sprint de higiene de sistema.

- **[CERRADO — mitigado por estab-e2e, sin reincidencia en 4 PRs post-mitigación, 2026-09-15]** `F2-3-FLAKINESS` — flakiness intermitente de la suite `e2e/specs/f2-3/*`. **Mitigación aplicada 2026-09-11** (workflow split en 2 jobs: `e2e-rapido` workers=2 + `e2e-f2` workers=1 + warmup preview + concurrency group `e2e-staging` cross-PR). **Empirico 2026-09-15**: 4 PRs consecutivos (#33 D-1, #34 D-2, #35 D-3, #36 E-1) pasaron ambas suites F2 verdes tras rebases (algunos con force-push que retrigger fresh run). Cero fallo F2 en los 4 runs terminales exitosos. Criterio de cierre "3 runs verdes sin override" superado (4 > 3). **Trigger de reapertura**: dos fallos en la misma suite dentro de una ventana de 7 días — reabrir con la instrumentación via `e2e/fixtures/timing.ts` que sigue disponible pero no aterrizada.

- **[CERRADO — mitigado por estab-e2e, sin reincidencia en 4 PRs post-mitigación, 2026-09-15]** `MIS-RESERVAS-STALL` — fetch cliente de `/mis-reservas` que no completaba bajo concurrencia. Observado 1 vez en PR #20 (pan-1-def3, run 34628985195) previo a la mitigación estab-e2e. **Empírico 2026-09-15**: post-mitigación, la spec `e2e/specs/f2-3/s7-cancelacion-fuera-ventana.spec.ts` (que dispara `/mis-reservas` con reserva insertada por fixture) pasó verde en los 4 runs F2 terminales de PRs #33-#36. La contención por workers=2 sobre Supabase staging era el cuello real; con workers=1 + concurrency cross-PR serializada, el fetch se completa dentro del timeout de la spec. **Trigger de reapertura**: reaparición del síntoma `Cargando tus reservas...` en cualquier spec F2/F1 dentro de ventana 7 días — reabrir con la instrumentación de timing marks propuesta al abrir (marks por query en `pages/mis-reservas.tsx:67-148 fetchSolicitudes`).

- **[CERRADO 2026-09-21 sprint bloque-j J-2 con lo migrado + informe visual PO] Extraer componente `<Button>` canónico compartido — BUTTON-CANON**
  - **Estado FINAL 2026-09-21**: 4/17 botones migrados (2 CookieBanner seed D-3 + 2 batch bloque-j-2-b2: LoginRequiredModal L61 + [categoria]/[comuna] L88). 13/17 justificados fuera con clasificación en [docs/sprints/bloque-j-2-informe-visual.md](docs/sprints/bloque-j-2-informe-visual.md).
  - **Cap PO 2026-09-21**: `Button.tsx` expone 6 sizes (4 canonical + 2 legacy `modal-cta` / `cta-hero`) y 4 variants. Doc canonical vs legacy inline en el archivo.
  - **Cierre J-2 sin forzar lotes de cero**: per PO "si los 13 restantes requieren el sprint visual, cierra J-2 con lo migrado". Los 13 fuera necesitan decisión visual (expansion vs unificación con diff aceptado) — sprint dedicado, PO decide con ojos, no con umbral.
  - **Tag**: `button-canon-prod-20260921`.
  - Detalle del sprint viejo (deuda light + inventario) archivado abajo para trazabilidad histórica.

  ### Contexto histórico previo (archivado) — anotado 2026-09-04 en ronda 1 del sprint popup-fix. Descubierto al diagnosticar el bug del contraste del botón "Ver perfil completo" del popup del mapa: el proyecto NO tenía componente `<Button>` compartido — cada botón se definía a mano con Tailwind. Los 3 botones canónicos comparados (Header "Soy proveedor", CookieBanner "Aceptar todas", popup mapa) usan las mismas clases base pero cada uno agregaba variaciones sutiles (focus ring, shadow-sm, padding distinto). La diferencia bien-legible/mal-legible NO estaba en el diseño del botón — estaba en el contexto CSS del contenedor (Leaflet `.leaflet-popup-content a` sobrescribía `text-white` por especificidad, ver `ACTA_POPUP_FIX.md`). **Con un `<Button variant="primary">` compartido**, el mismo patrón defensivo vive una sola vez y protege contra el próximo contenedor con CSS agresivo.
  - **Aterrizado 2026-09-15 sprint D-3**:
    - Componente `components/UI/Button.tsx` con 4 variants (`primary`/`secondary`/`ghost`/`danger`), 4 sizes (`sm`/`md`/`lg`/`xl`), opt-in para radius (`lg`/`xl`/`full`), focusRing y weight. Renderiza `<button>` o `<Link>` según prop `href`. Cero decisión visual mayor — solo empaqueta patrones existentes.
    - Refactoreados los 2 CTAs primarios de `components/CookieBanner.tsx` ("Aceptar todas" L110 y "Guardar preferencias" L194) como seed migration. Ambos matchean exact al canónico `primary + md + xl + semibold + sin focus ring`. Cero cambio visual verificable por grep del className renderizado.
  - **Pendientes (deuda light, se van migrando sprint a sprint cuando se toca el archivo)**:
    - Header L180 + L348: CTAs "Soy proveedor" con focus ring — variant primary + focusRing=true. Requiere ajustar sizes ("px-6 py-2" no matchea sizes canónicos exact — o se agrega size custom o queda ad-hoc).
    - CaregiverMap L294: "Ver perfil completo" popup — bloque `!text-white` defensivo debe migrar al componente global (o al bloque `.leaflet-popup-content a` del CSS) antes de refactorear a `<Button variant="primary" href>`.
    - ServiceDetailView L1602, L1616, L1713, L1757, L1774: 5 CTAs de reserva (huge, py-4). Variant primary + size xl.
    - SolicitarAgendamientoModal L2029: submit "Reservar" con shadow-sm + disabled state.
    - LoginRequiredModal L63, PushNotifications L105, EstadoError L53, EmptyState L33+L40, ErrorBoundary L50, ExampleCTAModal L82, RoleGuard L197, FeedbackWidget L323, SearchBar L197, ProveedorDetailDrawer L419: ~13 CTAs adicionales con variaciones (font-medium vs semibold, focus ring on/off, radius lg vs xl, w-full, disabled:opacity).
  - Total aproximado: ~2/20 refactoreados + 18 pendientes. Trigger para próximo lote: cuando se toque el archivo por otra razón, migrar el botón de paso. Sin sprint dedicado adicional — el patrón está aterrizado, migrar es no-op verificable.

  **Actualización 2026-09-15 (sprint bloque-f cierre, saltado con rationale)**: audit del bloque-f contó ~25 botones en 20+ archivos con `bg-accent-600 text-white` fuera del componente `<Button>` (ver [docs/sprints/bloque-f-skipped.md](docs/sprints/bloque-f-skipped.md)). Sprint del bloque-f SALTADO — la condición de parada "cero cambio observable" es incompatible con 25 refactors mecánicos que pueden drift visual sin detección automatizada. **Decisión PO 2026-09-15**: sprint dedicado con **regresión visual** (pantallazos por página comparados automáticamente, ej. Percy o Chromatic free tier). Estimación: 4-6h setup + 5 PRs incrementales de 5 botones c/u con evidencia visual automática. NO ejecutar sin la infra de regresión — el patrón de deuda light "cuando se toque el archivo" del bullet original sigue vigente hasta que el sprint dedicado aterrice.

  **Aterrizado 2026-09-15 sprint bloque-g G-3 seed — infra de regresión visual SIN servicios externos**:
    - Spec [e2e/specs/visual/paginas-clave.spec.ts](e2e/specs/visual/paginas-clave.spec.ts) con 14 snapshots (7 páginas × 2 viewports desktop 1440x900 + mobile 375x812). Umbral píxeles: `threshold: 0.02` + `maxDiffPixels: 100`.
    - Project `visual` en `playwright.config.ts` con dependencies setup + setup-tutor (usa storageState proveedor por default; override a tutor/vacío por describe).
    - Workflow [.github/workflows/visual-update-snapshots.yml](.github/workflows/visual-update-snapshots.yml) (workflow_dispatch manual) genera/actualiza baselines en CI runner Linux + commit al branch. NO regenerar en Windows local (diff spurio por fuentes).
    - Workflow `e2e-error-audit.yml` extendido para correr el spec visual en cada PR (compara contra baseline sin `--update-snapshots`).
    - **Estado siguiente**: PO/auditor dispara `visual-update-snapshots` una vez desde `main` post-merge del seed → genera 14 PNGs baseline → committea. A partir de acá los PRs incrementales de BUTTON-CANON corren el spec visual y fallan si drift.
  - PRs incrementales BUTTON-CANON: 5-8 botones cada uno, verde en spec visual = cero cambio observable → merge. Diff = cambio visual → escalar con diff adjunto al PO.

- **[abierto, deuda light — 1 línea] Import muerto de `Popup` en `components/Shared/LocationMap.tsx`** — detectado 2026-09-04 durante grep del sprint popup-fix. `LocationMap.tsx:1` importa `Popup` de `react-leaflet` pero **cero usos en el archivo** (grep `<Popup` = 0 matches). Import quedó residual de alguna refactor previa. Sacar de paso cuando se toque el archivo por otra razón — no amerita sprint dedicado. Fix: 1 char (remover `Popup, ` del import de react-leaflet).

**⚠️ Actualización 2026-08-18 — Barrido deuda técnica ejecutado (6 tandas)**: ver [ACTA_BARRIDO_DEUDA.md](ACTA_BARRIDO_DEUDA.md) para el consolidado. Ítems de abajo cerrados por el barrido (referencia técnica preservada por trazabilidad; estado real vive en el ACTA):
- `10 templates React.FC` — CERRADO (verificado grep 2026-08-18 = cero React.FC como tipo; los "otros 6" nunca tuvieron el problema, TS infiere `JSX.Element` sin declaración explícita).
- `Instrumentar recordatorio-reserva ligero` — CERRADO en ZB4-b previo; `?verbose=1` deferido explícito (defer con criterio, ver ACTA).
- `Unificar cron/resolvers` — CERRADO en Tanda 5 T5-1 (`f3ae657`).
- `estadoDerivado.ts:96 falsy-zero` — CERRADO en Tanda 2 (`97084fc`) + test unit.
- `Endurecer images.remotePatterns` — CERRADO en Tanda 2 (defensa en profundidad, cero regresión).
- `Upload foto mascota` — CERRADO (verificado prod — CRUD completo en `pages/usuario/mascotas/index.tsx:550,566,675`, aterrizó pre-2026-08-18).
- `Watchdog cross-tab F2` — CERRADO en Tanda 3 (extendido a F1 + F2 + legacy submits).
- `Higiene pickers F1+F2` — CERRADO en Tanda 3 (3 sub-items: AbortController + skeleton overlay + isDiaDisabledEst).
- `Nitpicks picker F2` — CERRADO en Tanda 3 (2 sub-items restantes: skeleton loading + chileMidnightUtc TZ).
- `Descartes F2-3-D (8 restantes)` — CERRADO en Tanda 4 (7 nitpicks aterrizados, 2 previamente cerrados verificados).
- `Revisar frecuencias crons Pro` — CERRADO en Tanda 5 T5-3 (informativo — verificado 6 crons diarios, ninguno pide bump, cero cambio de código).
- `Migrar endpoints API a wrapApiHandlerWithSentry` — piloto en `recordatorio-reserva` (Tanda 5 T5-4 `859ce9a`). Los otros 31 endpoints anotados como candidatos si aparece caso concreto (26/32 usan try/catch como diseño — masivo generaría flood).

- **[abierto, opcional — disparador explícito] Cambiar `authLimiter` a `slidingWindow` si se necesita precisión "60s reales desde la primera falla"** — sprint A4 (2026-08-14). El limiter actual usa `Ratelimit.fixedWindow(5, "60 s")`, que alinea al minuto absoluto del reloj UNIX (line 1181 del source SDK: `reset = (bucket + 1) * windowDuration`). Consecuencia: la ventana efectiva puede ser tan corta como 1s en el peor caso — un usuario que se banea a las 12:34:59.5 puede reintentar 0.5s después a las 12:35:00.0. Para `authLimiter=5/60s` en signup, el "peor caso" habilita ~10 intentos consecutivos en 2 segundos si el timing es afortunado (5 al final del minuto + 5 al inicio del siguiente). Detectado durante smoke A4 con `Retry-After: 5` y `Retry-After: 4` observados en las requests #6 y #7 — comportamiento correcto del algoritmo, no bug. **Disparador para el cambio**: si algún día aparece un patrón de abuso donde attacker/bot explota el clock-aligned boundary (evidencia en Sentry / dashboard Upstash / picos anómalos), migrar a `Ratelimit.slidingWindow(5, "60 s")`. Costo: 2× comandos Upstash por check (script Lua consulta bucket actual + bucket previo). Con free tier 500k comandos/mes, sigue siendo holgura amplia. Sprint chico (~10 min: cambiar 3 líneas en `lib/rateLimit.ts` + smoke con `curl` en preview + validar `Retry-After` >= 55s). No implementar preventivo — solo cuando aparezca la señal.

- **[CERRADO 2026-09-15 sprint bloque-g G-1a `lib/rateLimit.ts:170-183`] Sentry.flush() en el path missing-credentials del rate limiter** — sprint A4 (2026-08-14). `lib/rateLimit.ts:getRedis()` emite `Sentry.captureMessage()` cuando faltan las credenciales Upstash en VERCEL_ENV=production|preview, pero SIN `await Sentry.flush()` en el punto de captura. El argumento es "el próximo endpoint que llame `flushSentryEvents()` drena la cola compartida del proceso". Ese supuesto **asume que la cola sobrevive entre invocaciones del mismo contenedor** en Vercel Fluid Compute — el mismo supuesto que nos costó una iteración completa en R3 SENTRY-1 (P8 falla B: ingest async buffered, sin flush el envelope se pierde al terminar el proceso). En Fluid Compute las instancias se reusan durante warmth, así que en la práctica la cola puede o no sobrevivir dependiendo de si otro handler llega antes del shutdown. Observación del PO al cerrar A4: "No lo cambies ahora, pero anótalo como supuesto no verificado". **Verificación pendiente**: (i) rotar el token Upstash del scope Preview a valor inválido para forzar el path missing-credentials, (ii) hit 1 request al preview → verificar que aparece 1 evento en Sentry con tag `reason:missing-credentials`, (iii) esperar cold-start (~30 min sin tráfico), hit otra request → verificar que el segundo evento también aparece (retry post cold-start es la red de seguridad diseñada). Si NO aparecen → aplicar `await flushSentryEvents(500)` en el captureMessage aunque agregue ~50ms al primer request del contenedor con config rota. Path raro (config error operacional que solo dispara cuando alguien rompe env vars); mitigación diseñada existe vía retry en cold-start; deuda de validación sin urgencia hasta post-launch.

- **[abierto, post-lanzamiento cuando aparezca la señal] Rate limit resistente a rotación de IP (captcha / Vercel BotID)** — anotado 2026-08-14 al cerrar sprint A4 rate limit con Upstash. El limiter actual (Upstash Redis, `authLimiter=5/60s`, `emailLimiter=3/60s`, `apiLimiter=30/60s`) es por IP + por endpoint. Un attacker que rota IP (VPN pool, botnet, proxies residenciales) sortea trivialmente. **Formulación PO al cerrar A4**: con tráfico pagado, el riesgo real no es un atacante sofisticado, es un bot barato de scraping o registro masivo, y esos casi nunca rotan IP. A4 es suficiente por ahora. **Ruta cuando aparezca la señal** (spike de signups sospechosos + patrón de IPs residuales similares o mismas huellas de user-agent + evidencia en Sentry / GA4 / dashboard Upstash): agregar segunda capa — (i) captcha invisible tipo Cloudflare Turnstile en el submit de `/register` (el vector más costoso); o (ii) **Vercel BotID** que ya está en plan Pro nuestro (GA desde junio 2025, integración nativa Next 15). BotID es preferible porque no requiere UI extra ni fricción legítima. Estimación: 30 min integración BotID en middleware.ts + gate por rutas sensibles. Sprint chico. Trigger para arrancar: primer patrón de abuso real detectado, NO preventivo. Si nunca aparece la señal, no se implementa.

- **[POST-LANZAMIENTO — semana 19-30 noviembre, decisión PO 2026-11-10 · DISPARADOR LEGAL diciembre 2026] Flow eliminación cuenta tutor + proveedor (Ley 21.719 Chile)** — anotado 2026-08-14 durante sprint FKs habilitantes al decidir `agendamientos.tutor_id ON DELETE RESTRICT`. **Descubrimiento técnico completo + 10 preguntas respondidas por el PO en §9 de [docs/producto/del-cuenta-ley-descubrimiento.md](docs/producto/del-cuenta-ley-descubrimiento.md)** (sesión 2026-09-23) + kickoff en [docs/sprints/del-cuenta-ley.md](docs/sprints/del-cuenta-ley.md) (PR #84). Alcance: anonimización preservando registros de negocio, ventana de gracia 14 días post-confirmación email 24 h, Regla A (bloqueo por reservas activas), 4 templates email, cron diario + cron chat 6 meses. Estimación 3-4 días (según descubrimiento §4). **Actualización PO 2026-11-10**: el código sale del scope de lanzamiento 2026-11-18 y pasa a la semana 19-30 noviembre, dentro del plazo legal de la Ley 21.719 (vigencia diciembre 2026). El PR #84 `del-cuenta-docs` igual se mergea en la cola Tramo 3 para aterrizar el descubrimiento técnico + copy + reglas A/B definidos pre-regreso — así el sprint de código post-launch arranca con todas las decisiones de producto escritas. Toda migración grande en prod (`deletion_log` + enum `estado` nuevo + CASCADE→SET NULL en conversations/messages + FKs nuevas + columna `conversations.deleted_participant_at`) requiere Supabase Pro + backup — precondición ya cumplida (Pro activo desde fin de semana 07-08). La Ley 21.719 de Protección de Datos Personales entra en vigencia diciembre 2026 e incorpora derecho de supresión — Pawnecta va a estar operando para entonces. Con RESTRICT actual, un tutor que solicite eliminar su cuenta NO puede hacerlo si tiene reservas históricas.
  - **Ruta correcta cuando se construya el flow** (NO cambiar RESTRICT por CASCADE — borrar cuenta destruiría el historial del proveedor + evidencia de facturación):
    - **Alternativa (a) — Anonimización in-place**: mantener la fila `usuarios_buscadores` con datos personales removidos (`nombre='(usuario eliminado)'`, `email=''`, `rut=NULL`). El `tutor_id` sigue apuntando pero sin PII. Sin cambios de FK constraints ni schema.
    - **Alternativa (b) — Migrar a SET NULL con snapshot**: al INSERT del agendamiento, congelar el nombre del tutor como `tutor_nombre_snapshot text` en la fila del agendamiento. FK `tutor_id` pasa a nullable + SET NULL. Cambio de schema adicional pero decouple total. Preserva UX del proveedor (ve nombre del tutor histórico) sin depender de la fila `usuarios_buscadores`.
  - **Alcance mínimo del sprint**: UI de "eliminar cuenta" en `/usuario`, endpoint API que ejecuta la anonimización (a) o el snapshot (b), template email confirmación, período de gracia opcional 30 días con reversión posible. Estimación gruesa: **~1 semana** (schema + endpoint + UI + testing legal).
  - **Trigger para arrancar**: (i) fecha límite 2026-12-01 (30 días de gracia antes de la vigencia), o (ii) primer usuario solicitando eliminación (por email a `contacto@pawnecta.com`), o (iii) recomendación explícita de asesor legal. Cualquiera venga primero.

---

### Deudas nuevas anotadas en bloque H (2026-09-17)

- **[abierto, deuda menor] `@sentry/nextjs` v11 deprecation de `withSentryConfig` import path** — detectada en el build del sprint bloque-h H-1 (2026-09-17): `[@sentry/nextjs] Importing withSentryConfig from @sentry/nextjs is deprecated and will stop working in v11. Import it from @sentry/nextjs/config instead: import { withSentryConfig } from '@sentry/nextjs/config';`. Sentry sigue en 10.x, el import actual funciona. Fix trivial 1 línea en `next.config.js` cuando @sentry/nextjs v11 se instale. Trigger: al bump de @sentry/nextjs a v11 (probablemente 2027).

- **[Lote 1 CERRADO 2026-09-21; Lote 2 CERRADO 2026-09-21; Lote 3 abierto (vistas-doble prerequisito)] 5 funciones anon con veredicto REVOKE del bloque H H-2** — informe completo en [docs/auditorias/rpc-c-20260917.md](docs/auditorias/rpc-c-20260917.md). 201 funciones anon totales; 186 son extensión btree_gist (NO tocar), 13 del proyecto con callers documentados, 5 candidatas a REVOKE en 3 lotes:
  - **Lote 1 dead code** ✅ CERRADO 2026-09-21 (staging bloque-h H-2 PR #59; prod aplicado PO 2026-09-21): `incrementar_vistas_servicio`, `send_notification`, `try_jsonb`. Verificación post prod: las 3 con `anon=false, authenticated=false, service_role=true`. SQL + verificación en [docs/auditorias/rpc-c-20260917.md §6](docs/auditorias/rpc-c-20260917.md).
  - **Lote 2 admin-only** ✅ CERRADO 2026-09-21 (staging bloque-i I-4 PR #66 SHA `80ff8fc`; prod aplicado PO 2026-09-21): `calcular_perfil_completo_proveedor`. REVOKE limitado a `anon + PUBLIC` — `authenticated` se preserva porque el trigger `trg_proveedor_recalcular_completo` es SECURITY INVOKER y lo necesita. Verificación post prod: `anon=false, authenticated=true, service_role=true` (auth=true es el estado correcto, no un error). SQL + verificación en [docs/auditorias/rpc-c-20260917.md §7](docs/auditorias/rpc-c-20260917.md) + [migrations/20260917_lote2_rpc_c_admin_only_prod.sql](migrations/20260917_lote2_rpc_c_admin_only_prod.sql).
  - **Lote 3 legacy** (abierto): `incrementar_vistas` — reemplazado por `registrar_visita`. **Prerequisito**: mini-sprint vistas-doble para quitar la llamada legacy del código productivo ANTES del REVOKE (potential caller en `FeedbackList.tsx` observado en el audit — verificar/eliminar).

- **[abierto — con decisión PO] Hallazgos SEO+A11y bloque H H-4 con decisión pendiente** — informe completo en [docs/auditorias/seo-a11y-20260917.md](docs/auditorias/seo-a11y-20260917.md). Los fixes triviales (8 páginas con metadata) mergearon como PR compañero. Los que requieren decisión producto:
  - Structured data extendido `ItemList` con servicios reales en landings de categoría — trigger post-launch con 25+ servicios prod.
  - Migrar `image: url` → `image: [...]` en `LocalBusiness` de `/proveedor/[id]` (~15 min).
  - Sitemap con `<lastmod>` explícito por URL (~30 min, mejora reindexación 12-24h vs 5-7 días).
  - Verificación dinámica axe-core en Playwright (2h, sprint aparte).
  - Migrar modales restantes a `useModalDialog` (~6-8h, sprint I-a11y candidato).
  - Hero images a `next/image` con priority (post-launch, decisión LCP).
  - Lighthouse baseline no ejecutado desde el auditor — comandos exactos en sección 4 del informe para copy-paste PO.

---

- **~~[SEVERIDAD ALTA — sistémico BD] Foreign keys ausentes en TODAS las tablas~~ — CANCELADO 2026-08-14 (era FALSO)**: el hallazgo original se apoyó en una query MCP a `information_schema.table_constraints` que retornó cero filas. Verificado post-mortem: el rol `supabase_read_only_user` del MCP tiene SELECT + BYPASSRLS pero **NO REFERENCES privilege**, y `information_schema.table_constraints` filtra por privileges del rol consultante (comportamiento documentado PostgreSQL 34.29). Query paralela via `pg_constraint` (catálogo de sistema sin filter de permisos) muestra **41 FKs en el schema public** (verificado por PO con `SELECT COUNT(*)` desde SQL Editor + verificación auditor con `pg_constraint`). La base SIEMPRE tuvo integridad referencial. Consecuencias del hallazgo falso: (a) C1 diagnóstico de 400 ConversionMetrics apuntaba a "FKs missing", causa real era FK mismatch en embed `!sitter_id(proveedores)` que apunta a `auth.users`, no `proveedores` — fix cliente-side funciona pero por razón distinta; (b) migration `20260814_fks_habilitantes.sql` fue NO-OP completo (las 10 FKs preexistían con esos nombres exactos); (c) el único trabajo real pendiente es la correctiva `20260814b` que cambia 3 CASCADE preexistentes → RESTRICT (deuda legítima independiente de este hallazgo).

- **[abierto, deuda latente] 10 templates de email usan `React.FC` que en React 19 types devuelve `ReactNode | Promise<ReactNode>`** — funcionan **por accidente** en el `react:` de `resend.emails.send`. Detectado 2026-08-14 en Ola 1 A3: `NuevoProveedorPendienteEmail` con `React.FC` reventó el build. Fix aplicado a ESE template solamente: cambiar signature a `(props): React.ReactElement`. Los otros 10 templates (`AgendamientoCancelacionTutorEmail`, `AgendamientoProveedorEmail`, `AgendamientoTutorEmail`, `AprobacionProveedorEmail`, `InvitacionResenaEmail`, `NewEvaluationEmail`, `NewMessageEmail`, `RechazoProveedorEmail`, `RecordatorioReservaEmail`, `ReservaConfirmadaTutorEmail`, `WelcomeEmail`) siguen usando `React.FC`. Latentes al mismo bug — cualquier bump menor de `@types/react`, `@react-email/*` o `resend` puede romper el build sin cambios en nuestro código. **Fix mecánico**: sweep de find-and-replace `React.FC<Readonly<...>> = (...) =>` → `(...): React.ReactElement =>` en los 11 archivos. ~30 min + render-diff no-regresión. Sprint chico post-launch.

- **[CERRADO 2026-09-15 sprint bloque-f — GA4-DEBUGVIEW investigación]** Reporte en [docs/GA4_DEBUGVIEW_INVESTIGATION_20260915.md](docs/GA4_DEBUGVIEW_INVESTIGATION_20260915.md). Conclusión: hipótesis dominante es `debug_mode: true` requerido por evento (spec GA4 default). Alternativas: config del data stream o filter de DebugView por device. NO se abre sprint hoy — Realtime + Reports cubren el caso de uso con delay ~30s, cero bloqueo funcional para métricas de conversión (key events marcados). Trigger post-launch: si aparece necesidad frecuente de ver payloads completos en real-time durante debug, ejecutar Test A (opt-in `debug_mode: true` en dev/preview only). Investigación cerrada como "completada, no requiere acción".

- **[CERRADO 2026-09-15 sprint bloque-f — GIT-COMMIT-VERIFY]** Helper `git-commit-verify` aterrizado en `scripts/git-commit-verify.sh`. Toma lista de rutas esperadas (args CLI o stdin) + verifica con `git diff --cached --name-only` que TODAS estén staged. Falla loud (exit 1) con diagnóstico específico si falta alguna (esperado vs staged + hipótesis del por qué). Testeado en local — sin args exit 2; con rutas fake sin nada staged exit 1 con diagnóstico correcto. El script se puede usar solo o encadenado antes del `git commit -m` para bloquear commits parciales silenciosos como el del sprint sentry-init (2026-08-11).

- **[abierto — sprint propio decidido 2026-09-15] Migrar endpoints API a `wrapApiHandlerWithSentry()` + `flushSentryEvents()` en paths de error** — sprint sentry-flush (2026-08-11) instaló `lib/sentryServer.ts:flushSentryEvents()` como helper compartido para drenar la cola antes de `res.json()`. Hoy solo hay 1 caller server-side (`pages/api/admin/sentry-smoke.ts`) — el helper queda listo para el próximo. Alternativa más robusta: usar el wrapper oficial `wrapApiHandlerWithSentry(handler, routePattern)` de `@sentry/nextjs` que auto-flushea + agrega parametrized route + captura throws no manejados del handler.

  **Audit del bloque-f (2026-09-15)** — alcance real medido:
  - **31 endpoints** en `pages/api/**/*.ts` (excluyendo `mercadopago_disabled/*`) sin `wrapApiHandlerWithSentry`.
  - **20 endpoints** con `res.status(500).json(...)` sin `await flushSentryEvents()` previo (solo `admin/sentry-smoke.ts` y `cron/recordatorio-reserva.ts` lo tienen).

  **Decisión PO 2026-09-15 (sprint bloque-f cierre)**: sprint dedicado propio, mecánico, **con tests API** (spec de regresión que verifica que un throw dentro del handler emite evento con tag `route:<pattern>` en Sentry). Estructura sugerida: 5 PRs por directorio (`admin/`, `agendamientos/`, `cron/`, `notifications/` + `push/`, resto) para no explotar review. Script bash que enumera endpoints + genera diff mecánico. Estimación total ~4h + tests + smoke por PR. Trigger para arrancar: post-launch cuando haya tráfico real que necesite observabilidad completa de la superficie API. Ver [docs/sprints/bloque-f-skipped.md](docs/sprints/bloque-f-skipped.md) para propuesta detallada.

- **[cerrado 2026-07-30 `42c151e` — verificado 2026-08-18] Copy de emails de confirmación de reserva por horas — retrofit visual COMPLETO** (pedido de PO 2026-07-28). **Aterrizado en commit `42c151e feat(recordatorios): R7 retrofit templates confirmacion/cancelacion + diagnostico drift`**. Verificado durante tanda 1 deuda emails (2026-08-18): los 4 templates de reserva (`ReservaConfirmadaTutorEmail`, `AgendamientoTutorEmail`, `AgendamientoProveedorEmail`, `AgendamientoCancelacionTutorEmail`) tienen la banda de fecha con paleta semántica correcta (`accent-50` para confirmación, `slate-100` para cancelación) según el mapa aprobado en la spec. `AgendamientoTutorEmail` branch pendiente NO usa banda por diseño (fecha no es protagonista cuando el estado es incierto). Estado previo "retrofit visual COMPLETO" era descriptivo, no un estado real — clarificado ahora como `[cerrado <sha>]`. 12ª instancia del meta-patrón "estado obsoleto en BACKLOG" (contando desde la auditoría del 2026-08-18 que detectó 10 + B1 previa + este). Spec original mantenida para trazabilidad de decisiones:
  1. **Formato horario**: bloque legible tipo `"de 14:00 a 15:00 · 1 hora"`. Helpers ya existentes en `lib/formatFecha.ts`: `formatBloqueHorario`, `formatBloqueHorarioSinFecha`, `formatHoraCorta`, `formatFechaSinHora`, `formatRangoNochesPartes` (probados con 66 casos verdes en `lib/formatFecha.test.ts`).
  2. **Layout de listado etiqueta/valor**: orden fijo — Proveedor (tutor) / Cliente (proveedor) · Servicio · Hora/Horario (u bloque check-in/out F2) · Dónde. Etiquetas 11px uppercase slate-500 letter-spacing 0.5px; valores 15-16px slate-900 con peso 600 en Hora y Dónde. Separadores hairline `#E2E8F0`. Sin fondo gris — card blanca. La fila "Dónde" usa la cascada canónica: `formatDireccionLinea` → primera comuna → fallback `"Se coordina por chat con {nombre}"`.
  3. **Dirección de arte (R4.2)**: card con borde IZQUIERDO 4px accent-600 + border 1px slate-200 + radius 10px. **Fecha protagonista**: fila "Fecha" sale del listado y va como banda full-width `accent-50` al tope, fecha 20px bold deep-900 centrada, sub-línea "(N noches)" 13px slate-600 para rango. **Pill "MAÑANA"** sobre la banda (accent-600 bg, blanco, 11px uppercase letter-spacing 0.12em). Todo email-safe: tablas + inline styles, sin flex/SVG/fuentes custom.

  **Mapa semántico de la banda de fecha por tipo de email (decisión PO 2026-07-28)**: la banda y su pill son parte del lenguaje visual y comunican intención, no adorno.
  - **RECORDATORIO** (`RecordatorioReservaEmail`): banda `accent-50` + pill `MAÑANA` (accent-600 bg, blanco). Urgencia positiva — "es mañana, prepárate".
  - **CONFIRMACIÓN** (`ReservaConfirmadaTutorEmail`, `AgendamientoTutorEmail` branch confirmada, `AgendamientoProveedorEmail` branch `esConfirmadaAuto`): banda `accent-50` **sin pill**. Celebración — "quedó agendada".
  - **CANCELACIÓN** (`AgendamientoCancelacionTutorEmail` + equivalente proveedor si existe): banda **neutra `slate-100`**, sin pill, fecha como dato histórico. Pintar de verde una fecha cancelada sería contradictorio con el mensaje.

  Templates afectados: `ReservaConfirmadaTutorEmail`, `AgendamientoTutorEmail` (branch `estado='confirmada'`), `AgendamientoProveedorEmail` (branch `esConfirmadaAuto`), `AgendamientoCancelacionTutorEmail`, y el equivalente proveedor si existe. `RecordatorioReservaEmail` (R4.2) es la referencia canónica del layout + tipografía + card + border-left; el mapa semántico de banda/pill se aplica por template según su tipo. Testing: render-diff no-regresión F1/F2 con `scripts/render-emails-diff.ts` (23 sets: 16 previos + 7 recordatorio). Sprint chico post-launch.
- **Instrumentar `/api/cron/recordatorio-reserva` para diagnóstico de drift de idempotencia** (observado en R6). La suite R6 originalmente ejecutaba la 2ª corrida como `real` (no dryRun) y verificaba con un ancla temporal `preRun2Ms` que ninguna marca fuera reescrita durante esa 2ª corrida. Observación consistente: la marca `recordatorio_tutor_enviado_at` del agendamiento F1 test aparece con timestamp ~200-400ms tras `preRun2Ms` — solo la del tutor, solo del F1, en ambos intentos (retry #1 también falla). Serialización cross-describe descartó race intra-suite.

  **Diagnóstico 5-min (2026-07-30)**: hipótesis principal "await faltante / res.json prematuro" **DESCARTADA** tras lectura estructural + verificación BD via MCP staging:
  1. Cada task del batch tiene `await resend.emails.send`, `await supabaseAdmin.from('notifications').insert`, `await supabaseAdmin.from('agendamientos').update({...}).eq(...)` — todos awaited en secuencia dentro del try.
  2. `await Promise.allSettled(tasks)` awaited al final de cada sub-batch (línea 400).
  3. El loop `for (let i = 0; i < elegibles.length; i += SUB_BATCH)` es secuencial — cada sub-batch se resuelve antes del siguiente.
  4. `return res.status(200).json(...)` sale tras el loop entero, no dentro.
  5. Supabase-js `.update().eq()` awaited espera respuesta HTTP de PostgREST, que retorna post-COMMIT (PostgREST usa transaction sync). No hay fire-and-forget.
  6. MCP staging: `SELECT ... FROM information_schema.triggers WHERE event_object_table='agendamientos'` = `[]` (cero triggers). Descarta trigger invisible.
  7. MCP staging: `recordatorio_tutor_enviado_at` y `recordatorio_proveedor_enviado_at` sin column_default (`NULL`). Solo cambian por UPDATE explícito.

  Todos los updates están estructuralmente correctos. El código NO tiene el bug hipotetizado. La drift observada requiere otro mecanismo.

  **Siguientes sospechosos, en orden de probabilidad**:
  1. **Lag entre `await update()` y visibilidad del COMMIT en un SELECT posterior via connection pooler distinta** — improbable en Supabase managed (PostgREST + PgBouncer transaction mode debería ser read-after-write consistent, pero podría haber cases raros).
  2. **`.or('tutor.is.null,proveedor.is.null')` de PostgREST parseando distinto de lo esperado bajo alguna condición** — improbable, sintaxis estándar.
  3. **Race que aún no visto entre el mismo endpoint call procesando la misma fila dos veces** (bug de refino) — improbable, `for (const c of candidatos)` es serial.
  4. **Timestamp del UPDATE evaluado dos veces por algún artifact de Supabase-js retry lógica** — improbable, tests no muestran retry logs.

  **Deuda de instrumentación**: agregar `?verbose=1` al endpoint que retorne `elegibles[].id`, `necesitaTutor`, `necesitaProveedor` + timestamps de cada UPDATE ejecutado. Correr contra los 3 ids test en la 2ª corrida. Si el elegibles.length > 0 con nuestros ids → confirmar mecanismo #2 o #3. Si elegibles.length = 0 pero marca sigue moviéndose → confirmar mecanismo #1. Sprint chico post-launch — no bloqueante (el core de idempotencia sí se prueba vía dryRun; la drift real solo se manifiesta con `real` en el intervalo entre corridas del test — no en producción, donde las corridas están separadas por 24h).

  **ZB4-b (2026-07-31, rama `zonab-1` commit pendiente)**: instrumentación **ligera** aterrizada en el endpoint sin esperar `?verbose=1`. Cambios:
  1. UPDATE condicional NULL en ambas marcas: `.update({...}).eq('id', ...).is('recordatorio_tutor_enviado_at', null).select('id')` — si el filter matchea 0 rows, la marca ya estaba poblada por otra ejecución concurrente (drift detectado a nivel row).
  2. Contadores `driftTutor` / `driftProveedor` incrementados por cada 0-row UPDATE detectado.
  3. Log `[cron-drift]` por evento (con `agendamientoId` + `servicioId`) y `[cron-drift-summary]` al fin del handler con conteos + timestamp. Grepable en Vercel Logs.

  Beneficio inmediato: la primera evidencia de drift en prod ahora se ve en logs sin código nuevo. El item `?verbose=1` original queda como upgrade cuando haga falta trazabilidad por-id (para diagnosticar el mecanismo si el drift real aparece).

- **[abierto — DECISIÓN CONSCIENTE, NO PENDIENTE OLVIDADO — prioridad baja] Rotación de `service_role` key tras hallazgo `notify_viaje_publicado`**. Contexto en [ACTA_NOTIFS_PANEL.md §5.1](ACTA_NOTIFS_PANEL.md). Función `SECURITY DEFINER` con HTTP POST a dominio externo (`n8n.vectis-workspace.cl`) + token hardcodeado, descubierta y drop'eada en el sprint notifs-panel. Cierre 2026-09-01: origen identificado (ex socio del PO, proyecto propio de "viajes" sobre la infraestructura compartida). Accesos revocados: colaborador GitHub eliminado, NO figura en Supabase Team. Barrido de rastros en prod+staging: cero funciones/tablas/http_requests relacionados, la función NUNCA ejecutó. **Decisión de NO rotar `service_role` por ahora** con razonamiento explícito: (a) rotarla exige regenerar el JWT secret → invalida anon key, service_role y todas las sesiones activas → obliga a actualizar env vars en Vercel de inmediato o el sitio se cae; (b) el ex socio no tiene acceso a Supabase; (c) la función nunca ejecutó (cero evidencia de que tuvo la clave). **Trigger para reevaluar**: cualquier indicio de acceso no autorizado, request anómala en logs Supabase/Vercel, o alerta de Sentry con signature sospechosa → aplicar procedimiento canónico (rotar JWT secret desde Supabase Dashboard → actualizar `SUPABASE_ANON_KEY` + `SUPABASE_SERVICE_ROLE_KEY` en Vercel envs Production+Preview+Development sincronizado → redeploy inmediato → verificar login funciona → invalidar sesiones residuales). NO pendiente olvidado — decisión evaluada.

- **[CERRADO 2026-09-15 · sprint c-higiene PR C-3 (PG-NET) · decisión PO: MANTENER extensión]** Revisar si extensión `pg_net` debe seguir habilitada. Verificación 2026-09-15 via MCPs confirmó cero uso propio (`net.http_request_queue`=0, `net._http_response`=0 en staging + prod). **Decisión firme PO 2026-09-15**: mantener habilitada — Supabase managed la usa internamente para webhooks de base y funciones gestionadas del dashboard. El beneficio de removerla no compensa el riesgo de romper capacidades propias del proveedor. **Cero SQL**. Superficie referenciada en el ítem abierto del backlog "Alcance C — auditoría RPC-callable case-by-case" (RPC-C) para revisión conjunta si aparecen funciones custom que consuman `net.http_*`. Ver [ACTA_NOTIFS_PANEL.md §5.1](ACTA_NOTIFS_PANEL.md) para contexto original.

- **[abierto — sprint dedicado post-viaje PO, sprint role-degradation 2026-09-04] Auditoría de callers `.data` sin `.error` en el proyecto**. De 329 llamadas `await supabase`, ~26 sitios en 12 archivos destructuran `{ data }` **sin** manejar `.error`. `UserContext.hydrateFromSession` era el más grave (impacto sistémico — cualquier admin con corte de red de 2s durante login veía pantalla afirmando falsamente "no completaste tu perfil"), aterrizado en sprint role-degradation C2b. El resto son operaciones específicas con blast radius acotado a su componente — cada uno amerita decisión propia: retry, `.error` handling defensivo, o aceptar el comportamiento actual. Ver `ACTA_ROLE_DEGRADATION.md §5` para tabla completa. **Prioridades sugeridas al abrir**:
  - **P2 — [lib/apiAuth.ts:65](lib/apiAuth.ts#L65) `isAdmin` server-side**. Marcado aparte por encima de los otros 25 (P3) porque su modo de falla afecta a todos los endpoints admin del proyecto. **Fail-closed**: con error de query devuelve `false` → admin real tratado como no-admin, endpoint responde 401/403 → UX del admin, no seguridad. Cero riesgo de escalación (nadie gana permisos que no tenía). Fix de 3 líneas — chequeo explícito de `.error` antes del `if (!data) return false;`. Ver `ACTA_ROLE_DEGRADATION.md §6` para análisis completo.
  - **P3 — Resto (25 sitios en 11 archivos)**. `components/Servicio/ServiceDetailView.tsx` (6), `components/Client/DashboardContent.tsx` (4), `components/Client/ClientLayout.tsx` (3), `components/Admin/ConversionMetrics.tsx` (2), `components/Shared/RoleGuard.tsx` (2), `contexts/UserContext.tsx` refreshProfile + refreshProveedorRow (2 — no el hydrate, ya cubierto), `lib/authService.ts` (2 — dead code, ver ítem aparte), `components/Proveedor/CertificacionesSection.tsx` (1), `components/Service/PreguntasSection.tsx` (1), `components/Service/ReviewList.tsx` (1), `components/Shared/UnreadBadge.tsx` (1).

- **[abierto, sprint chico — role-degradation 2026-09-04] `lib/authService.ts` completo es dead code**. Duplica `UserCapabilities` + `GUEST_CAPABILITIES` + `deriveCapabilities()` sin ningún consumidor externo. Verificado durante C1 del sprint role-degradation por 3 vías de grep (exhaustividad + destructuring de `useUser()` en 20 sitios). Removible entero. Sprint chico post-viaje PO.

- **[abierto, prioridad media — sprint role-degradation 2026-09-04] `components/SessionTimeout.tsx:104` — mismo patrón silente**. Catch NO expulsivo tras un `getSession()` fallido en el guard de inactividad, diseñado a propósito para no expulsar. **Pero también silente**: si `getSession()` tira, el guard de inactividad queda **inservible para esa sesión hasta reload** y nadie se entera. Es el hermano del bug que arreglamos en UserContext — otra superficie con degradación silenciosa. Fuera del alcance de role-degradation por decisión del PO ("mezclarlos ensucia el smoke"). Sprint chico post-viaje.

- **[CERRADO — verificado 2026-09-09 sprint launch-l1 · fix estructural ya vivía en prod desde toast-fix `450ba46` (2026-09-04)] Toast duplicado en TODAS las acciones del sitio**. Grep exhaustivo del código actual (`grep -rn "<Toaster" --include='*.tsx' --include='*.ts'`) devuelve **1 solo match real** en [pages/_app.tsx:80](pages/_app.tsx#L80), sin `richColors`. El match residual de `pages/completar-registro.tsx:344` es dentro de un comentario del sprint toast-fix. El reporte del PO post-fix (actualización sprint z-index-maps 2026-09-04) es una 14ª instancia del patrón "estado obsoleto en BACKLOG" que la cláusula de fidelidad del PDPO reconoce — el fix ya estaba en prod cuando el PO reportó los "3 casos". Red de seguridad para reintroducción: spec [e2e/specs/launch-l1/toast-dup-regresion.spec.ts](e2e/specs/launch-l1/toast-dup-regresion.spec.ts) — 2 tests: (a) `expect([data-sonner-toaster]).toHaveCount(1)`, (b) acción desde ServiceFormModal (guard descripción-100) dispara EXACTAMENTE 1 `li[data-sonner-toast]` con el texto esperado. Cerrado en L1-1 SHA `<tbd>`. **Casos históricos preservados para trazabilidad**:
  - 3 casos confirmados en 2 pantallas + 2 entornos (última actualización sprint z-index-maps 2026-09-04):
  1. **Toggle activar/pausar servicio** en `/proveedor` (panel proveedor) — **producción**. Detectado en smoke role-degradation 2026-09-04.
  2. **Guardar perfil** en el dashboard — **preview**. Detectado en smoke carto-key 2026-09-04.
  3. **Guardar perfil** en el dashboard — **producción**. Detectado en smoke z-index-maps 2026-09-04.
  Mismas 2 variantes visuales en los 3 casos: **uno verde con check verde arriba, uno blanco con check negro abajo**.
  - **Descarta que sea del entorno preview** (el caso 3 lo confirma en prod).
  - **Refuerza la hipótesis de infraestructura, no de caller**. Si fuera un caller llamando `toast()` dos veces, tendría que ser el **mismo bug repetido en 3 lugares independientes** — muy improbable. Una causa única en infraestructura (2 `<Toaster>` montados en el árbol) explica los 3 casos con una sola fuente.
  - **Hipótesis viva sostenida**: probablemente **dos `<Toaster>` montados** — uno de sonner "canónico" en `_app.tsx:63` + otro inadvertidamente en un componente hijo. El de `ServiceFormModal.tsx:2578` (conocido como "duplicado a limpiar" en la entrada de homologación toasts del PDPO) es candidato principal, pero puede haber más en otros componentes. Cada Toaster renderiza cada toast disparado → dos elementos visuales por invocación.
  - **Método verificable al abrir**: `grep '<Toaster' **/*.tsx` = espera 1 solo match en `_app.tsx`. Cada match adicional es Toaster duplicado a remover.
  - **Sprint chico (~15-30 min)**: `grep` + remover Toaster duplicado + smoke confirmando 1 toast por acción en las 2 pantallas conocidas + probar 2-3 acciones adicionales (evaluación, contacto, etc.) para descartar más candidates de duplicación.
  - **Prioridad ALTA** — afecta a toda la app, no una pantalla. 3 casos en 2 días la sostiene.
  - Método de descarte de falsa alarma "regresión del sprint" documentado en `ACTA_ROLE_DEGRADATION.md §10` como caso replicable.

- **[CERRADO 2026-09-15 sprint bloque-f — P8-COROLARIOS-AUD]** Auditoría de los corolarios P8 de CLAUDE.md. Reporte completo en [docs/P8_COROLARIOS_AUDIT_20260915.md](docs/P8_COROLARIOS_AUDIT_20260915.md). Resumen: los 5 corolarios numerados (5ª, 6ª, 8ª, 10ª, 11ª) + los 3 no-numerados están sostenidos (o retractados explícitamente en el caso del 6ª). P8 5ª/10ª/11ª son familia "positivo conocido" — sub-caso, generalización, aplicación narrativa; P8 8ª + L646 son familia "superficie del producto > tooling"; los demás quedan independientes con fuentes empíricas concretas. **Recomendación**: no consolidar hoy — el costo (~200 líneas + referencias en actas históricas) supera el beneficio marginal cuando ningún incidente falló por confusión entre corolarios. Trigger para consolidar: aparición de un incidente donde el auditor confundió 5ª con 10ª. Sin acción código; auditoría documental cerrada.

- **[abierto, sprint propio — pospuesto por PO en default-privs 2026-09-01] Alcance C — auditoría RPC-callable case-by-case en schema public**. 204 funciones RPC-callable en `public`, 203 con EXECUTE anon. Mayoría genuinamente necesita el grant (búsqueda pública sin loguear, acciones del usuario logueado). Alguna proporción NO — identificarlas requiere cruzar los `supabase.rpc(...)` del frontend con la lista completa de RPCs, y aplicar REVOKE explícito a las que sobran. Costo estimado: horas de auditoría case-by-case. Modo de fallar feo: revocar una función que SÍ se llama desde cliente rompe producción en silencio (el cliente recibe 401/403 al llamarla, sin error visible hasta que el user la usa). Método sugerido: (a) `grep -rE "supabase\.rpc\(['\"]([^'\"]+)" pages/ components/ lib/ | sort -u` para lista de RPCs usadas; (b) contrastar contra `SELECT proname FROM pg_proc WHERE pronamespace = 'public'::regnamespace ORDER BY proname;`; (c) para cada RPC no usada desde cliente, verificar si se usa server-side (grep de `supabaseAdmin.rpc`) o desde otro RPC; (d) para las que ni cliente ni server usan, `REVOKE EXECUTE FROM anon, authenticated;`. Sprint dedicado post-viaje del PO. Origen: sprint default-privs 2026-09-01 (alcance A+B aterrizado, C pospuesto por costo + risk profile + viaje del PO).
  - **Referencia cruzada 2026-09-15 sprint c-higiene (PG-NET)**: cuando este sprint arranque, incluir en el barrido el chequeo de funciones custom que consuman `net.http_*` (extensión `pg_net` mantenida por decisión PO, Supabase managed la usa internamente). Cero uso propio hoy verificado, pero si aparece caller custom hay que auditar su superficie de seguridad al mismo tiempo.

- **[abierto, sub-item cierre default-privs] Reportar a Supabase docs: guía hardening-data-api incompleta**. Los 4 statements de https://supabase.com/docs/guides/database/hardening-data-api usan `IN SCHEMA public` (verificado con WebFetch 2 veces con foco específico durante sprint default-privs). El 4to statement (`revoke execute on functions from public`) es exactamente el que el manual PostgreSQL cita como no-op (per-schema no puede remover privileges del setting global). Consecuencia: los usuarios que sigan la guía al pie de la letra creen que cerraron la exposición de funciones y no la cerraron. Adicionalmente los statements enumeran privilegios en vez de usar `REVOKE ALL`, dejando TRUNCATE/REFERENCES/TRIGGER/MAINTAIN residuales en tablas y UPDATE residual en secuencias. Reportar como GitHub issue en supabase/supabase con evidencia + cita literal manual PostgreSQL. Cuando el PO abra el issue.

- **[P3, cosmético UX notif — sprint notifs-panel 2026-09-01]** Reservas F2 (rango de noches) muestran `00:00` en el panel de notificaciones porque el helper `formatFechaRelativa(modo:'evento')` renderiza `HH:MM` desde el timestamp del evento, y para F2 no hay hora — el timestamp es midnight local del día de check-in. Se ve como "Mañana a las 00:00" en vez de algo tipo "Mañana (llegada)". Fix propuesto: pasar un flag `sinHora?: boolean` al helper (o segundo helper `formatFechaEventoSinHora`) que omita el `, HH:MM` para F2. Detectado en ronda 1 del sprint notifs-panel al validar defecto 7. No bloqueante — el 00:00 es correcto técnicamente (el evento inicia a las 00:00), solo lee raro. Sprint chico.

- **[P3, cosmético UX notif — sprint notifs-panel 2026-09-01]** Contraste visual insuficiente entre "no-leída apagada" (dot grande + fondo tint) y "leída apagada" (sin dot, fondo blanco). En el panel corto de notificaciones (que ahora muestra solo no-leídas por decisión D2), cuando el user está al día (0 no-leídas), el empty state es correcto — pero al pasar hacia el panel completo `/notificaciones` (deuda pendiente sprint dedicado) o durante la transición de una notif que se marca leída, la diferencia entre estados apagados es demasiado sutil. Fix propuesto: agregar hairline izquierda `border-l-2 accent-500` a las no-leídas (además del dot), o cambiar el fondo tint de las no-leídas a un tint más saturado. Sprint chico cuando se toque el diseño del panel largo.

- **[P3, refactor] Unificar `pages/api/cron/recordatorio-reserva.ts:207-266` con `lib/emails/resolvers.ts`** — hoy la lógica canónica de `resolverFechaSub` + `resolverDonde` vive DUPLICADA (inline en el cron + módulo en `lib/emails/resolvers.ts` desde ZB3 sprint ZONAB-1). Output byte-idéntico (verificado por render-diff en acta ZB3), solo forma distinta. Detectado por canónico xhigh en el smoke pre-jueves 2026-08-04 (ángulo cross-file tracer). Fix: reemplazar el bloque inline del cron por `import { resolverDonde, resolverFechaSub } from '../../lib/emails/resolvers'` + adaptar la variable `donde` para el placeholder `__CHAT_CON_OTRO__` (que el cron resuelve post-hoc con el nombre del destinatario opuesto). Refactor mecánico, sin cambio de comportamiento. Sprint chico cuando toque el cron por otra razón.

- **[P3, code smell menor] `lib/estadoDerivado.ts:96` — falsy-zero en `if (r.duracion_horas)`**. Si un legacy V4b tuviera `duracion_horas === 0` (no debería por wizard, pero no hay CHECK constraint en BD), el `if` evalúa false y cae al fallback puntual (fin = `fecha_preferida`). Semánticamente correcto (un servicio "0 horas" no tiene sentido → mismo fin que fecha), pero es code smell. Fix: `r.duracion_horas != null && r.duracion_horas > 0` para explicitar la intención. Sin bug real de runtime. Cierro con test unit adicional cubriendo `duracion_horas: 0 → estadoDerivado === 'realizada'` para lock-in del comportamiento. Detectado por canónico xhigh (ángulo language-pitfall) en smoke pre-jueves 2026-08-04.

- **[cerrado ~2026-08-07 Sweep #2 M9 — verificado 2026-08-18] Fallback "Se coordina por chat con {tutor}" en email de cancelación**. Aterrizado en Sweep #2 M9. `pages/api/agendamientos/notify-proveedor-cancel.ts` línea ~152 ahora usa `const donde = dondeResuelto ?? 'Sin dirección registrada';` con comentario inline explicando la razón (el destinatario es el TUTOR, un tutor leyendo "chat con Camila" — su propio nombre — es nonsense). Ripple (los 3 templates hermanos) sigue pendiente si aplica.

- **[P3 UX producto] Íconos específicos por campo en "Información del servicio" (`camposPorCategoria`)** — **MIGRADO a `## PEDIDOS DIRECTOS DEL PO` al tope del backlog** (2026-08-07). Es pedido explícito del PO desde 2026-07-31 con mapa direccional aprobado; asignado a Sweep #2 como PRIMER ítem antes de los 10 mediums. Detalle técnico original: los campos dinámicos del `/servicio/[id]` renderean todos con el mismo placeholder `···` — ver [components/Servicio/ServiceDetailView.tsx:1094-1103](components/Servicio/ServiceDetailView.tsx#L1094-L1103) el `renderCampoCard` con SVG genérico para no-boolean; fix es agregar `icon?: LucideIcon` a cada entrada de `lib/camposPorCategoria.ts` + consumirlo con fallback `MoreHorizontal`.

- **[P3, refactor guarda anti-prod Playwright] Migrar `assertBaseUrlIsStaging` de whitelist de hosts (`git-staging` / `staging` / `git-next15`) a deny-list de hosts prod (`pawnecta.com` / `www.pawnecta.com`)**. ✅ **CERRADO 2026-07-31 en PR0 sprint PRODUCTO-1** (rama `producto-1`, commit `4f6a6b0`). Extraída a `e2e/setup/guard.ts` con función renombrada `assertBaseUrlIsNotProd`; deny-list contra `www.pawnecta.com`, `pawnecta.com`, `pawnecta-landing-mvp.vercel.app`; whitelist de forma que acepta cualquier `*-petmatecls-projects.vercel.app`. Test unitario en `e2e/setup/guard.test.ts` (11 casos, 11/11 verde). Suite completa 41/41 verde contra preview `producto-1` sin whitelist por rama. Beneficio: cero mantenimiento por-rama para trenes futuros.

- **[P3, post-tren N15] Endurecer `images.remotePatterns` — scopear hosts Supabase a `/storage/v1/**`**. En N2 del tren N15 (2026-07-30) migramos `images.domains` → `images.remotePatterns` manteniendo paridad exacta (`pathname: '/**'`) para no romper nada. La mejora incremental es acotar `pathname` en los 2 hosts Supabase (`vubmjguwzpesxcgenkxo.supabase.co`, `pwhplhjkmmbgnphcoibh.supabase.co`) a `/storage/v1/object/public/**` (o el prefijo real que usa `getPublicUrl()`), impidiendo que el `next/image` proxy sirva rutas arbitrarias de Supabase Storage aunque un attacker las conociera. Cero impacto en runtime si el scope es correcto — verificar con smoke antes de mergear. Sprint chico post-tren N15.

- **[cerrado 2026-08-07 `a659eec` (`desfile-prod-20260807`) — verificado 2026-08-18] Errores de formulario fuera de viewport (UX)**. Ola 2 B3 aterrizó ANTES de que Ola 2 arrancara nominalmente — fix `a659eec fix(forms): errores visibles - scroll al error + mensajes junto al campo`. `pages/register.tsx` implementa `errorRef` + `scrollIntoView` en `showError()` (línea 97) + errores inline por campo (líneas 479, 515). `ServiceFormModal` línea 586 aplica el mismo patrón + `role="alert"` en múltiples campos. `pages/proveedor/index.tsx` línea 251 idem. Los 3 forms largos que menciona el pedido original tienen el patrón aterrizado. El estado "abierto" acá era obsoleto — auditoría 2026-08-18 lo detectó al arrancar B3 de Ola 2 (mismo caso que B1).
- **[cerrado 2026-08-18 Tanda 6 T6-4] ProveedorCard paridad con ServiceCard** — `<h3>` de `ProveedorCard.tsx:73` ahora tiene `min-h-[2.5em]` (paridad con `ServiceCard.tsx:141`). Reserva altura fija para 2 líneas aunque el `nombre_publico` sea corto, evitando misalignment vertical en grids mixtos. Aspect ratio de la foto NO se unifica por diseño (`aspect-square` en Proveedor vs `aspect-[4/3]` en Service — foto de perfil vs foto de servicio son diferentes). Rating overlay no aplica a ProveedorCard (los ratings son por servicio).
- **[cerrado 2026-08-18 Tanda 6 T6-3] Typography del blog — clases `prose-*` muertas borradas, plugin NO instalado**. Decisión con render real (verificado prod): (a) `@tailwindcss/typography` NUNCA estuvo instalado → cero rules `.prose` en el CSS bundle prod → las ~14 clases `prose-*` del div wrapper eran 100% no-op; (b) el contenido HTML del post viene via `dangerouslySetInnerHTML` con classNames explícitos por tag desde el backend/CMS (h3 con `text-xl font-bold text-slate-800 mt-8 mb-4`, etc.) → el plugin sería redundante incluso si se instalara. **Fix**: borrar el bloque de clases muertas, mantener solo el `dangerouslySetInnerHTML`. Sin cambio visual al usuario en prod. Evita agregar ~35KB de CSS bundle innecesario (medido contra baseline PERF-1) — coherente con la decisión de "no dejar código que finge hacer algo".
- **[CERRADO 2026-09-15 sprint bloque-f — STYLEGUIDE-REWRITE]** `pages/styleguide.tsx` reescrito al sistema v3 vigente. Cambios: header comment + h1 description actualizados (removida referencia a "sprint del 15/05/2026 HEAD d20dc41"), TOC label `emerald` → `accent`, section id `emerald` → `accent`, sección 3 título `Color de marca emerald-700` → `Color de marca accent-600`, componente helper `EmeraldExample` renombrado a `AccentExample`. Todas las clases Tailwind del render reales del showcase: `emerald-700` → `accent-600`, `emerald-800` → `accent-700`, `emerald-50` → `accent-50`, `emerald-100` → `accent-100`. Verificación final: `grep emerald pages/styleguide.tsx` → 2 matches, ambos en documentation copy que menciona correctamente el legacy (comentario histórico L12 + explicación del alias en L14). Página sigue siendo cero-user-impact (verificado 2026-08-18: cero enlaces desde producto, cero sitemap). Cero cambio visual observable — es página interna dev. Cierre efectivo del ítem que estaba deferido.
- **[CERRADO 2026-09-15 sprint bloque-f Paso 0 — YA CERRADO por commit `e78b12f`]** UI_STANDARDS.md línea stale `ring-emerald-500`. Verificación empírica: `grep 'ring-emerald' UI_STANDARDS.md` = 0 matches; `git log -p UI_STANDARDS.md` muestra commit `e78b12f docs: actualizar UI_STANDARDS a sistema v3` que reemplazó L31 `ring-emerald-500` → `ring-accent-600`. La entrada de BACKLOG estaba stale — mismo patrón P8 sobre backlog vs realidad del código. Cero acción requerida.
- **[cerrado 2026-08-18 Tanda 6 T6-2] Token `notification` (alias de `red`) — separación semántica del rojo de error**. Aterrizado en `tailwind.config.js:143` (`notification: colors.red`). `NotificationBell.tsx:129` migrado de `bg-danger-500` a `bg-notification-500`. Cero cambio visual HOY (ambos apuntan al mismo hex red-500). Cuando aparezca criterio de diseño para separar visualmente notif de error (ej. rotar a naranja/amber), un cambio de 1 línea en `tailwind.config` alcanza sin tocar componentes. `NotificationCenter.tsx` no tenía `bg-danger` en el DOM del dot no-leído (verificado con grep) — cero migración adicional.
- **Upload de foto de mascota**: la columna `mascotas.foto_mascota` existe en el schema, y el CRUD ya muestra la foto en la card del listado + en el modal (read-only) + en la ficha rica del proveedor. Falta implementar el componente de UPLOAD desde el CRUD del tutor (input file + upload al bucket `avatars` con path `mascotas/{user_id}/{timestamp}.{ext}` + persistencia en `foto_mascota`). Patrón a reusar: [pages/proveedor/index.tsx `uploadAvatar` L560-565](pages/proveedor/index.tsx#L560-L565). `PhotoUploader` fue borrado como dead code — no rehacer, hacer inline (~25 líneas) o extraer si se agrega también upload de galería (`fotos_galeria text[]` también existe en schema, no explotada).
- **[CERRADO 2026-09-15 · sprint c-higiene PR C-3 (MASCOTAS-POL)] Drift de nombres de políticas RLS en tabla `mascotas`**. Verificación via MCP 2026-09-15: **prod ya estaba limpio (6 policies únicas)** — el drift solo estaba en staging (10 policies = 4 español + 4 slugs `tutor_*` duplicados + admin + proveedor). Fix aplicado: DROP de los 4 slugs `tutor_delete/insert/select/update_own_mascotas` en staging via MCP staging-rw. Post-fix staging = 6 policies idéntico a prod. **Cero SQL prod** (ya estaba correcto). Nomenclatura canónica retenida: las policies "Usuarios pueden ..." (español) que YA estaban en prod desde antes. Migration file [migrations/20260915_c_higiene_staging_alignment.sql](migrations/20260915_c_higiene_staging_alignment.sql). Historia original preservada:
    - Staging tenía 10 policies (4 español + 4 slugs `tutor_*_own_mascotas` con mismo predicate + `proveedor_select_mascotas_de_solicitudes` + `Admins can view ALL pets`).
    - Los 8 primeros eran **duplicados semánticos** (mismos predicate `auth.uid() = user_id`) con nombres distintos.
    - **Costo real**: cada policy duplicada se evalúa en cada query contra la tabla; con volumen se nota.
    - **Verificación prod pendiente** en 2026-08-18 hoy resuelta: prod nunca tuvo los slugs `tutor_*`, staging quedó con drift por re-aplicar migrations. Alineamos staging a prod.
- **[CERRADO 2026-09-15 · sprint c-higiene PR C-3 (DATOS-ESP)] Columna huérfana `proveedores.datos_especificos`**. Verificación via MCP 2026-09-15: **prod ya no tenía la columna** (dropeada por [migrations/20260818_drop_datos_especificos.sql](migrations/20260818_drop_datos_especificos.sql) hace semanas). Staging todavía la tenía — drift. Fix: `ALTER TABLE proveedores DROP COLUMN IF EXISTS datos_especificos` aplicado en staging via MCP. Verificación post-DROP: `information_schema.columns` retorna `[]`. Cero SQL prod. Grep código productivo confirmó cero lecturas activas (solo comentarios explicando la deprecación en `pages/api/auth/signup.ts`, `pages/proveedor/[id].tsx`, `pages/register.tsx`, `components/Proveedor/ServiceFormModal.tsx`). Migration [migrations/20260915_c_higiene_staging_alignment.sql](migrations/20260915_c_higiene_staging_alignment.sql).

- **Watchdog cross-tab en submit F2 (SolicitarAgendamientoModal)**: hoy el submit del picker F2 llama `supabase.auth.getSession()` como primer paso — esa llamada toma el lock cross-tab de gotrue-js. Si otra pestaña del mismo usuario está en medio de un `refreshSession()` (token por expirar), el segundo `getSession()` se queda esperando el lock sin timeout. Observado en el smoke S4 de F2-3-C: pestaña 2 colgada pre-INSERT, nunca llegó a disparar el EXCLUDE — el POST no se emitió. El EXCLUDE server sigue siendo la red final (si dos INSERTs concurrentes SÍ llegaran, uno rebota 23P01), pero la UX de la pestaña colgada es horrible: sin indicación de por qué el submit se congeló. Fix: `Promise.race` contra timeout 15s en el submit F2, mismo patrón que `ServiceFormModal:747` (post-smoke Aldo del wizard proveedor). Copy del timeout: idéntico al F1 existente ("El guardado tardó demasiado. Verifica tu conexión y vuelve a intentar."). Aplicable también al submit F1 picker (mismo flow `getSession() → INSERT`, mismo riesgo teórico aunque no observado). Cuando se pague el ítem "Higiene de pickers F1+F2" arriba, incluir ambos watchdogs.
- **Higiene de pickers F1 + F2 (SolicitarAgendamientoModal)**: paquete de 3 mejoras conjuntas a pagar cuando se toquen los pickers de nuevo (F2.5 con advisory lock o refactor de reserva).
  1. `AbortController` en refetch inline post-rebote `23P01`. Hoy el `fetch(...)` que refetche `/slots` (F1) o `/disponibilidad-noches` (F2) tras la exclusion_violation no tiene signal — puede setState en componente desmontado + race con el fetch del effect si el usuario navega meses en la ventana. Impacto real: React warning + posible sobrescritura de mapa por milésimas. F1 tampoco lo tiene (patrón consistente); se paga junto.
  2. Limpieza de map stale al reopen del modal. `reset()` preserva `pickerEstDiasMap` + `pickerEstConfig` intencionalmente (evita re-fetch entre reopens rápidos), pero el primer render post-reopen muestra el mapa de la sesión anterior por 200-500ms hasta que el fetch responde. Si otro tutor reservó entre cierre y reapertura, el usuario ve un día como libre que ya no lo está. F1 lo maneja igual (resetea `pickerSlots` implícitamente al setear `pickerDesde`); alinear ambos con skeleton mientras `loading && (mapa previo || vacío)`.
  3. Días fuera de la ventana de fetch tratados como disponibles al completar rango. `isDiaDisabledEst` y la iteración `excludeDisabled` manual retornan `false` cuando la fecha no está en `pickerEstDiasMap` (mes visible + siguiente). Un tutor que arranca rango en julio, navega a septiembre y cierra el rango allí tiene días intermedios (agosto) no gateados client-side — el server EXCLUDE los rechaza con `23P01` + copy amable ("acaba de ocuparse"), pero es engañoso porque no fue una race real, fue una validación fría. Opciones: tratar `undefined` como disabled al completar rango (fuerza al usuario a navegar a las fechas intermedias antes de seleccionar), o refetchar la ventana completa `[from, to]` antes de validar. Detectado en code-review de F2-3-C (score 70, bajo threshold, deuda consciente).
- **[CERRADO 2026-09-15 sprint bloque-f Paso 0 — YA CERRADO por Tanda 3]** Nitpicks picker F2 (SolicitarAgendamientoModal, F2-3-C). Verificación: BACKLOG L1145 confirma "Nitpicks picker F2 — CERRADO en Tanda 3 (2 sub-items restantes: skeleton loading + chileMidnightUtc TZ)". Los 2 sub-items menores que quedaban (skeleton loading al cambiar mes + TZ browser vs chileMidnightUtc) son cosméticos aceptados como deuda light — se pagan cuando se toque el picker de nuevo por otra razón. Sin acción en bloque-f.

- **[CERRADO 2026-09-15 sprint bloque-f Paso 0 — YA CERRADO por Tanda 4]** Descartes del code-review de F2-3-D. Verificación: BACKLOG L1146 confirma "Descartes F2-3-D (8 restantes) — CERRADO en Tanda 4 (7 nitpicks aterrizados, 2 previamente cerrados verificados)". Los 3 findings sub-80 listados abajo (details leak, enumeration oracle, emailLimiter mismatch) son deuda documentada aceptada — defensa en profundidad cubre el impacto real. Sin acción en bloque-f.

- **Descartes del code-review de F2-3-D (endpoint cancelar + client)**: 7 findings ≥40 pero <80 que quedan documentados. Todos ya cubiertos por defensa en profundidad (RLS post-migration + validación server autoritativa) o son nitpicks. Se pagan cuando se toque el flow de cancelación de nuevo o cuando se haga sweep de higiene de endpoints agendamientos.
  1. `pages/api/agendamientos/cancelar.ts:162` retorna `details: error.message` en 500. Supabase errors pueden incluir column names, RLS hints, constraint text — leak menor de internal detail al toast del user. Fix: dropear `details` del response, log server-only. Score 75. (Review 4)
  2. `pages/api/agendamientos/cancelar.ts:86` vs `:101` — enumeration oracle entre 404 "Reserva no encontrada" y 403 "No autorizado". Distinguibles → un caller podría probar existencia de ids ajenos. Bajo impacto real (UUIDs unguessable). Fix: unificar ambos a 404. Score 40. (Review 4)
  3. `pages/api/agendamientos/cancelar.ts:47` usa `emailLimiter` (3/60s por IP+URL) en un endpoint de mutación no-email. Bucket angosto — un household NAT'd o rage-click hitea. Fix: `apiLimiter` (30/60s) o un `mutationLimiter` nuevo. Score 55. Patrón heredado de siblings notify-* (deuda transversal). (Reviews 2, 3, 4)
  4. ~~`pages/api/agendamientos/cancelar.ts:96-100` loguea `callerUserId: userId` full sin mask~~ **CERRADO (verificado 2026-08-18)**: cancelar.ts líneas 97 y 170 usan `callerUserId: maskUid(userId)` consistentemente. Ambos logs enmascarados. Discrepancia con sibling naming (`callerId` en notify-proveedor.ts) es cosmética restante — ítem separado si valiese la pena.
  5. `pages/api/agendamientos/cancelar.ts` no tiene log "recibido" simétrico al de `notify-proveedor.ts:40-43`. Traceo peor en Vercel logs. Fix: agregar `console.log('[cancelar] recibido', { agendamientoId, callerId: userId.slice(0, 8) + '…' })` post-parse. Score 40. (Review 3)
  6. `pages/mis-solicitudes.tsx:381-387` — `puedeCancelarPorVentana` computa `Date.now()` en render y NO es reactivo al tiempo. Tab abierta a través del boundary muestra botón enabled forever; server rechaza con copy amable pero UX diverge. Fix: `useEffect` con `setInterval(60_000)` cerca del boundary, o un tick global de 1 min. Score 50. (Reviews 2, 5)
  7. `pages/mis-solicitudes.tsx` — `title` en `<button disabled>` no dispatch pointer events en Firefox y algunos Safari; el tooltip `tooltipVentanaCerrada` puede no aparecer. Fix: wrap el botón en `<span title={...}>` o usar `aria-disabled` + click-swallow. Score 60. (Review 5)
  8. `pages/mis-solicitudes.tsx:169` cierra el dialog en cualquier `!res.ok`; para 5xx (transient) el user tiene que re-localizar la row y re-abrir. Fix: cerrar solo en 4xx, dejar abierto en 5xx. Score 55. (Review 5)
  9. `pages/mis-solicitudes.tsx:532` — bloque `esConfirmadaAuto` dice "Elegiste un horario disponible" para F1 y F2. Para F2 (noches) es inconsistente con el copy F2 del dialog y del email. Fix: branch por `esReservaAgendaF2` → "Elegiste noches disponibles". Score 70. Alinear junto con el nitpick #4 del email arriba.

- **[P3, revisar frecuencias de crons habilitadas por Vercel Pro]**. Con el upgrade a Pro (2026-08-04, ver CLAUDE.md sección "Plan Vercel"), los crons pueden correr al minuto — antes limitado a 1/día por Hobby. Los crons actuales del proyecto (verificar en `vercel.json`):
    - `/api/cron/recordatorio-reserva` — diario 22:00 UTC. Frecuencia adecuada (recordatorio 24h antes). No requiere cambio.
    - `/api/cron/invitacion-resenas` — schedule actual (verificar). Con Pro, evaluar si mover a horario o cada N horas mejora tasa de respuesta.
    - Cualquier otro cron nuevo puede diseñarse desde cero para la frecuencia que el use case pide, sin restricción de plataforma.
  **Trigger para revisar**: si un use case concreto pide frecuencia > diaria (recordatorio 1h, purge cache, sync incremental). Hasta entonces, no re-tunear crons existentes que ya funcionan.
- **[P2 seguridad, diferido — trigger claro] Advisory lock para servicios con `capacidad_estadia > 1`**. Considerado en ZB4-a del sprint ZONAB-1 (2026-07-31); **bajado a sprint dedicado** porque el escenario no está en uso: staging tiene 0 servicios con `capacidad_estadia > 1` (1 con cap=1, 14 sin estadía; verificado via MCP). El schema F2-1 soporta multi-capacidad (guarderías, hospedaje simultáneo con N mascotas) pero ningún proveedor lo activó todavía. Cuando aparezca, race condition posible: dos tutores reservan la última plaza simultáneamente y ambos INSERTs pasan el pre-check `count < capacidad` porque leen el mismo snapshot. **Fix cuando toque**: `pg_advisory_xact_lock(hashtext(servicio_id::text))` al inicio de la transacción del INSERT del picker F2 (`pages/api/agendamientos/...` — o RPC dedicado). Serializa los INSERTs por servicio a nivel BD sin afectar otros servicios. **Trigger de activación**: monitor SQL `SELECT COUNT(*) FROM servicios_publicados WHERE capacidad_estadia > 1` — cuando pase de 0 → sprint dedicado con: (a) advisory lock, (b) test de carga con 2 clientes concurrentes, (c) contador de rebotes por lock timeout. Anotar deuda en el mismo sprint del primer proveedor que active capacidad > 1.

## Radar de plugins / MCPs (con gatillo definido, no instalar antes)

Herramientas que agregan valor real cuando llegue su gatillo. Instalar antes es distracción. Todos comparten la convención: cero instalación hasta que dispare la condición.

### Instalaciones aprobadas 2026-08-04 (batch de plugins de claude.com/plugins)

Reglas de uso documentadas en `CLAUDE.md` sección "MCPs con acceso a servicios (staging + Vercel)". Trigger: PO+coordinador después de detectar cuello de botella "Ready confirmado" (~30 rondas semanales) + necesidad de segundos revisores para Auditoría Integral #2.

1. **Plugin Vercel (oficial)** — resuelve el cuello de botella "Ready confirmado". Verificación de estado libre; acciones mutantes (redeploy, env vars, dominios, protection, bypass token) SIEMPRE con GO explícito del coordinador por-turno.
2. **Plugin Security Guidance (Anthropic-verified)** — segundo revisor en Auditoría #2 (jueves).
3. **Plugin Code Review (Anthropic-verified)** — segundo revisor en Auditoría #2 (jueves).
4. **Plugin Playwright (oficial)** — habilita módulo "UX Walkthrough Navegado" de Auditoría #2. Credenciales solo staging (Camila / Aldo), PROHIBIDO navegar prod loggeado.
5. **Plugin Chrome DevTools (oficial)** — complemento del walkthrough (cosecha errores consola + Network 4xx/5xx + screenshots de estados rotos).

### No instalados 2026-08-04 (razones registradas)

- **Supabase MCP oficial** — el MCP hospedado actual con disciplina read-only (documentado en CLAUDE.md) funciona. Trigger para reconsiderar: post-lanzamiento, si la superficie del oficial agrega operaciones que el actual no cubre y valen la migración. Hasta entonces, mantener el actual = menos rotación de tooling en periodo pre-lanzamiento.
- **SearchFit SEO (comunitario)** — comunitario, requiere auditoría de procedencia (autor, permisos, historial de contribuciones) antes de considerarlo. Cero urgencia dado que el bundle SEO del triage Auditoría #2 (307→410/404 + sitemap.estado + log info) se resuelve con edits directos al código, sin dependencia externa. Reconsiderar solo si el bundle se prolonga y aparecen tareas SEO recurrentes que un plugin podría automatizar.
- **Plugin `Sentry`** — **GATILLO ACTUALIZADO 2026-08-04**: instalar cuando `Sprint SENTRY-1` esté en prod (batch pre-lanzamiento, ver "Proyectos estructurales"). El plugin sirve para consultar issues de Sentry directamente desde Claude cuando aparezcan en prod — pre-instalación es distracción porque no hay data. Trigger de instalación = primer error real capturado post-`SENTRY-1`.

### Plugins con gatillo (sin instalar aún)

- **Plugin `Design`** (crítica UX + accesibilidad + UX writing) — **GATILLO**: cierre de F2-3-E. Broche de F2 ANTES del merge a prod. Auditoría objetivo: (a) accesibilidad — contraste WCAG, foco de teclado navegable en el picker de rango, labels/aria en inputs de blackouts, tab order en el modal del tutor. (b) UX crítica del flujo completo — reserva de estadía por Camila desde ficha → picker → confirmación → email → cancelación con ventana; editor de blackouts F2-2B; formularios que expusimos en F2-3-D (dialog de cancelación con copy diferenciado F1/F2). Output esperado: hallazgos priorizables, mismo formato que el code-review (score + descartes justificados).
- **Plugin `Frontend Design`** (generación de UI) — **GATILLO**: cuando se ataque alguno de los ítems visuales del backlog (`Styleguide rewrite`, bottom nav móvil si aparece, `Hero rotativo del home`). Condición de uso: domado con los tokens visuales existentes de Pawnecta (`accent` #22C55E / `deep` #134E4A + estados `success/danger/warning/info`) — no rediseña identidad, construye dentro de ella. Instrucción explícita: pasar el snapshot de `pages/styleguide.tsx` como input inicial cada vez que se lo use.
- **Stripe** — GATILLO: la pasarela elegida en el proyecto "Pagos" del roadmap Doctoralia-style resulta ser Stripe (no Transbank Webpay). Instalar recién con esa decisión.

## Sistema visual (referencia — YA COMPLETADO)

- **Rollout de color v2**: emerald → accent (marca). Completo en prod.
- **Sprint de tokens semánticos**: estados → `success` (emerald) / `danger` (red) / `warning` (amber) / `info` (blue). Completo en prod.
- **Dos capas**:
  - Marca: `accent` (#22C55E) / `deep` (#134E4A).
  - Estado: tokens semánticos.
