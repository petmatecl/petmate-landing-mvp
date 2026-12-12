# Fotos de categoría — créditos

Sprint HOME-MOVIL-V2 sub-item 1 (2026-12-10) + sprint #344 slider-b iter 2 (2026-12-11, 3 fotos nuevas). Las fotos de categoría visibles en el slider del home móvil, 800x800 webp, descargadas vía `scripts/home-movil-cats-prep.js`.

Verificación del PO (decisiones 2026-12-10):
- Reemplazo URL #1 Paseo (invented ID original) → golden retriever puppy (Florian Schindler).
- Reemplazo URL #3 Guardería (tag human presente) → group of dogs playing (Rebekah Whitney).
- Mantener URL #4 Vet (vet con cara desenfocada en segundo plano) per PO 2026-12-10 "úsala".
- Resto per URLs originales que PO pasó + confirmación web-fetch.

Sprint #344 slider-b iter 2 (2026-12-11, PO GO pre-preview review):
- 3 fotos nuevas Pexels (Adiestramiento, Retratos, Funerarios).
- Etología sin candidato que cumpla "profesional observando con calma" sin ser stock-genérico ni duplicarse con Adiestramiento → mantiene ícono Lucide (SLUG_PHOTOS sin entry).

## Fotos

| archivo | categoría | autor | fuente | licencia |
|---------|-----------|-------|--------|----------|
| `paseos.webp` | Paseo de Perros | Florian Schindler (@flo_raw) | https://unsplash.com/photos/a-golden-retriever-puppy-walks-on-a-leash-outside-v-WVryDsM0I | Unsplash License |
| `cuidado.webp` | Cuidado y Hospedaje | Jamie Street (@jamie452) | https://unsplash.com/photos/brown-short-coated-dog-lying-on-white-couch-kyqfZ95P7Ec | Unsplash License |
| `guarderia.webp` | Guardería Diurna | Rebekah Whitney (@bekahgw17) | https://unsplash.com/photos/group-of-dogs-on-outdoor-play-surface-XQUgAuiR7Dg | Unsplash License |
| `veterinario.webp` | Veterinario a Domicilio | Alexander Mass (@alexandermassph) | https://unsplash.com/photos/e4f87NzUJsU | Unsplash License |
| `traslado.webp` | Traslado | Avi Richards (@avirichards) | https://unsplash.com/photos/boston-terrier-inside-a-vehicle-aYHgchNOsGY | Unsplash License |
| `fotografia.webp` | Fotografía de Mascotas | Jamie Street (@jamie452) | https://unsplash.com/photos/tilt-shift-lens-photography-of-brown-dog-r_xHtaX3l78 | Unsplash License |
| `peluqueria.webp` | Peluquería Canina/Felina | benjamin lehman (@abject) | https://unsplash.com/photos/brown-long-coated-small-dog-qwIeh5M8bF8 | Unsplash License |
| `adiestramiento.webp` | Adiestramiento | Helena Lopes (@helenalopes) | https://www.pexels.com/photo/27177031/ | Pexels License |
| `retratos.webp` | Retratos de Mascotas | Ixchel Aguilar (@ixchelaguilar) | https://www.pexels.com/photo/39135955/ | Pexels License |
| `funerarios.webp` | Servicios funerarios | levsi / levan simonshvili | https://www.pexels.com/photo/38208965/ | Pexels License |

Verificación visual: pendiente — PO revisa en preview post-push del sprint #344 iter 2.

## Siguiente paso (otro PR / sprint)

Actualizar `components/Explore/CategorySlider.tsx` variante `vitrina` para renderizar cada tile con la foto correspondiente al slug. Decisión visual pendiente de PO:
- (a) Cuadrado con foto full + overlay gradiente + label abajo.
- (b) Círculo con foto crop + ring de color familia + label debajo del círculo.
- (c) Combinación: foto en "Todas" + círculos de color en el resto, o viceversa.

La decisión actual del slider (SLIDER-ESTILO iter 4 opción 1 "círculos de color sin casilla" — diciembre 03) sigue vigente para la variante `filtro`. El cambio a fotos sería solo para `vitrina` (home móvil) salvo que PO indique otra cosa.
