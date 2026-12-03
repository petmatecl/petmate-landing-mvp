# SLIDER-CATEGORIAS — seed staging para capturas (idempotente)

**Fecha**: 2026-12-01.
**Alcance**: sembrar 8 proveedores + 8 servicios en staging con nombres y fotos realistas para las capturas 1280×800 + 360×640 del PR #261 slider rediseñado.
**Requisito PO**: evitar que las capturas muestren servicios `e2e-f2-3-...` + conteo artificial "403 profesionales".

## Operativa

1. Aplicar el bloque SQL idempotente de abajo en staging via MCP (o Supabase Studio SQL Editor como `postgres`).
2. Build local rama slider-cat: `npm run build && npm run start`.
3. `.env.local` apuntando a staging — el build lee staging + ve los 8 nuevos.
4. Playwright MCP contra `http://localhost:3000/` + `/explorar` en 1280×800 y 360×640. Capturar `home` completo (hero + slider + franjas + eventos) + `/explorar` mobile.
5. Adjuntar al PR + SendUserFile.
6. Tras GO del PO + merge: el seed queda en staging sin dañar nada (`es_ejemplo=true` permite filtrar).

## Bloque SQL seed (idempotente)

```sql
-- SLIDER-SEED staging 2026-12-01 — 8 proveedores + 8 servicios de ejemplo.
-- UUIDs determinísticos con prefix 77777777- para idempotencia + cleanup rápido.
-- Marca `es_ejemplo=true` en proveedores para filtrado opcional.
-- auth.users: UUIDs con prefix 88888888-

BEGIN;

INSERT INTO auth.users (id, instance_id, email, encrypted_password, email_confirmed_at, created_at, updated_at, aud, role)
VALUES
  ('88888888-0000-0000-0000-000000000001', '00000000-0000-0000-0000-000000000000', 'seed-slider-01@pawnecta.local', 'xxx', NOW(), NOW(), NOW(), 'authenticated', 'authenticated'),
  ('88888888-0000-0000-0000-000000000002', '00000000-0000-0000-0000-000000000000', 'seed-slider-02@pawnecta.local', 'xxx', NOW(), NOW(), NOW(), 'authenticated', 'authenticated'),
  ('88888888-0000-0000-0000-000000000003', '00000000-0000-0000-0000-000000000000', 'seed-slider-03@pawnecta.local', 'xxx', NOW(), NOW(), NOW(), 'authenticated', 'authenticated'),
  ('88888888-0000-0000-0000-000000000004', '00000000-0000-0000-0000-000000000000', 'seed-slider-04@pawnecta.local', 'xxx', NOW(), NOW(), NOW(), 'authenticated', 'authenticated'),
  ('88888888-0000-0000-0000-000000000005', '00000000-0000-0000-0000-000000000000', 'seed-slider-05@pawnecta.local', 'xxx', NOW(), NOW(), NOW(), 'authenticated', 'authenticated'),
  ('88888888-0000-0000-0000-000000000006', '00000000-0000-0000-0000-000000000000', 'seed-slider-06@pawnecta.local', 'xxx', NOW(), NOW(), NOW(), 'authenticated', 'authenticated'),
  ('88888888-0000-0000-0000-000000000007', '00000000-0000-0000-0000-000000000000', 'seed-slider-07@pawnecta.local', 'xxx', NOW(), NOW(), NOW(), 'authenticated', 'authenticated'),
  ('88888888-0000-0000-0000-000000000008', '00000000-0000-0000-0000-000000000000', 'seed-slider-08@pawnecta.local', 'xxx', NOW(), NOW(), NOW(), 'authenticated', 'authenticated')
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.proveedores (
  id, auth_user_id, nombre, apellido_p, nombre_publico, tipo_entidad, tipo_perfil, estado,
  comuna, foto_perfil, es_ejemplo, bio
) VALUES
  ('77777777-0000-0000-0000-000000000001', '88888888-0000-0000-0000-000000000001',
    'Catalina', 'Soto', 'Catalina Soto', 'persona_natural', 'servicios', 'aprobado',
    'Providencia', 'https://images.unsplash.com/photo-1544005313-94ddf0286df2?w=400',
    true, 'Cuidadora certificada con 5 años de experiencia. Mi casa es cat-friendly.'),
  ('77777777-0000-0000-0000-000000000002', '88888888-0000-0000-0000-000000000002',
    'Felipe', 'Rojas', 'Felipe Rojas', 'persona_natural', 'servicios', 'aprobado',
    'Ñuñoa', 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=400',
    true, 'Paseo grupal e individual, zona centro. Caminatas de hasta 90 minutos.'),
  ('77777777-0000-0000-0000-000000000003', '88888888-0000-0000-0000-000000000003',
    'Pet Salon', 'Montt', 'Pet Salon Montt', 'empresa', 'servicios', 'aprobado',
    'Las Condes', 'https://images.unsplash.com/photo-1583337130417-3346a1be7dee?w=400',
    true, 'Peluquería canina y felina. Baño, corte, deshedding y uñas.'),
  ('77777777-0000-0000-0000-000000000004', '88888888-0000-0000-0000-000000000004',
    'Dra. María', 'Hernández', 'Dra. María H.', 'persona_natural', 'servicios', 'aprobado',
    'Vitacura', 'https://images.unsplash.com/photo-1559839734-2b71ea197ec2?w=400',
    true, 'Médico veterinaria a domicilio. Consultas, vacunas, controles.'),
  ('77777777-0000-0000-0000-000000000005', '88888888-0000-0000-0000-000000000005',
    'Diego', 'Fuentes', 'Diego Fuentes', 'persona_natural', 'servicios', 'aprobado',
    'La Reina', 'https://images.unsplash.com/photo-1587300003388-59208cc962cb?w=400',
    true, 'Adiestrador canino profesional. Obediencia básica y avanzada.'),
  ('77777777-0000-0000-0000-000000000006', '88888888-0000-0000-0000-000000000006',
    'Hotel Guau', 'Capital', 'Hotel Guau', 'empresa', 'servicios', 'aprobado',
    'Lo Barnechea', 'https://images.unsplash.com/photo-1587300003388-59208cc962cb?w=400',
    true, 'Guardería diurna + hospedaje. Juegos, paseos y siestas supervisadas.'),
  ('77777777-0000-0000-0000-000000000007', '88888888-0000-0000-0000-000000000007',
    'Paula', 'Gutiérrez', 'Paula G.', 'persona_natural', 'servicios', 'aprobado',
    'Providencia', 'https://images.unsplash.com/photo-1554692936-24b80a9c32ab?w=400',
    true, 'Fotografía profesional de mascotas. Sesiones en exterior o estudio.'),
  ('77777777-0000-0000-0000-000000000008', '88888888-0000-0000-0000-000000000008',
    'Paz Final', 'Despedidas', 'Paz Final', 'empresa', 'servicios', 'aprobado',
    'Santiago', 'https://images.unsplash.com/photo-1520523839897-bd0b52f945a0?w=400',
    true, 'Servicios funerarios para mascotas. Cremación y acompañamiento del duelo.')
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.servicios_publicados (
  id, proveedor_id, categoria_id, titulo, descripcion, precio_desde, unidad_precio,
  comuna, comunas_cobertura, activo, fotos
) VALUES
  ('77777777-1111-0000-0000-000000000001', '77777777-0000-0000-0000-000000000001',
    'ce7090fb-6130-4c5f-bd62-615f1b357403',
    'Cuidado hogar amigable para gatos',
    'Hospedo tu gato en mi casa durante tu viaje. Ambiente tranquilo, mimos y actualización diaria con foto.',
    18000, 'por noche',
    'Providencia', ARRAY['Providencia','Ñuñoa','Las Condes'],
    true,
    ARRAY['https://images.unsplash.com/photo-1514888286974-6c03e2ca1dba?w=800']),
  ('77777777-1111-0000-0000-000000000002', '77777777-0000-0000-0000-000000000002',
    '2e69f9a9-e3ae-462e-af95-76efe5f575f7',
    'Paseos grupales 60 min — Ñuñoa',
    'Grupos de máximo 4 perros. Siempre con correa, agua y premios. Horarios AM y PM.',
    8000, 'por paseo',
    'Ñuñoa', ARRAY['Ñuñoa','Providencia'],
    true,
    ARRAY['https://images.unsplash.com/photo-1587300003388-59208cc962cb?w=800']),
  ('77777777-1111-0000-0000-000000000003', '77777777-0000-0000-0000-000000000003',
    '95cbe75d-2859-47f8-880d-b1a2232f3177',
    'Peluquería full — baño + corte + uñas',
    'Baño hipoalergénico, corte raza o personalizado, limado de uñas y limpieza de oídos.',
    22000, 'por sesión',
    'Las Condes', ARRAY['Las Condes','Vitacura','La Reina'],
    true,
    ARRAY['https://images.unsplash.com/photo-1583337130417-3346a1be7dee?w=800']),
  ('77777777-1111-0000-0000-000000000004', '77777777-0000-0000-0000-000000000004',
    '521c0345-9e47-4d55-98cf-79be0c162ee7',
    'Veterinaria a domicilio — consulta general',
    'Consulta en tu casa. Evita el estrés del traslado. Vacunas y controles incluidos.',
    35000, 'por consulta',
    'Vitacura', ARRAY['Vitacura','Lo Barnechea','Las Condes'],
    true,
    ARRAY['https://images.unsplash.com/photo-1559839734-2b71ea197ec2?w=800']),
  ('77777777-1111-0000-0000-000000000005', '77777777-0000-0000-0000-000000000005',
    '3b56bd34-6b19-46b0-950a-382f787822c4',
    'Adiestramiento positivo 4 sesiones',
    'Método reforzamiento positivo. Obediencia básica: sentado, echado, venir al llamado.',
    120000, 'por paquete',
    'La Reina', ARRAY['La Reina','Ñuñoa','Peñalolén'],
    true,
    ARRAY['https://images.unsplash.com/photo-1587300003388-59208cc962cb?w=800']),
  ('77777777-1111-0000-0000-000000000006', '77777777-0000-0000-0000-000000000006',
    '876a01ae-bae8-43fb-96a3-0b4f716fee32',
    'Guardería día — supervisada 8 horas',
    'De 9 a 17. Juegos en grupo pequeño, descanso, paseo en el patio. Snack incluido.',
    15000, 'por día',
    'Lo Barnechea', ARRAY['Lo Barnechea','Vitacura'],
    true,
    ARRAY['https://images.unsplash.com/photo-1586671267731-da2cf3ceeb80?w=800']),
  ('77777777-1111-0000-0000-000000000007', '77777777-0000-0000-0000-000000000007',
    'b699a112-8c4d-4ae6-ba7b-e5a15fcb5cdc',
    'Sesión fotográfica exterior 1 hora',
    'Sesión en parque o lugar favorito de tu mascota. 15 fotos editadas entregadas por drive.',
    80000, 'por sesión',
    'Providencia', ARRAY['Providencia','Las Condes','Vitacura'],
    true,
    ARRAY['https://images.unsplash.com/photo-1554692936-24b80a9c32ab?w=800']),
  ('77777777-1111-0000-0000-000000000008', '77777777-0000-0000-0000-000000000008',
    'c92e3f09-21e6-4a1c-9af8-fbae7bac55c4',
    'Cremación individual con despedida',
    'Cremación individual, urna madera y servicio de despedida íntimo. Acompañamiento emocional.',
    180000, 'por servicio',
    'Santiago', ARRAY['Santiago','Providencia','Ñuñoa','Las Condes'],
    true,
    ARRAY['https://images.unsplash.com/photo-1520523839897-bd0b52f945a0?w=800'])
ON CONFLICT (id) DO NOTHING;

COMMIT;

-- Verificación post-apply:
SELECT 'proveedores_seed' AS metric, COUNT(*)::text AS valor FROM public.proveedores WHERE id::text LIKE '77777777-%'
UNION ALL
SELECT 'servicios_seed', COUNT(*)::text FROM public.servicios_publicados WHERE id::text LIKE '77777777-1111-%';
-- Esperado: 8 / 8.
```

## Cleanup (post-capturas, opcional)

```sql
-- Cleanup cascade: DELETE auth.users dispara cascade a proveedores y
-- servicios_publicados (via FK on delete cascade).
DELETE FROM auth.users WHERE id::text LIKE '88888888-0000-0000-0000-%';
-- Verify
SELECT COUNT(*) FROM public.proveedores WHERE id::text LIKE '77777777-%';
-- Esperado: 0
```

El seed queda en staging por default (idempotente — re-correrlo no duplica). Cleanup solo si contamina futuros smokes.

## Datos de referencia

Las URLs Unsplash usadas están en el whitelist CSP (`images.unsplash.com` whitelisted en `next.config.js:headers`). Query `?w=400` y `?w=800` rinden servidos por Unsplash CDN en tamaños optimizados.

Mapeo foto → categoría coherente para el ojo (mascota viendo cámara, cachorro peluqueado, veterinaria con animal, etc.).

## Checklist pre-captura

- [ ] SQL seed aplicado en staging (verify 8/8).
- [ ] Rama slider-cat pusheada (post-cache-fichas merge).
- [ ] Preview Vercel READY (polling hasta que responda 200).
- [ ] `npm run build && npm run start` local rama slider-cat.
- [ ] `.env.local` apunta a staging (verify con `NEXT_PUBLIC_SUPABASE_URL`).
- [ ] Playwright MCP viewport 1280×800:
  - [ ] `localhost:3000/` — scroll a slider + franjas visibles. Captura.
  - [ ] `localhost:3000/` — click categoría "Cuidado y Hospedaje" → verify filter in-place. Captura.
  - [ ] `localhost:3000/` — click "Etología y Conducta" → verify estado vacío. Captura.
- [ ] Viewport 360×640:
  - [ ] `localhost:3000/` — scroll a slider. Captura.
  - [ ] `localhost:3000/explorar` — slider mobile + click filtro. Captura.
- [ ] SendUserFile las 5 capturas al PO.
- [ ] Telegram `urgency=decision` con los 7 cambios + **mención movimiento widget Eventos**.
- [ ] Esperar GO visual PO → merge.
