# Gastos periódicos Pawnecta

Última actualización: 2026-12-05. Tipo de cambio referencial: ~930 CLP/USD. Reconfirmar al revisar.

**Convención de precios**: todos los valores USD declarados son **NETOS** (sin IVA). Chile aplica **IVA 19%** sobre servicios digitales extranjeros. Columnas separan monto neto, IVA, total y equivalente CLP. Si algún servicio ya incluye IVA en la tarifa internacional, el PO lo marca en "Notas".

---

## De pago (10 servicios con cargo recurrente o anual)

| Servicio | Plan | Para qué se usa | Monto neto | IVA 19% | Total | CLP aprox | Periodicidad | Día cobro | Fecha inicio | Estado | Notas |
|---|---|---|---|---|---|---|---|---|---|---|---|
| Vercel | Pro | Hosting + preview + cron scheduler + edge CDN | USD 20 | USD 3.80* | USD 23.80* | ~22.100* | mensual | pendiente PO | pendiente PO | activo | Pro plan activo. *IVA pendiente confirmación con factura real |
| Supabase | Pro | BD + Auth + Storage + Realtime + Edge Functions + backups | pendiente PO (~USD 25 estimado) | ~USD 4.75 | ~USD 29.75 | ~27.600 | mensual | pendiente PO | 2026-11-07 | activo | Upgrade a Pro confirmado "fin de semana 07-08 noviembre" (CLAUDE.md § Lanzamiento). PO completa monto real |
| Resend | Pro | Emails transaccionales (bienvenida, reservas, recordatorios, nudges) | USD 20 | USD 3.80* | USD 23.80* | ~22.100* | mensual | pendiente PO | 2026-11-24 | activo | Contratado 2026-11-24 (free al 100% por mix staging/prod). *IVA pendiente confirmación con factura real |
| Meta Verified Instagram | Individual | Verificación cuenta IG @pawnecta | pendiente PO (~USD 12-15 estimado) | ~USD 2.28-2.85 | ~USD 14.28-17.85 | ~13.300-16.600 | mensual | pendiente PO | pendiente PO | activo | PO completa monto exacto |
| ElevenLabs | Starter | Voice generation para contenido RRSS (narraciones video IG/TikTok) | USD 1 mes 1 / USD 6 mes 2+ | USD 0.19 / 1.14 | USD 1.19 / 7.14 | ~1.100 / ~6.640 | mensual | pendiente PO | 2026-11-25 | activo | Promo primer mes USD 1 neto. A partir del 2do mes (2026-12-25) tarifa normal USD 6 neto |
| CapCut | pendiente PO | Edición video RRSS (recortes, subtítulos, efectos, transiciones) | pendiente PO | pendiente | pendiente | pendiente | pendiente PO | pendiente PO | pendiente PO | activo | PO completa plan + monto. Solape posible con DaVinci AI y RunwayML (ver "Revisar") |
| RunwayML | pendiente PO | Generación video/imagen IA para contenido RRSS | pendiente PO | pendiente | pendiente | pendiente | pendiente PO | pendiente PO | pendiente PO | activo | PO completa plan + monto. Solape posible con DaVinci AI (ver "Revisar") |
| DaVinci AI | pendiente PO | Post-producción + motor IA (upscaling, remover objetos, segmentación) | pendiente PO | pendiente | pendiente | pendiente | pendiente PO | pendiente PO | pendiente PO | activo | PO completa plan + monto. Solape posible con CapCut IA y RunwayML (ver "Revisar") |
| Claude | pendiente PO (Pro / Max) | Asistente de código + coordinator (sprint planning, revisiones) | pendiente PO | pendiente | pendiente | pendiente | pendiente PO | pendiente PO | pendiente PO | activo | PO completa plan + monto. Claude Max solo es USD 100/mes neto |
| Dominios | — | pawnecta.com + dominios adicionales si los hay | ~USD 10/año (base) + pendiente PO (adicionales) | ~USD 1.90/año | ~USD 11.90/año | ~11.100/año (~925/mes) | anual | pendiente PO | pendiente PO | activo | Registrador externo a Zoho (Namecheap/Cloudflare/etc., PO completa). PO lista dominios adicionales + costo c/u si tiene más |

*Marcadores con asterisco: IVA calculado como estimación con el supuesto "USD declarado es neto". Pendiente confirmación del PO con factura real.

---

## Gratis hoy (6 servicios sin costo con riesgo de pasar a pago si superan el plan)

Riesgo = el uso supera el límite del plan free → el proveedor fuerza upgrade o apaga la cuenta. Columna "Límite / trigger" lista el umbral que dispara el salto.

| Servicio | Plan | Para qué se usa | Límite / trigger | Estado | Notas |
|---|---|---|---|---|---|
| Google Flow | Free | Automatización workflows (uso declarado por PO, no referenciado en codebase hoy) | Pendiente PO describir el uso + límite del plan free | activo | PO completa detalle de uso |
| GitHub | Free | Repo privado `petmate-landing-mvp` + GitHub Actions (CI, workflow schedules) | GitHub Actions: 2000 min/mes privados free. CI diario (~5 min) + Playwright on push (~8 min) → consumo típico actual ~400-800 min/mes. Riesgo: si frecuencia de pushes se duplica o se activan más workflows programados | activo | Monitor en Settings → Billing → Actions minutes del repo |
| Sentry | Free (ciego) | Error monitoring frontend + server + edge | **Al 100% del plan free al 2026-11-24** (quota 5k events/mes consumida). **Decisión PO**: standby indefinido, NO subir a Team (USD 29/mes neto) hasta incidente real que justifique salir del ciego | activo con nota | Mitigación: monitoreo manual Vercel Logs + Vercel Deployment logs |
| Zoho Mail | Free | Buzones @pawnecta.com (contacto, soporte) | 5 usuarios o 5 GB/usuario. Hoy 1-2 buzones ocupados. Riesgo bajo | activo | Setup 2026-11-24, contacto@pawnecta.com creado, MX ✓, uso en RRSS bios + footer |
| UptimeRobot | pendiente PO | Monitor uptime público de pawnecta.com (monitor externo redundante a Vercel) | pendiente PO describir plan + cantidad de checks | pendiente PO | PO completa si lo tiene activo + plan |
| Upstash | pendiente PO (Free esperado por comments del código) | Redis Global para rate limit server-side (`@upstash/redis` en `lib/rateLimit.ts`) | **Free tier Upstash Redis**: 10 000 comandos/día + 256 MB storage. Uso actual estimado bajo (rate limit solo dispara en signup / auth paths). Riesgo: si tráfico sube 10× o se usa Redis para más cosas (cache, pub/sub) → upgrade a Pay-as-you-go | activo esperado | PO confirma plan vigente. Credenciales en Vercel env (`UPSTASH_REDIS_REST_URL` + `UPSTASH_REDIS_REST_TOKEN`) |

---

## Total mensual estimado

### Base confirmada (montos conocidos de "De pago", sin pendientes PO)

| Línea | Neto USD | Con IVA USD | CLP aprox |
|---|---|---|---|
| Vercel Pro | 20.00 | 23.80 | 22.100 |
| Resend Pro | 20.00 | 23.80 | 22.100 |
| ElevenLabs Starter (mes 1 promo) | 1.00 | 1.19 | 1.100 |
| ElevenLabs Starter (mes 2+) | 6.00 | 7.14 | 6.640 |
| Dominio pawnecta.com (prorrateo mensual) | 0.83 | 0.99 | 925 |
| **Total mes 1 (ElevenLabs promo, sin pendientes)** | **41.83** | **49.78** | **~46.225** |
| **Total mes 2+ (ElevenLabs full, sin pendientes)** | **46.83** | **55.73** | **~51.765** |

### Total con pendientes del PO completados (rango estimado)

Pendientes de confirmar monto: Supabase Pro (~USD 25), Meta Verified (~USD 12-15), CapCut, RunwayML, DaVinci AI, Claude (Pro USD 20 / Max USD 100), dominios adicionales. Rango agregado estimado: **~USD 55-200/mes neto** según planes elegidos.

Total mensual con todo activo:
- **Piso** (todos los pendientes en plan mínimo): ~USD 100 neto → ~USD 119 con IVA → **~110 000 CLP/mes**.
- **Techo** (todos los pendientes en plan máximo + Claude Max): ~USD 250 neto → ~USD 297 con IVA → **~276 000 CLP/mes**.

### Tope mensual del PO

**Pendiente PO definir**. Cuando lo tenga, reemplazar los placeholders:

```
Tope mensual (USD con IVA): __________
Tope mensual (CLP):          __________
Diferencia vs mes 2+ base:   __________
Diferencia vs techo:         __________
```

El auditor recalcula la diferencia automática cuando el PO entregue el tope + los montos pendientes.

---

## Cobros reales por mes

Tabla separada de los montos de lista (arriba). Registra lo **efectivamente cobrado** al PO cada mes, para comparar contra lo presupuestado y detectar sorpresas (cargos no esperados, créditos adicionales, upgrade silente de plan).

### Noviembre 2026

| Servicio | Fecha cargo | Monto USD cobrado | Nota |
|---|---|---|---|
| Runway AI | 2026-11-20 | 15.00 | Primero de 3 cargos del mes. PO confirma si es el plan o crédito adicional |
| Runway AI | 2026-11-20 | 9.49 | Segundo cargo mismo día. PO confirma si es crédito adicional |
| Runway AI | 2026-11-24 | 36.36 | Tercer cargo del mes. PO confirma si es el plan o crédito adicional |
| **Runway AI subtotal nov** | | **60.85** | **3 cargos**. Deuda: PO entrega plan vigente + desglose crédito adicional vs cuota del plan |
| ElevenLabs | 2026-11-25 | 1.19 | Primer mes (promo Starter USD 1 + IVA 19% USD 0.19). Alineado con tabla de arriba. Desde dic 2026 se espera USD 7.14 (Starter normal USD 6 + IVA USD 1.14) |
| **Total noviembre 2026** | | **62.04** | Solo cargos conocidos. Pendientes del mes abajo |

**Pendientes del mes para completar la tabla** (PO recoge de su resumen):

- **CapCut** — plan + monto cobrado + fecha.
- **DaVinci AI** — plan + monto cobrado + fecha.
- **Claude** — plan + monto cobrado + fecha.
- **Supabase Pro** — monto real de la factura de noviembre (upgrade confirmado "fin de semana 07-08 noviembre").
- **Resend Pro** — monto real del primer cargo post-contratación (2026-11-24). Confirmación si llegó cobrado en noviembre o diferido al ciclo de diciembre.
- **Meta Verified Instagram** — monto cobrado + fecha.
- **Dominios** — pawnecta.com + adicionales si hubo renovación en noviembre.

Cuando el PO complete estos datos, el auditor cierra la tabla + calcula Total noviembre 2026 real + lo compara contra el estimado "Total mes 1" de la sección anterior (USD 49.78 con IVA).

---

## Revisar — solapamientos funcionales

Servicios que se solapan en función. PO evalúa cuál mantener según costo, calidad de output y curva de aprendizaje.

### Bloque IA de video/imagen para RRSS

- **CapCut** — editor de video con filtros, subtítulos automáticos, efectos. Fuerte en corte rápido mobile-first. Capa IA propia (CapCut AI) desde 2024.
- **DaVinci AI** — post-producción profesional + motor IA (DaVinci Neural Engine) para upscaling, remover objetos, segmentación. Técnico, cinema-grade.
- **RunwayML** — generación video/imagen IA pura (text-to-video, image-to-video, Gen-3). Especializado en generación desde cero.

**Pregunta para el PO**: ¿los 3 simultáneos o 1-2 cubren el flow?
- Flow "editar video del móvil + subtítulos + efectos simples" → **CapCut solo** alcanza.
- Flow "generar visuales nuevos desde texto / imagen" → **RunwayML** sin DaVinci.
- Flow "editar grabado + upscaling + efectos IA avanzados" → **DaVinci AI + CapCut** (RunwayML prescindible).
- Los 3 simultáneos solo se justifican si hay capacidad humana para producir en los 3 workflows a la vez.

### Bloque monitor uptime

- **Vercel** ya expone health del deploy en Dashboard + Runtime Logs.
- **UptimeRobot** si está activo agrega monitor externo (ping público desde fuera de Vercel). Riesgo de sobreposición: si el único check de UptimeRobot es GET `/` cada 5 min y Vercel ya cubre eso vía Analytics, el valor marginal es bajo. Mantener solo si UptimeRobot alertea a canal separado del Telegram del smoke-prod-diario.

### Bloque LLM asistido

- **Claude** — asistente de código + coordinator (sprint planning, revisiones). Sin reemplazo directo en la caja de herramientas actual.

---

## Montos aún pendientes del PO

Al 2026-12-02, el auditor espera estos datos del PO para completar la tabla:

- **Supabase Pro**: monto real neto de la factura + día cobro.
- **Meta Verified Instagram**: monto exacto + día cobro + fecha inicio.
- **CapCut**: plan + monto neto + día cobro + fecha inicio.
- **DaVinci AI**: plan + monto neto + día cobro + fecha inicio. Confirmación de que no reemplaza a CapCut o RunwayML.
- **RunwayML**: plan + monto neto + día cobro + fecha inicio. Confirmación de que no reemplaza a DaVinci AI.
- **Claude**: plan (Pro / Max) + monto neto.
- **Dominios adicionales**: lista + costo anual c/u + registrador.
- **Vercel**: fecha de inicio + día cobro mensual.
- **Resend**: día cobro mensual (contratado 2026-11-24).
- **ElevenLabs**: día cobro mensual.
- **Confirmación IVA**: Resend + Vercel con factura real (primer cargo post-contratación).
- **Google Flow**: uso declarado + plan vigente.
- **UptimeRobot**: plan vigente + cantidad de checks activos.
- **Upstash**: plan vigente (si pasó de free a Pay-as-you-go por volumen).

Cuando el PO complete estos datos, el auditor actualiza esta tabla + recalcula totales + compara contra el tope mensual.

---

## Triggers de revisión

- Revisar esta tabla cada 3 meses O al dispararse un trigger de upgrade.
- Actualizar inmediatamente al contratar nuevo servicio recurrente.
- Documentar decisión de upgrade/downgrade con fecha + motivo en la línea correspondiente.
- Si el tope mensual se excede por 2 ciclos consecutivos → revisar prioridades de servicios activos sin uso real y cancelar.
- Si un servicio "Gratis hoy" se acerca al 80% del límite del plan free → agregar "Trigger upgrade a evaluar" en la fila + alertar al PO.

---

## Deudas relacionadas en BACKLOG

- RESEND-STAGING-SPLIT (MEDIA, post-launch): separar cuota staging de prod para evitar gastar quota prod en tests.
- Trigger upgrade Sentry Team (USD 29/mes neto) → gatillar solo si incidente real post-launch justifica salir del ciego.
- Confirmación IVA Resend + Vercel: PO revisa factura real del primer cargo post-contratación y marca "IVA incluido" o "IVA neto + 19%" en la tabla.
- UPSTASH-QUOTA-MONITOR (bajo, post-launch): si el rate limit dispara más veces de lo previsto, agregar instrumentación de `comandos/día` para anticipar salto a Pay-as-you-go.
