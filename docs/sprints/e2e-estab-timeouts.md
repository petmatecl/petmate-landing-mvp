# e2e-estab — diagnóstico + fix de los reruns P11 recurrentes

**Pedido PO 2026-12-03**: tras 4 reruns P11 autónomos consumidos en el mismo día (en 4 PRs distintos, en 4 specs distintos ajenos al PR, todos verdes en runs cercanos), dejar de tratar como casos aislados y encontrar la causa común.

## Los 4 fails

| PR | Branch | Spec que timeout | Duración vs mediana | Firma |
|---|---|---|---|---|
| #266 | cron-runs | `producto-2/s2-pestanas.spec.ts` | mediana ~pocos segundos, fail varios × | timeout de locator |
| #271 | cron-health | `pii-nombre-publico/superficies-publicas.spec.ts:200 [PII-03]` | **beforeAll 60s exceeded** | hook timeout resolviendo UUIDs via Supabase anon |
| #161 | ga4-tutor-f2 | `f2-2b/s3-round-trip.spec.ts:45` | 23.9s vs mediana 9-11s (~2.4×) | `expect(locator).toBeVisible() failed` |
| #279 | revalid-desac | `f2-3/s6-cancelacion-dentro-ventana.spec.ts:92` | 17.6s vs mediana 2.7-3.7s (~5×) | `expect(locator).toBeVisible() failed` |

## Patrón común

En TODOS:

1. **El PR NO toca el flow del spec que falla** (cron-runs, cron-health, ga4-tutor-f2, revalid-desac tocan infra/analytics/revalidate; los specs rotos son explorar cards, bloqueos, cancelación F2).
2. **El spec pasa verde en 3+ runs recientes cercanos** (contemporáneos: mismo día, otros PRs).
3. **La firma es timeout de locator o beforeAll** (no error funcional, no assertion falsa).
4. **La duración del test fallado es 2-5× la mediana reciente** → algo lo ralentizó.

## Dónde se va el tiempo (diagnóstico de los traces)

Los traces no pude descargarlos todos (una vez rerun verde Playwright no preserva artifacts del fail anterior), pero los logs de steps dan la señal:

- **Warmup actual** (`e2e-error-audit.yml:233-252` suite rápida + `:446-499` suite F2): hace 1 hit HTTP curl a 6 (rápido) / 4 (F2) paths con 500ms de gap entre cada uno. **Total ~3-4s de calentamiento**.
- **Setup authenticate.ts**: fixture login proveedor + tutor en paralelo, 3 intentos cada uno con `waitForURL(30000ms)` por intento. En runs verdes, `AUTH-RETRY proveedor attempt 1 succeeded in 1268ms` + tutor `1402ms` — la primera vez OK.
- **Primer spec de la suite**: ya hereda el preview "tibio" + Supabase con pool caliente — pasa fluido.
- **Spec medio o tardío (los 4 que fallaron)**: al minuto 2+ de la suite, Vercel puede haber reciclado la instancia serverless del endpoint que el spec hitea (Vercel suele reciclar ~15-20s tras la última invocación de la lambda específica) → cold start de nuevo + el tocol de 10s de `expect.timeout` ya no basta para el render + `toBeVisible()` falla por timeout.

**Hipótesis de causa raíz**: el warmup de 1 pase pre-suite amortiza SOLO la primera ola de requests. Specs tardíos encuentran el preview cold otra vez. Agravado por 2 workers paralelos compitiendo por el pool de conexiones de Supabase staging (fixtures de setup, cleanup).

## Fix estructural (este PR)

1. **Warmup ampliado a 2 pases consecutivos** (suite rápida + F2 ya tenía 2 pases pero sin ping Supabase). Mantiene calentadas las lambdas de los endpoints clave por más tiempo pre-suite.
2. **Ping Supabase staging** antes de arrancar Playwright — HTTP GET a `/rest/v1/categorias_servicio?select=slug&limit=1` con la anon key. Precalienta el pool de conexión del proyecto → primer fixture authenticate no paga cold connection.

**Fuera de alcance de este PR** (deuda futura si no basta):
- `gotoWithRetry` helper que reintenta `page.goto` cuando falla por timeout en `beforeAll/beforeEach`. Deuda si los reruns vuelven después del fix de warmup.
- Subir `expect.timeout` de 10s a 15s. Más defensivo pero penaliza mediana de test healthy. Primero medir si warmup solo basta.
- Workers=1 forzado en suite rápida (hoy 2). Último recurso — dobla el wall-time.

## Costo del problema que resuelve

Cada rerun P11 iter 1 consume ~15-20min de wall-time de cola (step Playwright 15min + setup previo 1-2min). 4 reruns hoy = **~1h de cola perdida**. Fix de 2 passes + 1 curl Supabase cuesta ~5s extra por setup, ganancia estimada ~15min de wall-time por run fallido evitado.

## Verificación

Sin e2e propio (el fix es del CI mismo). El criterio de éxito es **empírico sobre los próximos ~10 runs**: si la tasa de reruns P11 autónomos por timeout cae a <10% de los runs, el fix está funcionando. Si persiste → agregar gotoWithRetry + bajar workers a 1.
