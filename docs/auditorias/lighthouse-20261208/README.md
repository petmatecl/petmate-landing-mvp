# Lighthouse prod 2026-12-08

Reporte resumen: [reporte-20261208.md](reporte-20261208.md).

Los JSONs crudos (`{url}-{factor}-run1.json`, ~8k líneas c/u) no se commitean al repo por tamaño (~50k líneas totales). Regenerar vía:

```bash
for p in "" "explorar/?comuna=santiago" "servicio/EXAMPLE-UUID" "register"; do
  name=$(echo "$p" | tr '/' '-' | tr -d '?' | sed 's/--*/-/g' | sed 's/^-//' | sed 's/-$//')
  [ -z "$name" ] && name=home
  npx lighthouse "https://www.pawnecta.com/$p" --output=json --quiet \
    --output-path="docs/auditorias/lighthouse-20261208/$name-mobile-run1.json"
  npx lighthouse "https://www.pawnecta.com/$p" --preset=desktop --output=json --quiet \
    --output-path="docs/auditorias/lighthouse-20261208/$name-desktop-run1.json"
done
```

Ejecutado una vez en 2026-12-08 con los scores reportados en el .md. Los culprits (imagen hero sin `priority`, bloque evaluaciones sin altura reservada en loading) están identificados a partir de los audits `lcp-discovery-insight` / `layout-shifts`.
