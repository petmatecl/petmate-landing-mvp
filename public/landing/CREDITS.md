# /publica — créditos y candidatas de imágenes

**Estado**: sprint landing-fotos (2026-12-10). 4 fotos verified y pin
(heroA, heroB, seccion1 peluquería, seccion5 traslado). seccion2/3/4
(agenda/chat/stats) + seccion6 (perfil) + pasos siguen con placeholder
color+ícono hasta que haya capturas reales de staging (siguiente sub-
sprint). seccion3 (vet) rejected por cara frontal visible — queda con
placeholder.

Verificación visual del auditor (Read del .jpg descargado antes de
pin): heroA sin cara visible (toma a espalda), heroB solo manos, seccion1
sin cara visible (manos con tijeras solamente), seccion5 solo perro en
auto (sin persona).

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

### 1. heroA — foto a sangre de hero variante A — PINNED

- **Archivo**: `public/landing/hero-a.webp` (176.5 KB, 1600x1067 webp q78).
- **Fuente**: https://www.pexels.com/photo/unrecognizable-person-walking-pack-of-dogs-in-park-7210535/
- **Autor**: Blue Bird (Pexels).
- **Licencia**: Pexels License (uso comercial libre, atribución recomendada no obligatoria).
- **Fecha consulta**: 2026-12-10.
- **Verificación visual**: paseador llevando 4 perros con correas en parque soleado; solo torso visible, SIN cara (cropped above shoulder); vestimenta neutra; cero logos/marcas.

### 2. heroB — foto a un lado de hero variante B — PINNED

- **Archivo**: `public/landing/hero-b.webp` (115.8 KB, 1200x1500 webp q80).
- **Fuente**: https://unsplash.com/photos/RmuJbMY0u-4
- **Autor**: Vinícius Costa (@viniciusnevescosta).
- **Licencia**: Unsplash License.
- **Fecha consulta**: 2026-12-10.
- **Verificación visual**: manos acariciando la cabeza de un perro feliz al sol; SOLO manos visibles, cero cara; perro real sin rasgos artificiales; cero logos.

### 3. seccion1 — "Clientes sin pagar publicidad" (visibilidad local) — PINNED

- **Archivo**: `public/landing/seccion1-peluqueria.webp` (53.7 KB, 1200x900 webp q80).
- **Fuente**: https://unsplash.com/photos/LpK2xddrElI
- **Autor**: Buddy AN (@stbuddyp).
- **Licencia**: Unsplash License.
- **Fecha consulta**: 2026-12-10.
- **Verificación visual**: peluquero recortando pelo de poodle blanco con tijeras profesionales; SOLO manos del peluquero visibles (sin cara); perro real; fondo de peluquería con cercado/escritorio; cero logos.
- **Nota**: aunque el slot se llama "seccion1" por el beneficio "Clientes sin pagar publicidad", la foto ilustra un servicio concreto (peluquería) cumpliendo el pedido PO 2026-12-10 "2-3 fotos de servicios distintos en las secciones alternadas".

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

### 7. seccion5_resenas — "Reseñas que te recomiendan" — PINNED (servicio variedad)

- **Archivo**: `public/landing/seccion2-traslado.webp` (51.9 KB, 1200x900 webp q80).
- **Fuente**: https://www.pexels.com/photo/dog-on-the-backseat-in-the-car-9217953/
- **Autor**: Mau Torres V (@mauroignaciotorres).
- **Licencia**: Pexels License (uso comercial libre).
- **Fecha consulta**: 2026-12-10.
- **Verificación visual**: perro grande (parece mastín/boxer) asomándose desde el baúl de un auto con equipaje visible abajo; SIN persona; perro real; cero logos/marcas.
- **Nota**: slot "seccion5_resenas" del componente, foto reasignada a servicio "traslado" (segundo del par de 2 servicios variedad pedidos por PO). El beneficio textual "Reseñas que te recomiendan" en la landing queda; la foto ilustra la diversidad de servicios, no el beneficio específico.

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
