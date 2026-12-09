# LANDING-PROVEEDORES /publica — Propuesta

**Sprint**: Bloque D item 8 (cola activa PO 2026-12-07). Pendiente del PO (GO PO para implementar).
**Alcance**: landing SEO + destino de ads para registro de proveedores.
**Estado**: plan + mockup conceptual + estimación. No se escribe código hasta GO explícito del PO.

---

## 1. Motivación

Hoy los ads de campañas Meta/Google de adquisición de proveedores aterrizan en `https://www.pawnecta.com/register?rol=proveedor` o en el home. Ninguno de los dos funciona como **landing dedicada**:

- **Home** (`/`) habla a tutores primero (hero + "Encuentra el servicio ideal"). Un proveedor que llega desde un anuncio "Publica tu servicio en Pawnecta" ve una página que no responde a su intención.
- **`/register?rol=proveedor`** salta directo al wizard de 4 pasos. Sin contexto previo (qué es Pawnecta, cuánto cuesta, cómo paga, cuánto tarda en publicar). El drop-off de los proveedores que llegan sin contexto de la plataforma debería ser alto.

Gap: página `/publica` que vende la propuesta de valor al proveedor + CTA al registro.

---

## 2. Audiencia + intención

- **Fuente**: ads Meta / Google con copy tipo "Publica tus servicios para mascotas en Pawnecta" / "¿Eres paseadora, cuidadora o groomer? Súmate".
- **Intención**: entender qué es Pawnecta + qué gana al registrarse + cómo arranca.
- **Acción esperada**: click en CTA "Publica tu servicio" → wizard `/register?rol=proveedor&src=publica`.

---

## 3. Estructura de la landing

Secciones (orden importa — top-to-bottom conversion):

### 3.1 Hero — "Publica tus servicios para mascotas en Pawnecta"

- Headline: "Comparte lo que haces. Encuentra tus próximos clientes."
- Sub: "Súmate a la red chilena de cuidadores, paseadores, groomers, veterinarios y adiestradores. Gratis mientras creces."
- CTA primario: `Publicar mi servicio` → `/register?rol=proveedor&src=publica` (botón ancho mobile, prominent desktop).
- Imagen o ilustración acompañante (opcional): Lucide `Dog` + `Users` monocromático sobre fondo suave, o foto real del banco Unsplash (persona con perro).

### 3.2 Beneficios (3-4 cards sin emojis)

- **Visibilidad local**: "Aparece en las búsquedas de tutores en tu comuna. Hoy Pawnecta llega a <N> comunas de la RM y Valparaíso."
- **Agenda sin fricción**: "Configura tus horarios y las tutoras reservan con un click. Cero chat para coordinar hora y día."
- **Perfil verificado**: "Sube tu carnet y obtén el badge de identidad verificada. +confianza del tutor → +reservas."
- **Sin comisiones por ahora**: "No cobramos comisión en el lanzamiento. Las transacciones las coordinas directo con la tutora."

Cada card: ícono Lucide + title + 2 líneas body. Grid 2x2 desktop, stack 1-col mobile.

### 3.3 Cómo funciona — 3 pasos

1. **Regístrate**: "Email + contraseña. Un wizard corto te pide datos básicos. 2 minutos." *(nota: item 7 REGISTRO-CORTO mejoraría aún más este paso.)*
2. **Publica tu servicio**: "Elige categoría, sube fotos, pon precio y describe. Tu ficha queda activa inmediatamente."
3. **Recibe reservas**: "Tutora encuentra tu ficha → reserva en tu agenda → te notificamos por email. Coordinas el detalle por WhatsApp o chat."

### 3.4 Prueba social (si hay)

- "Ya somos <N> proveedores publicados en Chile." (dato dinámico desde `COUNT(*) FROM proveedores WHERE estado='aprobado'`).
- Logos de categorías cubiertas (adiestramiento, cuidado, etología, fotografía, guardería, paseos, peluquería, retratos, traslado, veterinario).
- Opcional: testimonios reales (si el PO tiene de proveedores activos). Sin fotos de caras (regla blog aplicable acá).

### 3.5 FAQ (expand/collapse — 4-6 items)

- ¿Cuánto cuesta publicar?
- ¿Cómo cobro a las tutoras?
- ¿Qué pasa si tengo varios servicios?
- ¿Cómo se verifica mi identidad?
- ¿Cómo cancelo una reserva?
- ¿Puedo tener agenda distinta para cada servicio?

Respuestas cortas (1-3 líneas). Linkean a `/privacidad`, `/terminos`, o documentación cuando aplique.

### 3.6 CTA final — repetir el primario

- "¿Listo para empezar?" + botón `Publica tu servicio`.
- Link secundario: "¿Eres tutora buscando servicios? Explora Pawnecta." → `/explorar`.

### 3.7 Footer estándar

Mismo footer del site (pages/privacidad, contacto, términos).

---

## 4. SEO + OG tags

```tsx
<Head>
    <title>Publica tu servicio para mascotas en Pawnecta</title>
    <meta name="description" content="Súmate a la red chilena de cuidadores, paseadores, groomers, veterinarios y adiestradores de mascotas. Gratis mientras creces. Publica tu servicio en minutos." />
    <meta property="og:title" content="Publica tus servicios para mascotas en Pawnecta" />
    <meta property="og:description" content="Comparte lo que haces. Encuentra tus próximos clientes." />
    <meta property="og:image" content="https://www.pawnecta.com/og-publica.png" />
    <link rel="canonical" href="https://www.pawnecta.com/publica" />
</Head>
```

OG image: diseño propio con hero + CTA, formato 1200x630. Reutilizar el style del hero B si existe.

---

## 5. Instrumentación GA4 + Meta Pixel

- **Page view** `landing_publica_view`: dispara al mount.
- **CTA primario click** `landing_publica_cta_click` con `cta_position: 'hero'|'final'`.
- **FAQ expand** `landing_publica_faq_open` con `faq_id: 'costo'|'cobro'|'servicios'|...`.
- **Meta Pixel**: `ViewContent` al mount + `Lead` cuando el user click CTA (homologar con `trackContact`-style client-side sin PII).
- **Atribución campaña**: integra con item 9 ORIGEN-REGISTROS — `?utm_source=meta&utm_campaign=lanzamiento&src=publica` se captura al mount + persiste sessionStorage.

---

## 6. Archivos a tocar

- **`pages/publica.tsx`**: nuevo. Componente de página con las 7 secciones.
- **`components/Publica/Hero.tsx`**: hero propio (NO reusar `HeroVariantB` del home; audiencia distinta).
- **`components/Publica/Beneficios.tsx`**: grid 4 cards.
- **`components/Publica/ComoFunciona.tsx`**: 3 pasos horizontal.
- **`components/Publica/FAQ.tsx`**: expand/collapse (reusar `<details>` HTML o shadcn si existe).
- **`public/og-publica.png`**: OG image 1200x630, diseño propio.
- **`pages/sitemap.xml.ts`** (si existe) + `robots.txt`: incluir `/publica` indexable.
- **`e2e/specs/publica/golden.spec.ts`**: smoke — page carga + CTA visible + click redirige a `/register?rol=proveedor&src=publica` + counts desde DB prod (COUNT `proveedores` aprobados).
- **`next.config.js`**: redirect del `/para-proveedores` / `/proveedor-nuevo` / variantes históricas a `/publica` (preserva link equity SEO si alguien linkeó antes).

---

## 7. Dependencias + bloqueos

- **Bloqueo soft**: item 9 ORIGEN-REGISTROS. Sin la captura de UTM en sessionStorage + persistencia en BD, la landing funciona pero no mide bien qué ad trajo a quién. **Decisión alternativa**: lanzar la landing primero (semana 1) + añadir atribución cuando item 9 aterrice (semana 2+).
- **Bloqueo soft**: item 7 REGISTRO-CORTO. El wizard de 4 pasos sigue siendo fricción. La landing baja el drop-off pre-wizard pero no lo elimina. **Decisión alternativa**: landing + wizard de hoy = mejor que home + wizard. Item 7 amplifica.
- **Bloqueo hard**: ninguno. La landing puede escribirse hoy con el wizard actual.

---

## 8. Estimación

- **Diseño + copy final**: 1h PO (define claims, decide testimonios sí/no, decide imagen hero).
- **Código**: ~1 día.
  - Páginas + componentes (6h).
  - OG image + sitemap + redirects (1h).
  - GA4 + Meta Pixel (30 min).
  - E2E spec golden (1h).
- **QA + ajustes**: 2h.

**Total**: 1.5-2 días desde GO del PO.

---

## 9. Riesgos

- **Mensaje off**: el copy debe hablar al proveedor correcto (no genérico). Si lanzamos con copy genérico, la landing convierte menos que el home. Mitigación: PO revisa + ajusta copy antes del merge.
- **Conflicto con home**: si el home ya está cambiando (hero B, grilla filtrable, items recientes), la landing debe diferenciarse visualmente. Mitigación: hero propio con imagen o ilustración distinta al home.
- **Mantenimiento**: cada vez que cambie la propuesta (ej. se habilitan comisiones), hay 2 lugares para actualizar (home + /publica). Mitigación: inicialmente duplicamos; cuando haya 3+ landings SEO (categorías) consolidamos en un componente de "beneficios proveedor" reusable.

---

## 10. Entregable por fases (si el PO prefiere dividir)

- **Fase 1 (sprint chico ~0.5 día)**: página `/publica` con hero + beneficios + CTA + sitemap. Sin FAQ, sin testimonios, sin GA4, sin OG dedicada. Captura tráfico con copy base.
- **Fase 2 (~0.5 día)**: FAQ + ComoFunciona + GA4 + Meta Pixel + OG dedicada. Optimiza conversión.
- **Fase 3 (~0.5 día post item 9)**: integración atribución campañas via sessionStorage.

---

**Decisión pendiente del PO**:

1. **GO al scope completo** o **GO fase 1 (MVP sin FAQ/pixel)**.
2. **Copy** (headline + sub + beneficios) — revisado por PO antes del merge.
3. **Imagen hero** (ilustración, Unsplash, o placeholder con Lucide).
4. **Timing**: pre-lanzamiento ads (bloquea campañas) o post-lanzamiento (ads al home por ahora)?
5. **Interacción con item 9**: bloquea o paraleliza?

Sin GO explícito, este documento queda como propuesta en `docs/sprints/` + entrada en BACKLOG > PEDIDOS DIRECTOS DEL PO.
