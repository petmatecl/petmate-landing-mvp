# Gastos periódicos Pawnecta

Última actualización: 2026-12-02. Tipo de cambio referencial: ~930 CLP/USD. Reconfirmar al revisar.

**Convención de precios**: todos los valores USD declarados son **NETOS** (sin IVA). Chile aplica **IVA 19%** sobre servicios digitales extranjeros. Columnas separan monto neto, IVA, total y equivalente CLP. Si algún servicio ya incluye IVA en la tarifa internacional, el PO lo marca en "Notas".

## Tabla de servicios

| Servicio | Para qué se usa | Monto neto | IVA 19% | Total | CLP aprox | Periodicidad | Día cobro | Fecha inicio | Estado | Notas |
|---|---|---|---|---|---|---|---|---|---|---|
| Resend | Emails transaccionales (bienvenida, reservas, recordatorios, nudges) | USD 20 | USD 3.80* | USD 23.80* | ~22.100* | mensual | pendiente PO | 2026-11-24 | activo | Pro plan contratado 2026-11-24 (free al 100% por mix staging/prod). *IVA pendiente confirmación con factura real |
| Vercel | Hosting + preview + cron scheduler + edge CDN | USD 20 | USD 3.80* | USD 23.80* | ~22.100* | mensual | pendiente PO | pendiente PO | activo | Pro plan activo. *IVA pendiente confirmación con factura real |
| ElevenLabs | Voice generation para contenido RRSS (narraciones video IG/TikTok) | USD 6 | USD 1.14 | USD 7.14 | ~6.640 | mensual | pendiente PO | 2026-11-25 | activo | Promo primer mes USD 1 neto. A partir del 2do mes (2026-12-25) tarifa normal. Starter plan |
| Meta Verified Instagram | Verificación cuenta IG @pawnecta | pendiente PO (~USD 12-15 estimado) | ~USD 2.28-2.85 | ~USD 14.28-17.85 | ~13.300-16.600 | mensual | pendiente PO | pendiente PO | activo | PO completa monto exacto |
| CapCut | Edición video RRSS (recortes, subtítulos, efectos, transiciones) | pendiente PO | pendiente | pendiente | pendiente | pendiente PO | pendiente PO | pendiente PO | en evaluación | PO completa monto + plan (Free / Pro / Business) |
| DaVinci AI | Generación de visuales / assets IA (post-producción, upscaling, efectos IA) | pendiente PO | pendiente | pendiente | pendiente | pendiente PO | pendiente PO | pendiente PO | en evaluación | PO completa monto + plan. Posible solape con RunwayML (ver sección "Revisar") |
| RunwayML | Generación video/imagen IA para contenido RRSS | pendiente PO | pendiente | pendiente | pendiente | pendiente PO | pendiente PO | pendiente PO | en evaluación | PO completa monto + plan. Posible solape con DaVinci AI y CapCut IA (ver sección "Revisar") |
| Claude | Potencia el trabajo con el auditor + coordinator | pendiente PO | pendiente | pendiente | pendiente | pendiente PO | pendiente PO | pendiente PO | activo | PO completa plan (Pro / Max) + monto |
| Dominio pawnecta.com | Dominio principal + MX Zoho | ~USD 10/año | ~USD 1.90/año | ~USD 11.90/año | ~11.100/año (~925/mes) | anual | pendiente PO | pendiente PO | activo | Registrador externo a Zoho (Namecheap/Cloudflare/etc., PO completa) |
| Dominios adicionales | Dominios secundarios (si existen) | pendiente PO | pendiente | pendiente | pendiente | pendiente PO | pendiente PO | pendiente PO | pendiente PO | PO lista dominios adicionales + costo c/u |
| Zoho Mail | Buzones @pawnecta.com (contacto, soporte) | USD 0 | USD 0 | USD 0 | 0 | — | — | 2026-11-24 | activo | Free plan. Setup 2026-11-24, contacto@pawnecta.com creado, MX ✓ |
| Supabase | BD + Auth + Storage + Realtime + Edge Functions | USD 0 | USD 0 | USD 0 | 0 | — | — | fundación | activo | Free plan. Trigger upgrade a Pro ~USD 25/mes neto cuando escalen signups (500MB BD o 2GB egress) |
| Sentry | Error monitoring frontend + server + edge | USD 0 | USD 0 | USD 0 | 0 | — | — | fundación | activo | Free plan (ciego). Ya al 100% quota 5k events/mes al 2026-11-24. PO decidió standby indefinido hasta incidente que justifique upgrade a Team USD 29/mes neto. Mitigación: monitoreo manual Vercel Logs |

*Marcadores con asterisco: IVA calculado como estimación con el supuesto "USD declarado es neto". Pendiente confirmación del PO con factura real — algunos proveedores internacionales ya cobran IVA incluido en la tarifa; otros lo agregan en el checkout.

## Total mensual estimado

### Base confirmada (montos conocidos, sin pendientes PO)

| Línea | Neto USD | Con IVA USD | CLP aprox |
|---|---|---|---|
| Resend Pro | 20.00 | 23.80 | 22.100 |
| Vercel Pro | 20.00 | 23.80 | 22.100 |
| ElevenLabs Starter (mes 1 promo) | 1.00 | 1.19 | 1.100 |
| ElevenLabs Starter (mes 2+) | 6.00 | 7.14 | 6.640 |
| Dominio pawnecta.com (prorrateo mensual) | 0.83 | 0.99 | 925 |
| **Total mes 1 (con promo ElevenLabs)** | **41.83** | **49.78** | **~46.225** |
| **Total mes 2+ (ElevenLabs full)** | **46.83** | **55.73** | **~51.765** |

### Total con pendientes del PO completados (estimación amplia)

Pendientes en evaluación o sin monto confirmado: CapCut, DaVinci AI, RunwayML, Claude, Meta Verified, dominios adicionales. Rango estimado: **~USD 30-100/mes neto adicional** según planes elegidos (Claude Max solo ya es USD 100/mes neto). Total mensual con todo activo podría estar en **~USD 85-160 con IVA** (~**79.000-149.000 CLP/mes**).

### Tope mensual del PO

**Pendiente PO definir**. Deja esta línea con el valor cuando lo tenga:

```
Tope mensual (USD con IVA): __________
Tope mensual (CLP):          __________
Diferencia vs total mes 2+:  __________
```

Cuando el PO complete, el auditor recalcula la diferencia automática contra "Total mes 2+" de arriba + totales con pendientes conocidos.

## Revisar — solapamientos funcionales

Servicios que se solapan en función. PO evalúa cuál mantener según costo, calidad de output y curva de aprendizaje:

### Bloque IA de video/imagen para RRSS
- **CapCut** — editor de video con filtros, subtítulos automáticos y efectos. Fuerte en corte rápido mobile-first. Tiene su propia capa de generación IA (CapCut AI) desde 2024.
- **DaVinci AI** — post-producción profesional + motor IA (DaVinci Neural Engine) para upscaling, remover objetos, segmentación. Más técnico que CapCut, mejor para resultados cinema-grade.
- **RunwayML** — generación video/imagen IA pura (text-to-video, image-to-video, Gen-3). Especializado en generación desde scratch, no en edición.

**Pregunta para el PO**: ¿se necesitan los 3 simultáneamente o 1-2 cubren el flow? Posibilidades:
- Si el flow es "editar video grabado con el móvil + subtítulos + efectos simples" → CapCut solo alcanza.
- Si el flow es "generar visuales nuevos desde texto / imagen" → RunwayML sin DaVinci.
- Si el flow es "editar video grabado + upscaling + efectos IA avanzados" → DaVinci AI + CapCut (RunwayML prescindible).
- Los 3 simultáneos solo se justifican si hay capacidad humana para producir en los 3 workflows a la vez.

### Bloque hosting + edge
- **Vercel** + **Supabase** no se solapan (frontend hosting + backend as a service).
- **Zoho Mail** vs posibles alternativas gratuitas (Gmail workspace free, Cloudflare Email Routing). Zoho ya está contratado free, no solape costoso.

### Bloque LLM asistido
- **Claude** — asistente de código + coordinator (sprint planning, revisiones). No tiene reemplazo directo en la caja de herramientas actual.

## Montos aún pendientes del PO

Al 2026-12-02, el auditor espera estos datos del PO para completar la tabla:

- **CapCut**: plan contratado + monto neto + día cobro + fecha inicio.
- **DaVinci AI**: plan contratado + monto neto + día cobro + fecha inicio. Confirmación de que no reemplaza a CapCut o RunwayML.
- **RunwayML**: plan contratado + monto neto + día cobro + fecha inicio. Confirmación de que no reemplaza a DaVinci AI.
- **Claude**: plan (Pro / Max) + monto neto.
- **Dominios adicionales**: lista + costo anual c/u + registrador.
- **Vercel**: fecha de inicio + día cobro mensual.
- **Meta Verified Instagram**: monto exacto + día cobro + fecha inicio.
- **Resend**: día cobro mensual (contratado 2026-11-24).
- **ElevenLabs**: día cobro mensual.
- **Confirmación IVA**: Resend + Vercel con factura real (primer cargo post-contratación).

Cuando el PO complete estos datos, el auditor actualiza esta tabla + recalcula totales + compara contra el tope mensual.

## Triggers de revisión

- Revisar esta tabla cada 3 meses O al dispararse un trigger de upgrade.
- Actualizar inmediatamente al contratar nuevo servicio recurrente.
- Documentar decisión de upgrade/downgrade con fecha + motivo en la línea correspondiente.
- Si el tope mensual se excede por 2 ciclos consecutivos → revisar prioridades de servicios "en evaluación" o "activos sin uso real" y cancelar.

## Deudas relacionadas en BACKLOG

- RESEND-STAGING-SPLIT (MEDIA, post-launch): separar cuota staging de prod para evitar gastar quota prod en tests.
- Trigger upgrade Sentry Team (USD 29/mes neto) → gatillar solo si incidente real post-launch justifica salir del ciego.
- Confirmación IVA Resend + Vercel: PO revisa factura real del primer cargo post-contratación y marca "IVA incluido" o "IVA neto + 19%" en la tabla.
