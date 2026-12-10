# HOME-MOVIL-V2 — fotos de categoría verificadas

**Fecha**: 2026-12-10.
**Contexto**: 7 URLs Unsplash + Pexels entregadas por el PO 2026-12-10 PM para las categorías del home móvil (slider v2). El PO pidió opción (b): abrir cada link, confirmar imagen, reemplazar las que no cumplan. GO para auditor a elegir reemplazo autónomo.

## Resumen verificación (auditor via web-fetch agent, 2026-12-10)

| # | Categoría | URL original PO | Verdict | Autor | Estado |
|---|-----------|-----------------|---------|-------|--------|
| 1 | Paseo de Perros | `UdemCUeugJE` | **REJECT** (hombre visible, tag human/male) | Paul Esch-Laurent (@pinjasaur) | Reemplazo propuesto |
| 2 | Cuidado y Hospedaje | `kyqfZ95P7Ec` | **ACCEPT** (perro brown en sofá, sin persona) | Jamie Street (@jamie452) | OK |
| 3 | Guardería Diurna | `tsR1CPQwt_I` | **REJECT** (tag "human", persona posiblemente visible) | BP Miller (@bp_miller) | Reemplazo propuesto |
| 4 | Veterinario a Domicilio | pexels 6235241 | **REJECT** (vet persona es el sujeto principal) | Tima Miroshnichenko | Sin reemplazo claro |
| 5 | Traslado | `aYHgchNOsGY` | **ACCEPT** (Boston Terrier en auto, sin persona) | Avi Richards | OK |
| 6 | Fotografía de Mascotas | `r_xHtaX3l78` | **ACCEPT** (close-up perro, tilt-shift) | Jamie Street (@jamie452) | OK |
| 7 | Peluquería Canina/Felina | `qwIeh5M8bF8` | **ACCEPT provisional** (dog bath, verificar manos sin cara) | benjamin lehman (@abject) | OK pending check |

## Reemplazos propuestos (verificados, requieren visual check PO)

### #1 Paseo de Perros (reemplazo)

- **URL**: https://unsplash.com/photos/a-golden-retriever-puppy-walks-on-a-leash-outside-v-WVryDsM0I
- **Autor**: Florian Schindler (@flo_raw)
- **Licencia**: Unsplash License (uso comercial libre, sin atribución requerida)
- **Direct**: https://images.unsplash.com/photo-1760615303229-8b32553033a6
- **Verdict**: golden retriever puppy on leash, sin persona en título/tags.

### #3 Guardería Diurna (reemplazo)

- **URL**: https://unsplash.com/photos/group-of-dogs-on-outdoor-play-surface-XQUgAuiR7Dg
- **Autor**: Rebekah Whitney (@bekahgw17)
- **Licencia**: Unsplash License
- **Direct**: https://images.unsplash.com/photo-1787152467585-3b6a11777ebd
- **Verdict**: group of dogs playing en superficie exterior, "My pups at dog daycare". Sin persona en tags.

### #4 Veterinario a Domicilio (sin reemplazo claro)

Búsqueda en Pexels `dog veterinarian` solo arrojó imágenes con vet/staff visible. El tema "veterinario a domicilio" sin persona visible es difícil de encontrar — casi todas las fotos de vet involucran la persona.

**Opciones para el PO**:
- (a) Mantener la foto original aun con persona (vet con delantal, foco en el perro) y aceptar el compromiso.
- (b) Cambiar el ángulo visual de la categoría a un perro con estetoscopio o accesorio médico cercano, sin vet humano.
- (c) Usar ícono Lucide con fondo de color (sin foto) para esta categoría específica mientras aparece una opción.

El auditor recomienda (b) o (c) dado que todo el set debe mantener consistencia visual. Pendiente decisión PO.

## Siguiente paso

Al arrancar HOME-MOVIL-V2 (post landing fotos + CARDS-MOVIL merge):
1. PO confirma los 3 reemplazos arriba (#1, #3, decide #4).
2. Auditor descarga + optimiza a webp (lado mayor 800px, peso ≤120KB cada una, cuadrada 1:1).
3. Guarda en `public/categorias/<slug>.webp`.
4. Update `lib/categorias.ts` o equivalente con los paths.
5. Smoke Playwright del slider renderizando.
