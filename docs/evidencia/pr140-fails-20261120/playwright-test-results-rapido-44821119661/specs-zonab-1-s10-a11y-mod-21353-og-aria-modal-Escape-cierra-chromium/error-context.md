# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: specs/zonab-1/s10-a11y-modales-batch.spec.ts >> ZB1 S10 — a11y kbd sobre modales migrados >> Modal "Ficha del Proveedor" (admin): role=dialog + aria-modal + Escape cierra
- Location: e2e/specs/zonab-1/s10-a11y-modales-batch.spec.ts:25:9

# Error details

```
Test timeout of 60000ms exceeded.
```

```
Error: locator.click: Test timeout of 60000ms exceeded.
Call log:
  - waiting for locator('button[title="Ver Perfil"]').first()
    - locator resolved to <button title="Ver Perfil" class="p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-700 rounded-lg transition-colors tooltip">…</button>
  - attempting click action
    2 × waiting for element to be visible, enabled and stable
      - element is visible, enabled and stable
      - scrolling into view if needed
      - done scrolling
      - element is outside of the viewport
    - retrying click action
    - waiting 20ms
    2 × waiting for element to be visible, enabled and stable
      - element is visible, enabled and stable
      - scrolling into view if needed
      - done scrolling
      - element is outside of the viewport
    - retrying click action
      - waiting 100ms
    110 × waiting for element to be visible, enabled and stable
        - element is visible, enabled and stable
        - scrolling into view if needed
        - done scrolling
        - element is outside of the viewport
      - retrying click action
        - waiting 500ms

```

# Page snapshot

```yaml
- generic [active] [ref=e1]:
  - generic [ref=e3]:
    - region "Notifications alt+T"
    - link "Saltar al contenido principal" [ref=e4] [cursor=pointer]:
      - /url: "#main-content"
    - banner [ref=e5]:
      - generic [ref=e6]:
        - link [ref=e7] [cursor=pointer]:
          - /url: /
          - img "Pawnecta" [ref=e8]
        - generic [ref=e11]:
          - generic [ref=e12]: Buscar servicios o proveedores
          - textbox "Buscar servicios" [ref=e13]:
            - /placeholder: Busca por servicio o nombre del proveedor...
        - navigation "Navegación principal" [ref=e14]:
          - link "Blog" [ref=e15] [cursor=pointer]:
            - /url: /blog
          - link "Explorar servicios" [ref=e16] [cursor=pointer]:
            - /url: /explorar
          - button "Notificaciones" [ref=e18] [cursor=pointer]
          - button "Menu de usuario (Admin)" [ref=e24] [cursor=pointer]:
            - generic [ref=e25]: AS
            - generic [ref=e26]: Admin
            - generic [ref=e27]: Admin
    - main [ref=e30]:
      - generic [ref=e32]:
        - complementary [ref=e33]:
          - generic [ref=e39]:
            - heading "Admin" [level=2] [ref=e40]
            - paragraph [ref=e41]: Pawnecta
          - tablist "Secciones de administración" [ref=e42]:
            - link "Métricas" [ref=e43] [cursor=pointer]:
              - /url: /admin?tab=dashboard
            - link "Conversión" [ref=e47] [cursor=pointer]:
              - /url: /admin?tab=conversion
            - link "Moderación" [ref=e52] [cursor=pointer]:
              - /url: /admin?tab=moderacion
            - link "Proveedores" [ref=e56] [cursor=pointer]:
              - /url: /admin?tab=proveedores
            - link "Feedback" [ref=e63] [cursor=pointer]:
              - /url: /admin?tab=feedback
            - link "Métricas detalle" [ref=e68] [cursor=pointer]:
              - /url: /admin/metricas-proveedores
            - link "Evaluaciones" [ref=e74] [cursor=pointer]:
              - /url: /admin/evaluaciones
            - link "Notificaciones" [ref=e78] [cursor=pointer]:
              - /url: /admin/notificaciones
            - link "Volver al Sitio" [ref=e83] [cursor=pointer]:
              - /url: /
        - main [ref=e87]:
          - generic [ref=e89]:
            - generic [ref=e90]:
              - heading "Gestión de Proveedores" [level=1] [ref=e91]
              - paragraph [ref=e95]: Panel administrativo de perfiles
            - generic [ref=e96]:
              - generic [ref=e98]:
                - radiogroup "Filtro por estado" [ref=e99]:
                  - radio "todos" [checked] [ref=e100] [cursor=pointer]
                  - radio "pendiente" [ref=e101] [cursor=pointer]
                  - radio "aprobado" [ref=e102] [cursor=pointer]
                  - radio "suspendido" [ref=e103] [cursor=pointer]
                  - radio "rechazado" [ref=e104] [cursor=pointer]
                  - radio "placeholder" [ref=e105] [cursor=pointer]
                - generic [ref=e106]:
                  - textbox "Buscar nombre o RUT..." [ref=e111]
                  - combobox [ref=e112]:
                    - option "Más recientes primero" [selected]
                    - option "Más antiguos primero"
                    - option "Orden alfabético"
                    - option "Agrupar por estado"
              - table [ref=e115]:
                - rowgroup [ref=e116]:
                  - row [ref=e117]:
                    - columnheader "Proveedor" [ref=e118]
                    - columnheader "Ubicación" [ref=e119]
                    - columnheader "Registro" [ref=e120]
                    - columnheader "Estado" [ref=e121]
                    - columnheader "Acciones" [ref=e122]
                - rowgroup [ref=e123]:
                  - row [ref=e124]:
                    - cell [ref=e125]:
                      - generic [ref=e131]:
                        - paragraph [ref=e132] [cursor=pointer]: Estefania Romero
                        - paragraph
                    - cell [ref=e133]:
                      - paragraph [ref=e134]: Calama
                    - cell [ref=e135]:
                      - paragraph [ref=e136]: 27-08-2026
                    - cell "Aprobado" [ref=e137]
                    - cell [ref=e142]:
                      - generic [ref=e143]:
                        - button "Marcar placeholder" [ref=e144] [cursor=pointer]
                        - button "Ver Perfil" [ref=e145] [cursor=pointer]
                        - button "Suspender" [ref=e149] [cursor=pointer]
                  - row [ref=e150]:
                    - cell [ref=e151]:
                      - generic [ref=e157]:
                        - paragraph [ref=e158] [cursor=pointer]: Edgardo Socias
                        - paragraph
                    - cell [ref=e159]:
                      - paragraph [ref=e160]: San Joaquín
                    - cell [ref=e161]:
                      - paragraph [ref=e162]: 25-08-2026
                    - cell "Aprobado" [ref=e163]
                    - cell [ref=e168]:
                      - generic [ref=e169]:
                        - button "Marcar placeholder" [ref=e170] [cursor=pointer]
                        - button "Ver Perfil" [ref=e171] [cursor=pointer]
                        - button "Suspender" [ref=e175] [cursor=pointer]
                  - row [ref=e176]:
                    - cell [ref=e177]:
                      - generic [ref=e183]:
                        - paragraph [ref=e184] [cursor=pointer]: Carlos Maluenda
                        - paragraph
                    - cell [ref=e185]:
                      - paragraph [ref=e186]: La Serena
                    - cell [ref=e187]:
                      - paragraph [ref=e188]: 25-08-2026
                    - cell "Aprobado" [ref=e189]
                    - cell [ref=e194]:
                      - generic [ref=e195]:
                        - button "Marcar placeholder" [ref=e196] [cursor=pointer]
                        - button "Ver Perfil" [ref=e197] [cursor=pointer]
                        - button "Suspender" [ref=e201] [cursor=pointer]
                  - row [ref=e202]:
                    - cell [ref=e203]:
                      - generic [ref=e209]:
                        - paragraph [ref=e210] [cursor=pointer]: Felipe Figueroa
                        - paragraph
                    - cell [ref=e211]:
                      - paragraph [ref=e212]: El Monte
                    - cell [ref=e213]:
                      - paragraph [ref=e214]: 25-08-2026
                    - cell "Aprobado" [ref=e215]
                    - cell [ref=e220]:
                      - generic [ref=e221]:
                        - button "Marcar placeholder" [ref=e222] [cursor=pointer]
                        - button "Ver Perfil" [ref=e223] [cursor=pointer]
                        - button "Suspender" [ref=e227] [cursor=pointer]
                  - row [ref=e228]:
                    - cell [ref=e229]:
                      - generic [ref=e235]:
                        - paragraph [ref=e236] [cursor=pointer]: Hector Contreras
                        - paragraph
                    - cell [ref=e237]:
                      - paragraph [ref=e238]: María Elena
                    - cell [ref=e239]:
                      - paragraph [ref=e240]: 25-08-2026
                    - cell "Aprobado" [ref=e241]
                    - cell [ref=e246]:
                      - generic [ref=e247]:
                        - button "Marcar placeholder" [ref=e248] [cursor=pointer]
                        - button "Ver Perfil" [ref=e249] [cursor=pointer]
                        - button "Suspender" [ref=e253] [cursor=pointer]
                  - row [ref=e254]:
                    - cell [ref=e255]:
                      - generic [ref=e261]:
                        - paragraph [ref=e262] [cursor=pointer]: Rosamel Fierro
                        - paragraph
                    - cell [ref=e263]:
                      - paragraph [ref=e264]: Putre
                    - cell [ref=e265]:
                      - paragraph [ref=e266]: 25-08-2026
                    - cell "Aprobado" [ref=e267]
                    - cell [ref=e272]:
                      - generic [ref=e273]:
                        - button "Marcar placeholder" [ref=e274] [cursor=pointer]
                        - button "Ver Perfil" [ref=e275] [cursor=pointer]
                        - button "Suspender" [ref=e279] [cursor=pointer]
                  - row [ref=e280]:
                    - cell [ref=e281]:
                      - generic [ref=e287]:
                        - paragraph [ref=e288] [cursor=pointer]: Cristobal Ramirez
                        - paragraph
                    - cell [ref=e289]:
                      - paragraph [ref=e290]: General Lagos
                    - cell [ref=e291]:
                      - paragraph [ref=e292]: 25-08-2026
                    - cell "Aprobado" [ref=e293]
                    - cell [ref=e298]:
                      - generic [ref=e299]:
                        - button "Marcar placeholder" [ref=e300] [cursor=pointer]
                        - button "Ver Perfil" [ref=e301] [cursor=pointer]
                        - button "Suspender" [ref=e305] [cursor=pointer]
                  - row [ref=e306]:
                    - cell [ref=e307]:
                      - generic [ref=e313]:
                        - paragraph [ref=e314] [cursor=pointer]: Eduardo Thompson
                        - paragraph
                    - cell [ref=e315]:
                      - paragraph [ref=e316]: Valdivia
                    - cell [ref=e317]:
                      - paragraph [ref=e318]: 20-08-2026
                    - cell "Aprobado" [ref=e319]
                    - cell [ref=e324]:
                      - generic [ref=e325]:
                        - button "Marcar placeholder" [ref=e326] [cursor=pointer]
                        - button "Ver Perfil" [ref=e327] [cursor=pointer]
                        - button "Suspender" [ref=e331] [cursor=pointer]
                  - row [ref=e332]:
                    - cell [ref=e333]:
                      - generic [ref=e339]:
                        - paragraph [ref=e340] [cursor=pointer]: Jose Manuel Astorga
                        - paragraph
                    - cell [ref=e341]:
                      - paragraph [ref=e342]: General Lagos
                    - cell [ref=e343]:
                      - paragraph [ref=e344]: 20-08-2026
                    - cell "Aprobado" [ref=e345]
                    - cell [ref=e350]:
                      - generic [ref=e351]:
                        - button "Marcar placeholder" [ref=e352] [cursor=pointer]
                        - button "Ver Perfil" [ref=e353] [cursor=pointer]
                        - button "Suspender" [ref=e357] [cursor=pointer]
                  - row [ref=e358]:
                    - cell [ref=e359]:
                      - generic [ref=e365]:
                        - paragraph [ref=e366] [cursor=pointer]: Mateo Zambrano
                        - paragraph
                    - cell [ref=e367]:
                      - paragraph [ref=e368]: Quilicura
                    - cell [ref=e369]:
                      - paragraph [ref=e370]: 20-08-2026
                    - cell "Aprobado" [ref=e371]
                    - cell [ref=e376]:
                      - generic [ref=e377]:
                        - button "Marcar placeholder" [ref=e378] [cursor=pointer]
                        - button "Ver Perfil" [ref=e379] [cursor=pointer]
                        - button "Suspender" [ref=e383] [cursor=pointer]
                  - row [ref=e384]:
                    - cell [ref=e385]:
                      - generic [ref=e391]:
                        - paragraph [ref=e392] [cursor=pointer]: Smoke X
                        - paragraph
                    - cell [ref=e393]:
                      - paragraph [ref=e394]: General Lagos
                    - cell [ref=e395]:
                      - paragraph [ref=e396]: 20-08-2026
                    - cell "Aprobado" [ref=e397]
                    - cell [ref=e402]:
                      - generic [ref=e403]:
                        - button "Marcar placeholder" [ref=e404] [cursor=pointer]
                        - button "Ver Perfil" [ref=e405] [cursor=pointer]
                        - button "Suspender" [ref=e409] [cursor=pointer]
                  - row [ref=e410]:
                    - cell [ref=e411]:
                      - generic [ref=e417]:
                        - paragraph [ref=e418] [cursor=pointer]: Vicky Cortes
                        - paragraph
                    - cell [ref=e419]:
                      - paragraph [ref=e420]: Macul
                    - cell [ref=e421]:
                      - paragraph [ref=e422]: 18-08-2026
                    - cell "Aprobado" [ref=e423]
                    - cell [ref=e428]:
                      - generic [ref=e429]:
                        - button "Marcar placeholder" [ref=e430] [cursor=pointer]
                        - button "Ver Perfil" [ref=e431] [cursor=pointer]
                        - button "Suspender" [ref=e435] [cursor=pointer]
                  - row [ref=e436]:
                    - cell "Admin Staging" [ref=e437]:
                      - generic [ref=e440]:
                        - paragraph [ref=e441] [cursor=pointer]: Admin Staging
                        - paragraph
                    - cell [ref=e442]:
                      - paragraph
                    - cell [ref=e443]:
                      - paragraph [ref=e444]: 07-07-2026
                    - cell "Aprobado" [ref=e445]
                    - cell [ref=e450]:
                      - generic [ref=e451]:
                        - button "Marcar placeholder" [ref=e452] [cursor=pointer]
                        - button "Ver Perfil" [ref=e453] [cursor=pointer]
                        - button "Suspender" [ref=e457] [cursor=pointer]
                  - row [ref=e458]:
                    - cell "Eduardo Cano" [ref=e459]:
                      - generic [ref=e462]:
                        - paragraph [ref=e463] [cursor=pointer]: Eduardo Cano
                        - paragraph [ref=e464]
                    - cell [ref=e468]:
                      - paragraph [ref=e469]: Las Condes
                    - cell [ref=e470]:
                      - paragraph [ref=e471]: 12-05-2026
                    - cell "Aprobado" [ref=e472]
                    - cell [ref=e477]:
                      - generic [ref=e478]:
                        - button "Marcar placeholder" [ref=e479] [cursor=pointer]
                        - button "Ver Perfil" [ref=e480] [cursor=pointer]
                        - button "Suspender" [ref=e484] [cursor=pointer]
                  - row [ref=e485]:
                    - cell "Daniela Rojas" [ref=e486]:
                      - generic [ref=e489]:
                        - paragraph [ref=e490] [cursor=pointer]: Daniela Rojas
                        - paragraph [ref=e491]
                    - cell [ref=e495]:
                      - paragraph [ref=e496]: Ñuñoa
                    - cell [ref=e497]:
                      - paragraph [ref=e498]: 05-05-2026
                    - cell "Aprobado" [ref=e499]
                    - cell [ref=e504]:
                      - generic [ref=e505]:
                        - button "Marcar placeholder" [ref=e506] [cursor=pointer]
                        - button "Ver Perfil" [ref=e507] [cursor=pointer]
                        - button "Suspender" [ref=e511] [cursor=pointer]
                  - row [ref=e512]:
                    - cell "Javiera Espinoza" [ref=e513]:
                      - generic [ref=e516]:
                        - paragraph [ref=e517] [cursor=pointer]: Javiera Espinoza
                        - paragraph [ref=e518]
                    - cell [ref=e522]:
                      - paragraph [ref=e523]: Maipú
                    - cell [ref=e524]:
                      - paragraph [ref=e525]: 05-05-2026
                    - cell "Aprobado" [ref=e526]
                    - cell [ref=e531]:
                      - generic [ref=e532]:
                        - button "Marcar placeholder" [ref=e533] [cursor=pointer]
                        - button "Ver Perfil" [ref=e534] [cursor=pointer]
                        - button "Suspender" [ref=e538] [cursor=pointer]
                  - row [ref=e539]:
                    - cell "Sebastián Castro" [ref=e540]:
                      - generic [ref=e543]:
                        - paragraph [ref=e544] [cursor=pointer]: Sebastián Castro
                        - paragraph [ref=e545]
                    - cell [ref=e549]:
                      - paragraph [ref=e550]: Las Condes
                    - cell [ref=e551]:
                      - paragraph [ref=e552]: 05-05-2026
                    - cell "Aprobado" [ref=e553]
                    - cell [ref=e558]:
                      - generic [ref=e559]:
                        - button "Marcar placeholder" [ref=e560] [cursor=pointer]
                        - button "Ver Perfil" [ref=e561] [cursor=pointer]
                        - button "Suspender" [ref=e565] [cursor=pointer]
                  - row [ref=e566]:
                    - cell "Carolina Méndez" [ref=e567]:
                      - generic [ref=e570]:
                        - paragraph [ref=e571] [cursor=pointer]: Carolina Méndez
                        - paragraph [ref=e572]
                    - cell [ref=e576]:
                      - paragraph [ref=e577]: Providencia
                    - cell [ref=e578]:
                      - paragraph [ref=e579]: 05-05-2026
                    - cell "Aprobado" [ref=e580]
                    - cell [ref=e585]:
                      - generic [ref=e586]:
                        - button "Marcar placeholder" [ref=e587] [cursor=pointer]
                        - button "Ver Perfil" [ref=e588] [cursor=pointer]
                        - button "Suspender" [ref=e592] [cursor=pointer]
                  - row [ref=e593]:
                    - cell "Matías Fernández" [ref=e594]:
                      - generic [ref=e597]:
                        - paragraph [ref=e598] [cursor=pointer]: Matías Fernández
                        - paragraph [ref=e599]
                    - cell [ref=e603]:
                      - paragraph [ref=e604]: Las Condes
                    - cell [ref=e605]:
                      - paragraph [ref=e606]: 05-05-2026
                    - cell "Aprobado" [ref=e607]
                    - cell [ref=e612]:
                      - generic [ref=e613]:
                        - button "Marcar placeholder" [ref=e614] [cursor=pointer]
                        - button "Ver Perfil" [ref=e615] [cursor=pointer]
                        - button "Suspender" [ref=e619] [cursor=pointer]
                  - row [ref=e620]:
                    - cell "Patricia Soto" [ref=e621]:
                      - generic [ref=e624]:
                        - paragraph [ref=e625] [cursor=pointer]: Patricia Soto
                        - paragraph [ref=e626]
                    - cell [ref=e630]:
                      - paragraph [ref=e631]: Providencia
                    - cell [ref=e632]:
                      - paragraph [ref=e633]: 05-05-2026
                    - cell "Aprobado" [ref=e634]
                    - cell [ref=e639]:
                      - generic [ref=e640]:
                        - button "Marcar placeholder" [ref=e641] [cursor=pointer]
                        - button "Ver Perfil" [ref=e642] [cursor=pointer]
                        - button "Suspender" [ref=e646] [cursor=pointer]
                  - row [ref=e647]:
                    - cell "Felipe Navarro" [ref=e648]:
                      - generic [ref=e651]:
                        - paragraph [ref=e652] [cursor=pointer]: Felipe Navarro
                        - paragraph [ref=e653]
                    - cell [ref=e657]:
                      - paragraph [ref=e658]: Vitacura
                    - cell [ref=e659]:
                      - paragraph [ref=e660]: 05-05-2026
                    - cell "Aprobado" [ref=e661]
                    - cell [ref=e666]:
                      - generic [ref=e667]:
                        - button "Marcar placeholder" [ref=e668] [cursor=pointer]
                        - button "Ver Perfil" [ref=e669] [cursor=pointer]
                        - button "Suspender" [ref=e673] [cursor=pointer]
                  - row [ref=e674]:
                    - cell "Tomás Pizarro" [ref=e675]:
                      - generic [ref=e678]:
                        - paragraph [ref=e679] [cursor=pointer]: Tomás Pizarro
                        - paragraph [ref=e680]
                    - cell [ref=e684]:
                      - paragraph [ref=e685]: Las Condes
                    - cell [ref=e686]:
                      - paragraph [ref=e687]: 05-05-2026
                    - cell "Aprobado" [ref=e688]
                    - cell [ref=e693]:
                      - generic [ref=e694]:
                        - button "Marcar placeholder" [ref=e695] [cursor=pointer]
                        - button "Ver Perfil" [ref=e696] [cursor=pointer]
                        - button "Suspender" [ref=e700] [cursor=pointer]
                  - row [ref=e701]:
                    - cell "Andrea Navarro" [ref=e702]:
                      - generic [ref=e705]:
                        - paragraph [ref=e706] [cursor=pointer]: Andrea Navarro
                        - paragraph [ref=e707]
                    - cell [ref=e711]:
                      - paragraph [ref=e712]: Vitacura
                    - cell [ref=e713]:
                      - paragraph [ref=e714]: 05-05-2026
                    - cell "Aprobado" [ref=e715]
                    - cell [ref=e720]:
                      - generic [ref=e721]:
                        - button "Marcar placeholder" [ref=e722] [cursor=pointer]
                        - button "Ver Perfil" [ref=e723] [cursor=pointer]
                        - button "Suspender" [ref=e727] [cursor=pointer]
    - contentinfo [ref=e728]:
      - generic [ref=e729]:
        - generic [ref=e730]:
          - link [ref=e732] [cursor=pointer]:
            - /url: /
            - img "Pawnecta" [ref=e733]
          - paragraph [ref=e734]: Conectamos tutores con cuidadores de confianza en Chile.
          - paragraph [ref=e735]: Interactive SpA
        - generic [ref=e736]:
          - heading "Servicios" [level=4] [ref=e737]
          - list [ref=e738]:
            - listitem [ref=e739]:
              - link "Cuidado y Hospedaje" [ref=e740] [cursor=pointer]:
                - /url: /explorar?categoria=cuidado
            - listitem [ref=e741]:
              - link "Guardería diurna" [ref=e742] [cursor=pointer]:
                - /url: /explorar?categoria=guarderia
            - listitem [ref=e743]:
              - link "Paseador de perros" [ref=e744] [cursor=pointer]:
                - /url: /explorar?categoria=paseos
            - listitem [ref=e745]:
              - link "Peluquería" [ref=e746] [cursor=pointer]:
                - /url: /explorar?categoria=peluqueria
            - listitem [ref=e747]:
              - link "Adiestramiento" [ref=e748] [cursor=pointer]:
                - /url: /explorar?categoria=adiestramiento
            - listitem [ref=e749]:
              - link "Veterinario a domicilio" [ref=e750] [cursor=pointer]:
                - /url: /explorar?categoria=veterinario
            - listitem [ref=e751]:
              - link "Fotografía de mascotas" [ref=e752] [cursor=pointer]:
                - /url: /explorar?categoria=fotografia
            - listitem [ref=e753]:
              - link "Retratos de mascotas" [ref=e754] [cursor=pointer]:
                - /url: /explorar?categoria=retratos
            - listitem [ref=e755]:
              - link "Traslado" [ref=e756] [cursor=pointer]:
                - /url: /explorar?categoria=traslado
        - generic [ref=e757]:
          - heading "Pawnecta" [level=4] [ref=e758]
          - list [ref=e759]:
            - listitem [ref=e760]:
              - link "Quiénes somos" [ref=e761] [cursor=pointer]:
                - /url: /quienes-somos
            - listitem [ref=e762]:
              - link "Preguntas frecuentes" [ref=e763] [cursor=pointer]:
                - /url: /faq
            - listitem [ref=e764]:
              - link "Blog" [ref=e765] [cursor=pointer]:
                - /url: /blog
            - listitem [ref=e766]:
              - link "Publicar mi servicio" [ref=e767] [cursor=pointer]:
                - /url: /register?rol=proveedor
            - listitem [ref=e768]:
              - link "contacto@pawnecta.com" [ref=e769] [cursor=pointer]:
                - /url: mailto:contacto@pawnecta.com
      - group [ref=e772]:
        - generic "Explorar por categoría y comuna" [ref=e773] [cursor=pointer]
      - generic [ref=e778]:
        - paragraph [ref=e779]: © 2026 Pawnecta. Todos los derechos reservados.
        - generic [ref=e780]:
          - link "Términos y Condiciones" [ref=e781] [cursor=pointer]:
            - /url: /terminos
          - generic [ref=e782]: ·
          - link "Política de Privacidad" [ref=e783] [cursor=pointer]:
            - /url: /privacidad
          - generic [ref=e784]: ·
          - button "Configurar cookies" [ref=e785] [cursor=pointer]
        - link "Instagram" [ref=e787] [cursor=pointer]:
          - /url: https://www.instagram.com/pawnecta
  - alert [ref=e791]
```

# Test source

```ts
  1  | // e2e/specs/zonab-1/s10-a11y-modales-batch.spec.ts
  2  | // ---------------------------------------------------------------------------
  3  | // ZB1 sprint ZONAB-1 — smoke a11y kbd sobre los modales migrados en batch.
  4  | //
  5  | // El sweep anterior (F2-3 s10) cubrió SolicitarAgendamientoModal +
  6  | // ConfirmDialog "Cancelar reserva". Este spec cubre 1 representativo del
  7  | // batch nuevo migrado en ZB1: el modal "Ficha del Proveedor" (inline en
  8  | // pages/admin/proveedores.tsx) — antes no tenía role/aria; ZB1 le agregó
  9  | // role="dialog" + aria-modal + aria-labelledby.
  10 | //
  11 | // Cobertura indirecta del resto del batch: los 9 componentes migrados a
  12 | // useModalDialog (ConfirmDialog, ExampleCTAModal, VerificationGateModal,
  13 | // LoginRequiredModal, ModalAlert, ReportModal, ReviewModal,
  14 | // MobileActionSheet, SitterDetailModal) heredan el patrón por consumir
  15 | // el mismo hook. Tests exhaustivos por modal son deuda light si algún
  16 | // flujo específico rompe. El spec s6 de F2-3 ya ejercita el
  17 | // ConfirmDialog migrado ("Cancelar reserva dentro de ventana").
  18 | //
  19 | // El spec corre bajo el project `chromium` (proveedor storageState = Aldo
  20 | // con rol admin en staging).
  21 | // ---------------------------------------------------------------------------
  22 | import { test, expect } from '@playwright/test';
  23 | 
  24 | test.describe('ZB1 S10 — a11y kbd sobre modales migrados', () => {
  25 |     test('Modal "Ficha del Proveedor" (admin): role=dialog + aria-modal + Escape cierra', async ({ page }) => {
  26 |         await page.goto('/admin/proveedores');
  27 | 
  28 |         // Esperar a que la lista termine de cargar. El heading H1 aparece
  29 |         // temprano; los items de la tabla llegan tras el fetch a Supabase.
  30 |         // Anchor determinístico: los triggers del detalle son
  31 |         //   * botón con title="Ver Perfil" (Eye icon) — para estado aprobado/suspendido
  32 |         //   * botón "Revisar" — para placeholder/rechazado
  33 |         //   * <p> clickeable con el nombre del proveedor — para todos
  34 |         // Usamos el botón Revisar como primer intento (staging tiene
  35 |         // placeholders creados por el seed) y fallback a "Ver Perfil".
  36 |         const revisarBtn = page.getByRole('button', { name: /^Revisar$/ }).first();
  37 |         const verPerfilBtn = page.locator('button[title="Ver Perfil"]').first();
  38 | 
  39 |         // Esperar a que ALGUNO de los dos triggers esté visible (lo que
  40 |         // implica que la tabla ya renderizó al menos una fila).
  41 |         await expect(async () => {
  42 |             const revisarCount = await revisarBtn.count();
  43 |             const verCount = await verPerfilBtn.count();
  44 |             expect(revisarCount + verCount).toBeGreaterThan(0);
  45 |         }).toPass({ timeout: 20_000 });
  46 | 
  47 |         if (await revisarBtn.count()) {
  48 |             await revisarBtn.click();
  49 |         } else {
> 50 |             await verPerfilBtn.click();
     |                                ^ Error: locator.click: Test timeout of 60000ms exceeded.
  51 |         }
  52 | 
  53 |         // Verificar que el modal aparece con role=dialog + aria-modal.
  54 |         await expect(page.getByRole('heading', { name: /Ficha del Proveedor/i })).toBeVisible({ timeout: 10_000 });
  55 | 
  56 |         const check = await page.evaluate(() => {
  57 |             const headings = Array.from(document.querySelectorAll('h3'));
  58 |             const heading = headings.find(h => /Ficha del Proveedor/i.test(h.textContent ?? ''));
  59 |             if (!heading) return { found: false, ariaModal: null as string | null, labelledById: null as string | null, headingId: null as string | null };
  60 |             const dialog = heading.closest('div[role="dialog"]');
  61 |             return {
  62 |                 found: !!dialog,
  63 |                 ariaModal: dialog?.getAttribute('aria-modal') ?? null,
  64 |                 labelledById: dialog?.getAttribute('aria-labelledby') ?? null,
  65 |                 headingId: heading.id || null,
  66 |             };
  67 |         });
  68 |         expect(check.found, 'heading "Ficha del Proveedor" no tiene ancestor role="dialog"').toBe(true);
  69 |         expect(check.ariaModal).toBe('true');
  70 |         expect(check.labelledById).toBeTruthy();
  71 |         expect(check.labelledById).toBe(check.headingId);
  72 | 
  73 |         // Nota Escape: los modales inline de admin/proveedores.tsx tienen
  74 |         // role/aria mínimos pero NO usan useModalDialog (deuda light
  75 |         // documentada en el comentario del bloque MODALES OVERLAYS). Por
  76 |         // eso el spec no chequea Escape acá — sí lo hace el spec s6 de
  77 |         // F2-3 para ConfirmDialog, que sí usa el hook.
  78 |     });
  79 | });
  80 | 
```