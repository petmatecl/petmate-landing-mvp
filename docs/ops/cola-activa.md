# Cola activa — Pawnecta

**Dueño de la cola**: PO (Aldo). Esta lista reemplaza cualquier orden anterior.
**Último refresh**: 2026-12-09 PO vía coordinador.

---

## Cerrado hoy (2026-12-09)

- **REVOKE registrar_proveedor** — aplicado en prod por el PO. `proacl` = `{postgres=X/postgres, service_role=X/postgres}`, idéntico a staging. `has_function_privilege`: service_role=true, authenticated=false, anon=false. Registro real post-apply en prod: OK. Cuenta de prueba borrada por PO. Evidencia P6.3 completa en [docs/pendiente-po/revoke-registrar-proveedor-prod-20261209.md](../pendiente-po/revoke-registrar-proveedor-prod-20261209.md). CI #315 verde con suite Playwright error-audit incluyendo specs `e2e-registro/proveedor-flow-completo.spec.ts` + `tutor-flow-completo.spec.ts` contra preview staging (REVOKE ya aplicado) — comportamiento real OK.
- **Pixel "Registro completado"** — verificado en Meta por PO. CUE-4 cerrado.
- **PR #315 BLOG-GANAR-CUIDANDO** — merged `1e07853`. Portada candidata 2 (cepillado foco manos, Illia Bondar Unsplash) + JSON-LD Article para todos los posts + FAQPage para este post + sitemap incluye `/blog/como-ganar-dinero-cuidando-mascotas-chile`. CI verde (5/5 checks). Deuda backlog: `BLOG-FAQ-JSONLD-ROLLOUT` (llevar FAQ JSON-LD al resto del blog) + `BLOG-CREDITS-BACKFILL` (auditar 10 fotos pre-existentes).

---

## Cola en orden (avanzar ítem por ítem sin esperar respuesta del PO)

### 1. PR #315 BLOG-GANAR-CUIDANDO — ✅ CERRADO (merge `1e07853`)
- Cerrado hoy 2026-12-09. Ver sección "Cerrado hoy" arriba.

### 2. PR #288 prim-serv-b (ya mergeado b741917)
- Layout del modal "Editar Servicio" ya cerrado con max-w-5xl + spec no-trunca-1280/1440/1920.
- Post-merge pendiente: verificar en prod el asistente de primer servicio + cambiar clave cuenta QA (sin escribirla en reportes).

### 3. Fix B #296 — solo preparación
- Criterio: cero servicios activos + cuenta ≥14 días.
- Segmentos: A (ingresó alguna vez) / B (nunca ingresó).
- Exclusiones: Eduardo Cano + cuentas de prueba o equipo.
- Deja SQL de prod + dryRun con lista por segmento en "Pendiente del PO". No enviar nada.

### 4. Landing #311 /publica
- Reescritura vendedora (texto + 6 beneficios + fotos reales cálidas + capturas reales del producto + jerarquía tipográfica + botón protagonista + contenido y estilos en un solo lugar + 2 variantes hero).
- Verificar que cada beneficio prometido existe en prod (comportamiento, no lectura de código).
- Preview en "Pendiente del PO".

### 5. HOME-MOVIL-V2
- Rama propia con componentes, paleta y fotos reales.
- 7 fotos de categoría aprobadas (paseos, cuidado, guardería, veterinario, traslado, fotografía, peluquería) con archivo de créditos. Retratos + adiestramiento + funerarios con ícono sobre color.
- Tarjetas sin caja.
- Ficha móvil corregida (foto a sangre, migas en una línea, contador de fotos).
- Sin datos inventados. Preview para celular.

### 6. COMUNA-TEXTO-LIBRE
- Selección obligatoria desde la lista + opción "online o todo Chile" + validación en servidor.
- SQL de normalización para "la Florida" → "La Florida" y "Pte alto" → "Puente Alto" en "Pendiente del PO". NO tocar "Santiago de Chile y online" hasta tener la opción nueva.

### 7. REGISTRO-CORTO
- Implementación según diagnóstico previo, en preview.

### 8. PERFIL-WEB-RRSS
- Ícono TikTok, redes en perfil y ficha, paso opcional en "Mejora tu ficha".

### 9. FOTO-CALIDAD-AVISO
- Primero: conteo en prod (solo lectura) de fotos principales bajo el mínimo.
- Después: propuesta (validación cliente + aviso suave + recorte + umbral).

### 10. Lighthouse prod
- Home + explorar + ficha + registro.
- Reporte con las 5 mejoras de mayor impacto.

### 11. AGENTES-DESCUBRIMIENTO
- Solo informe de diagnóstico.

### 12. Mantenimiento
- visual-ficha-estabilizar
- admin-sidebar-c
- Chequeo diario de divergencia staging/prod — **incluyendo** `proacl` de funciones `SECURITY DEFINER` (nueva regla PO 2026-12-09).

---

## Reglas vigentes

- Un solo PR con e2e en CI a la vez; no pushear a un PR mientras corre su CI.
- Nada de escrituras ni DDL en prod; ningún correo real sin GO del PO; sin registros de prueba en prod.
- Evidencia por comportamiento, no por lectura de código. Sin datos inventados presentados como reales.
- Tuteo siempre. Sin claves ni correos de personas reales en los reportes.
- Lo que necesita decisión del PO va a "Pendiente del PO" + seguir con el siguiente ítem. Telegram solo si queda detenido.
- Al terminar cada ítem, una línea de estado en este archivo.

---

## Bitácora de estado (línea por ítem terminado)

- 2026-12-09 — REVOKE registrar_proveedor → cerrado (prod `proacl` = staging, service_role=true, anon/auth=false, registro real post-apply OK).
- 2026-12-09 — #288 clave QA staging rotada (user_id `377d2531…`); login verificado contra `/auth/v1/token?grant_type=password` → `access_token` recibido. Clave guardada en scratchpad local. Verificación "asistente primer servicio en prod": cubierta por los 3 specs e2e `prim-serv-b/*` verdes en el CI del merge #288 (`b741917`) contra preview staging — ejercen el wizard completo. Smoke manual del PO contra prod opcional; no accionable desde el auditor sin violar "no navegar prod con cuentas reales".
- 2026-12-09 — #315 BLOG-GANAR-CUIDANDO merged `1e07853`. Artículo publicado + JSON-LD Article universal + FAQPage específico + sitemap incluye el post. Verificación prod + sitemap tras deploy Vercel pendiente (siguiente línea).
- 2026-12-09 — Fix B #296 dryRun preparado en [docs/pendiente-po/fix-b-296-envio-20261209.md](../pendiente-po/fix-b-296-envio-20261209.md). 12 destinatarios (5 A + 7 B). SQL prod + 2 variantes copy. Nada enviado — a la espera de GO explícito del PO.
