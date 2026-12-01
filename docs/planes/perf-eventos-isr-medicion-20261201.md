## perf-eventos-isr — medición antes/después

**Fecha baseline**: 2026-12-01 (pre-merge PR perf-eventos-isr).
**Base**: `https://www.pawnecta.com`.
**Patrón**: F5 ISR (`getStaticProps + revalidate: 300` + on-demand revalidate on create/edit/delete).

### Baseline PRE (getServerSideProps vigente)

| Ruta | Corridas | TTFB mediana | Cache |
|---|---|---|---|
| `/eventos` | 5 | **~770 ms** (590-900 ms) | 5/5 MISS |
| `/eventos/[id]` | 5 | **~520 ms** (500-800 ms) | 5/5 MISS |

Comando base:
```bash
for i in 1 2 3 4 5; do
  t=$(curl -sS -o /dev/null -w "%{time_starttransfer}" https://www.pawnecta.com/eventos)
  c=$(curl -sS -D - -o /dev/null https://www.pawnecta.com/eventos | grep -i "^x-vercel-cache")
  echo "run $i: ttfb=${t}s | $c"
  sleep 1
done
```

### Expected POST-merge

| Ruta | TTFB target | Cache target | Mecanismo |
|---|---|---|---|
| `/eventos` | ~50-100 ms HIT / ~200 ms STALE | 1 MISS + 4 HIT/STALE | Edge cache ISR 300s, HIT hasta revalidate on-demand o 5 min TTL |
| `/eventos/[id]` | ~50-100 ms HIT / ~200 ms STALE | 1 MISS + 4 HIT/STALE | Edge cache ISR 300s + `fallback: blocking` genera path en primer hit |

**Mediciones POST-merge** (a completar tras merge):

| Ruta | Corridas | TTFB mediana | Cache | Δ TTFB |
|---|---|---|---|---|
| `/eventos` | 5 | TBD | TBD | TBD |
| `/eventos/[id]` | 5 | TBD | TBD | TBD |

### Verificación on-demand revalidation

Flow a validar post-merge (admin):

1. `/admin/eventos/nuevo` → crear evento, save → `revalidateEvento()` dispara → `/eventos` refresca con el evento nuevo + `/eventos/{id}` renderiza.
2. `/admin/eventos/[id]/editar` → cambiar nombre, save → revalidate → `/eventos` + `/eventos/{id}` reflejan el cambio inmediato.
3. `/admin/eventos` → click borrar (soft delete `deleted_at`) → revalidate → `/eventos` deja de mostrar el evento + `/eventos/{id}` responde 404 inmediato.

Sin revalidate, el cache stale sirve hasta 300s. Con revalidate, el próximo hit es fresh.

### Trazabilidad

- Plan origen: [docs/planes/velocidad-pages-publicas-20261127.md § /eventos](velocidad-pages-publicas-20261127.md).
- Patrón F5: [docs/planes/perf-f5-isr-medicion-20261127.md](perf-f5-isr-medicion-20261127.md).
- Endpoint: [pages/api/revalidate/evento.ts](../../pages/api/revalidate/evento.ts).
- Helper client: [lib/revalidate.ts:revalidateEvento](../../lib/revalidate.ts).
