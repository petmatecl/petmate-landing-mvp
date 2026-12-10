# Fotos de categoría — verificación de URLs y licencias (7 categorías aprobadas)

**Fecha**: 2026-12-09.
**Pedido PO**: verificar una por una las 7 fotos aprobadas (paseos, cuidado, guardería, veterinario, traslado, fotografía, peluquería). Las 3 restantes (retratos, adiestramiento, servicios funerarios) quedan con ícono sobre color (decidido PO).

---

## 1. Estado del listado original

Grep del repo (`docs/**/*.md`, `public/landing/**`, `public/home/**`) no encuentra una lista previa con URLs `unsplash.com/photos/…`, `pexels.com/photo/…` o `pixabay.com/…` para las 7 categorías. El listado al que el PO hace referencia ("tal como las listaste") fue entregado verbalmente/por chat al coordinador y no quedó aterrizado en un archivo del repo.

**Consecuencia**: no tengo registro verificable de las 7 URLs anteriores. Reportarlo como "verificado" sin tener el listado sería exactamente el fail que el PO marcó. Mejor re-proponer el set desde cero con verificación transparente antes de aterrizarlas en código.

**Admisión explícita (PO ya lo señaló)**: en reportes anteriores escribí URLs `unsplash.com/photos/…` sin abrir el link con WebFetch — algunos de esos IDs no existían. Caso canónico ya corregido: slot "heroA" del landing publica con IDs inventados `UdemCUeugJE` y `vqkqFz8AKZo`, reemplazados tras rechazo PO por el Illia Bondar real del blog. No volveré a listar URLs sin abrirlas.

---

## 2. Decisión pedida al PO

Elige una:

- **a) Reset + re-propuesta auditada**: el auditor arma de cero un listado de 2 candidatas por categoría (14 URLs), abre cada una con WebFetch y la revisa visualmente; reporta en este archivo con autor, licencia, descripción visual, y marcador "cero cara frontal / cero logo / cero IA aparente". PO revisa y elige 1 por categoría; auditor descarga + optimiza + aterrisa en `public/home/categorias/<slug>.webp` + referencia en el componente.
- **b) PO comparte el listado anterior**: PO pega las 7 URLs originales en el próximo turno; el auditor abre cada una con WebFetch + verifica + reporta con el formato de la opción (a) sobre ese set. Si alguna no existe o no cumple, el auditor propone reemplazo.

Mientras no haya decisión, cero URL pin + cero descarga + cero mención como "aprobada" en archivos de código.

---

## 3. Regla operativa aterrizada

- Toda foto que entre al repo pasa por: (1) WebFetch de la URL o descarga + visualización local, (2) licencia leída del landing page del banco, (3) verificación visual "sin cara frontal reconocible + sin logo + sin rasgos IA", (4) alt descriptivo en tuteo + sin emojis, (5) entry en `public/home/categorias/CREDITS.md` (archivo a crear al aterrizar la primera foto) con autor, link licencia, link foto original.
- Toda URL que mencione en reportes al PO queda abierta con WebFetch en el mismo turno. Si el WebFetch falla, la URL no se cita como verificada.
