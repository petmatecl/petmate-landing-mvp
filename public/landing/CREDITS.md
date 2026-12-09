# /publica — créditos y candidatas de imágenes

**Estado**: sprint PR #311 WIP (2026-12-09). Ninguna foto pin aún. El PO
revisa 2 candidatas por cada slot antes de fijar la elegida. Mientras
el `src` quede `null` en `lib/landingContent.ts`, el componente
renderiza un placeholder sobrio (gradiente accent + ícono Lucide)
que NO rompe el layout.

Reglas (CLAUDE.md > blog-img-unsplash + pedido PO landing 2026-12-09):
- Banco gratuito (Unsplash / Pexels / Pixabay) o fotos propias con permiso escrito.
- Sin IA.
- Preferible persona NO frontal a cámara (sin caras reconocibles de frente).
- Optimizadas (webp/jpg, máx 200-300 KB, lado mayor ≤ 1600 px).
- Alt descriptivo en tuteo, sin emojis.
- Cuadradas o ratio 4:3 (ajustado por object-cover).

---

## Slots pendientes

Cada bloque lleva 2 candidatas. Al seleccionar una, el auditor:
1. Descarga a `public/landing/<slug>.webp`.
2. Pone el path en `lib/landingContent.ts` (`src: '/landing/<slug>.webp'`).
3. Remueve el "sin elegir" + anota link + licencia + autor acá.

### 1. heroA — foto a sangre de hero variante A

Contexto: paseador o cuidador(a) con perro en calle/plaza/casa. Toma de respaldo a espalda del humano. Para fondo con overlay oscuro.

- **Candidata 1**: https://unsplash.com/photos/a-black-dog-on-a-leash-being-walked-by-a-man-UdemCUeugJE — Unsplash License.
- **Candidata 2**: https://unsplash.com/photos/brown-and-white-short-coated-dog-on-brown-sand-during-daytime-vqkqFz8AKZo — Unsplash License.

### 2. heroB — foto a un lado de hero variante B

Contexto: proveedora recibiendo perro en su casa o cuidando gato. Vertical 4:5.

- **Candidata 1**: https://unsplash.com/photos/a-woman-sitting-on-a-couch-with-a-dog-5kY8h3JlzaE — Unsplash License.
- **Candidata 2**: https://unsplash.com/photos/woman-in-black-shirt-holding-brown-and-white-long-coated-small-dog-Qq9QqCSzWrk — Unsplash License.

### 3. seccion1 — "Clientes sin pagar publicidad" (visibilidad local)

Contexto: ilustra "tutores te encuentran por categoría y comuna".

- **Candidata 1**: captura real del mapa / /explorar con chips de categoría (screenshot propio, hacerla con Playwright desde staging).
- **Candidata 2**: https://unsplash.com/photos/a-person-looking-at-a-map-on-a-phone — Unsplash License.

### 4. seccion2_agenda — "Agenda incluida"

Contexto: captura real del panel de agenda del proveedor con horarios configurados (F1 slots por hora + F2 estadía por noche).

- **Candidata 1**: captura Playwright propia desde staging con cuenta QA (`petmatecl+qa-primserv@gmail.com`).
- **Candidata 2**: (misma captura con vista "F2 estadía").

### 5. seccion3_chat — "Chat con tus clientes"

Contexto: captura real del chat entre proveedor y tutor.

- **Candidata 1**: captura Playwright del chat de staging con 2-3 mensajes de muestra (sin PII real).
- **Candidata 2**: (misma captura con vista mobile).

### 6. seccion4_stats — "Estadísticas de tu ficha"

Contexto: captura de las métricas del proveedor en dashboard (visitas + contactos + ...).

- **Candidata 1**: captura Playwright del dashboard proveedor staging.
- **Candidata 2**: (misma captura con rango temporal distinto).

### 7. seccion5_resenas — "Reseñas que te recomiendan"

Contexto: captura real de una ficha con 2-3 reseñas.

- **Candidata 1**: captura Playwright de una ficha staging con reseñas sembradas.
- **Candidata 2**: (recorte más chico, solo el bloque de reseñas).

### 8. seccion6_perfil — "Perfil propio para compartir"

Contexto: captura real del perfil público del proveedor (`/proveedor/[id]`).

- **Candidata 1**: captura Playwright de un perfil staging con 2-3 servicios + sello verificado.
- **Candidata 2**: (misma captura con el link de compartir visible).

### 9. paso1 — "Te registras"

- **Candidata 1**: captura Playwright del formulario de registro corto en mobile.
- **Candidata 2**: (misma captura en desktop).

### 10. paso2 — "Publicas tu servicio"

- **Candidata 1**: captura Playwright del wizard prim-serv-b (paso de categoría).
- **Candidata 2**: (captura del paso de precio).

### 11. paso3 — "Recibes solicitudes"

- **Candidata 1**: captura Playwright de la bandeja de solicitudes del dashboard.
- **Candidata 2**: (captura del detalle de una solicitud).

---

**Siguiente acción**: el PO revisa las candidatas, elige una por slot, el
auditor descarga + optimiza + pin en `lib/landingContent.ts`.
