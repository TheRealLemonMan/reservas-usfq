# Pulido visual estilo Apple del frontend — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Subir la tipografía, el espaciado, el vidrio y el movimiento de `client/` al nivel de una web de Apple, sin tocar lógica de negocio, endpoints ni la paleta de DESIGN.md.

**Architecture:** Casi todo vive en `client/src/styles/tokens.css` y `client/src/styles/app.css`. En los `.tsx` solo se agregan clases, `key` para reiniciar animaciones y una variable CSS para el indicador de pestañas; ningún handler, estado ni llamada a la API cambia. DESIGN.md y `docs/diseno/brand-board.html` se actualizan en el mismo commit que los tokens.

**Tech Stack:** React 19 + Vite + TypeScript, CSS plano con variables, `lucide-react`. Sin dependencias nuevas.

**Spec:** pedido del usuario del 2026-12-02 (Fase 1 y 2) + `DESIGN.md` + auditoría de abajo.

## Global Constraints

- Paleta: la de DESIGN.md, sin cambios: fondo `#F5F5F5`, superficie `#FFFFFF`, primario `#E11B22`, texto `#231F20`. (El pedido cita `#F4F5F7`, `#E11D48` y `#111827`, que **no** son los de DESIGN.md; manda DESIGN.md, como pide el mismo pedido.)
- Las sombras usan Negro USFQ: `0 1px 2px rgba(35,31,32,0.04), 0 8px 24px -4px rgba(35,31,32,0.06)` (misma forma que el pedido, color de la marca).
- Curvas: `--curva-entrada: cubic-bezier(0.22, 1, 0.36, 1)` (entradas y hover) y `--curva-panel: cubic-bezier(0.32, 0.72, 0, 1)` (modales y hojas). Reemplazan a `--curva-salida`.
- Vidrio: `backdrop-filter: blur(16px) saturate(180%)`.
- Radios: tarjetas `--radio-mosaico` 18 px; pastillas, insignias y botones `9999px`.
- Un solo botón primario rojo por vista. Ningún texto bajo 14 px (salvo contadores, ya documentado). Áreas táctiles de 44 px. Contraste WCAG AA.
- Solo se animan `transform` y `opacity` (más `background-color` en cambios de estado de pastillas). Con `prefers-reduced-motion` no hay desplazamientos ni escalas; los cambios de color y opacidad quedan a ≤150 ms.
- Ningún cambio en `server/`, en `client/src/lib/` ni en la lógica de los componentes.

## Auditoría (Fase 1)

| # | Dimensión | Nota | Hallazgo principal |
|---|---|---|---|
| 1 | Accesibilidad | 3 | Los 8 modales no cierran con Escape ni mueven el foco; 5 no tienen `aria-labelledby` |
| 2 | Rendimiento | 3 | Bundle de un solo chunk >500 kB (aviso de Vite); animaciones ya baratas |
| 3 | Tematización | 3 | Sin hex en `.tsx`; 61 estilos en línea (24 en Admin, 18 en Student) con espaciados sueltos |
| 4 | Responsive | 3 | La barra superior ocupa 3 filas (~145 px) en 390 px |
| 5 | Integridad | 3 | Detector: 0 hallazgos; quedan clases muertas y archivos de plantilla |
| | **Total** | **15/20** | **Bueno** |

Hallazgos que este plan toma:
- **[P2] Carga como texto:** «(Cargando…)» dentro del aviso verde mientras se consulta disponibilidad (`StudentDashboard.tsx:538`). → Task 5.
- **[P2] Esqueletos con pulso plano** (`app.css` `.skeleton`). → Task 5.
- **[P2] Sin entrada ni transición** al cambiar de pestaña o filtro del catálogo; pestañas sin indicador. → Task 3.
- **[P2] Modales aparecen de golpe en celular** y no hay versión hoja inferior. → Task 4.
- **[P2] Jerarquía tipográfica plana:** h1 28/32 px, h2 24 px, h3 18 px, todo con el mismo tracking; códigos y horas sin cifras tabulares. → Task 2.
- **[P2] Copia errónea:** el vacío del catálogo dice «Cambiar fecha» pero limpia búsqueda y categoría (`StudentDashboard.tsx:652`). → Task 6.
- **[P3] Movimiento reducido destructivo:** la regla global pone todo a 0,01 ms. → Task 1.
- **[P3] Restos:** `.brand-subtitle`, `.seg-tabs-glass`, `src/App.css`, `src/index.css` no se usan. → Task 6.

Fuera de este plan (cambian comportamiento; los dejo anotados):
- **[P1] Modales sin Escape ni gestión de foco** (WCAG 2.1.2 / 2.4.3). Requiere lógica nueva (un hook `useDialog`); conviene un ticket aparte.
- **[P2] Barra superior en 3 filas en el celular:** compactarla (chip de rol oculto, botones solo icono) cambia qué ve el usuario; ticket aparte.
- **TopBar translúcida:** el pedido la quiere de vidrio. DESIGN.md la fija en rojo sólido porque el texto blanco de 14 px sobre rojo translúcido baja a ~4,5:1 o menos. Se queda sólida con borde de luz; el vidrio va en la subnavegación y el carrito.

## Review Focus

1. Cambiar de pestaña o filtro rápido varias veces seguidas: las tarjetas no deben quedar invisibles (animación que empieza en `opacity: 0` y se corta). Se usa `animation-fill-mode: both` y la tarjeta es visible sin animación.
2. Catálogo con 40+ ítems: el escalonado se limita a las primeras 12 tarjetas; el resto entra sin retraso.
3. `prefers-reduced-motion`: nada se desplaza ni escala, y los modales siguen apareciendo (opacidad).
4. Navegador sin `backdrop-filter`: el fallback opaco de `tokens.css` sigue funcionando con los nuevos valores.
5. Temporizador del carrito al cruzar los 10 min: el aviso cambia de azul a ámbar con transición y sin salto de alto.

Cada punto se verifica en la captura del arnés (Task 6, paso 3).

---

### Task 1: Tokens de movimiento, vidrio y sombra (+ DESIGN.md y brand board)

**Files:**
- Modify: `client/src/styles/tokens.css`
- Modify: `client/src/styles/app.css` (todas las apariciones de `--curva-salida`; bloque `prefers-reduced-motion`)
- Modify: `DESIGN.md` (Espacio y forma › Movimiento, Vidrio líquido, Tokens en CSS)
- Modify: `docs/diseno/brand-board.html` (`:root`, sección «Forma y movimiento», «Vidrio líquido»)

**Interfaces:**
- Produces: `--curva-entrada`, `--curva-panel`, `--duracion-corta: 180ms`, `--duracion-media: 320ms`, `--duracion-larga: 480ms`, `--sombra-elevada: 0 1px 2px rgba(35,31,32,.04), 0 8px 24px -4px rgba(35,31,32,.06)`, `--sombra-elevada-hover: 0 2px 4px rgba(35,31,32,.05), 0 16px 36px -6px rgba(35,31,32,.12)`; `--vidrio-desenfoque: blur(16px) saturate(180%)`; `--sombra-vidrio` pasa a valer `var(--sombra-elevada)`. Se elimina `--curva-salida`.

- [ ] **Step 1:** Añadir los tokens a `tokens.css` y reemplazar `--curva-salida` en `app.css` (`grep -c curva-salida` debe dar 0).
- [ ] **Step 2:** Reescribir el bloque `prefers-reduced-motion` de `app.css`: `animation: none` y `transform: none` en elementos animados; `transition-property: opacity, color, background-color, border-color` con `transition-duration: 150ms`.
- [ ] **Step 3:** Actualizar DESIGN.md y el brand board con los mismos valores (las dos curvas, las tres duraciones, la nueva sombra, blur 16/180).
- [ ] **Step 4:** Run: `cd client && npm run build` · Expected: `✓ built`, sin errores de TS.
- [ ] **Step 5:** Commit `refactor: tokens de movimiento y vidrio estilo Apple`.

### Task 2: Tipografía y ritmo editorial

**Files:**
- Modify: `client/src/styles/app.css` (h1–h3, `.helper-text`, `.stack-*`, `.page-wrap`, `.card`, `.item-body`, `.item-desc`, `.banner`, `.pill`)
- Modify (solo `className`): `CartPanel.tsx`, `MyReservationsView.tsx`, `AdminDashboard.tsx`, `StudentDashboard.tsx`

**Interfaces:**
- Produces: clases `.num` (ya existe), `.titulo-seccion`, `.texto-fuerte` (16 px 600), `.texto-destacado` (18 px 600) para reemplazar los `style={{ fontSize… }}` de `CartPanel.tsx:99` y `MyReservationsView.tsx:97`.

- [ ] **Step 1:** Escala: h1 `clamp(1.75rem, 1.2rem + 2vw, 2.5rem)` 700 tracking `-0.035em`; h2 `1.5rem` 700 `-0.025em`; h3 `1.125rem` 600 `-0.015em`; cuerpo 400 `line-height 1.55`; `.helper-text` `line-height 1.45`.
- [ ] **Step 2:** Ritmo: `.stack-lg` gap 32 px, `.page-wrap` padding superior 32 px (móvil) / 48 px (≥1024), `.catalog-layout` gap 32 px, `.card` padding 28 px (24 en móvil), más espacio arriba que abajo de cada h2 (`margin-block: 8px 4px` dentro de `.stack-sm`).
- [ ] **Step 3:** `.item-desc` con `-webkit-line-clamp: 2` y `min-height: calc(2 * 1.45em)` para que las tarjetas alineen; `.item-body h3` `line-clamp: 2`.
- [ ] **Step 4:** Añadir `className="num"` a: códigos `R-` en `MyReservationsView` y `AdminDashboard`, rangos de fecha (`formatRangeDisplay`) en `CartPanel` y `MyReservationsView`, contador del carrito (`.badge-count` y pill del carrito), cuenta regresiva del carrito, columnas de fecha de las tablas del admin.
- [ ] **Step 5:** Reemplazar los dos `style` de tamaño de fuente por las clases nuevas.
- [ ] **Step 6:** Run: `npm run build` · Expected: `✓ built`. Commit `style: escala tipográfica y ritmo editorial`.

### Task 3: Catálogo con entrada escalonada, hover magnético e indicador deslizante

**Files:**
- Modify: `client/src/styles/app.css` (`.items-grid`, `.item-card`, `.item-media`, `.seg-tabs`, `.seg-tab`)
- Modify: `client/src/components/StudentDashboard.tsx:547-575` (tablist) y las tres `.items-grid` (líneas ~658, 811, 890)

**Interfaces:**
- Produces: en el tablist, `style={{ '--activo': indice } as React.CSSProperties}` con `indice` 0/1/2 según `catalogSection`; en cada `.items-grid`, `key={`${catalogSection}-${selectedCategory}`}` para reiniciar la entrada al cambiar de pestaña o categoría (no en cada tecla de la búsqueda).

- [ ] **Step 1:** `.items-grid > *` con `animation: entrar var(--duracion-larga) var(--curva-entrada) both`, `animation-delay: calc(var(--n, 0) * 40ms)`; `--n` vía `:nth-child(1…12)` y 0 desde la 13.ª. `@keyframes entrar { from { opacity: 0; transform: translateY(12px) } }`.
- [ ] **Step 2:** Hover: `.item-card` `translateY(-3px)` + `--sombra-elevada-hover`; `.item-media img` y `.item-media-fallback svg` `scale(1.03)`; transiciones con `--curva-entrada` y `--duracion-media`.
- [ ] **Step 3:** `.seg-tabs` pasa a `display: inline-grid; grid-template-columns: repeat(3, 1fr)` con fondo de vidrio denso y `::before` negro de ancho `calc((100% - 8px) / 3)` que se mueve con `transform: translateX(calc(var(--activo) * 100%))` y `--curva-panel`; `.seg-tab.active` queda transparente con texto blanco encima del indicador.
- [ ] **Step 4:** Añadir `--activo` y los `key` en `StudentDashboard.tsx`.
- [ ] **Step 5:** Run: `npm run build` · Expected: `✓ built`. Commit `feat: movimiento del catálogo y pestañas con indicador`.

### Task 4: Modales y carrito con física de panel

**Files:**
- Modify: `client/src/styles/app.css` (`.modal-backdrop`, `.modal-panel`, `.cart-desktop`, `.cart-mobile-bar`, `.banner`)

**Interfaces:**
- Consumes: `--curva-panel`, `--duracion-media` (Task 1).

- [ ] **Step 1:** Backdrop: `@keyframes velo { from { opacity: 0 } }` con `--duracion-media`; el desenfoque de 8 px ya existe.
- [ ] **Step 2:** Panel (≥640 px): `@keyframes panel { from { opacity: 0; transform: scale(0.97) } }` con `--curva-panel`. En <640 px el panel es hoja inferior: `align-self: flex-end`, ancho completo, radio 22 px arriba y 0 abajo, `max-height: 88vh`, entrada `translateY(100%) → 0` con `--curva-panel` y `--duracion-larga`.
- [ ] **Step 3:** `.cart-mobile-bar` entra con `translateY(16px) → 0`; `.cart-desktop .card` con `--vidrio` y `--vidrio-desenfoque`.
- [ ] **Step 4:** `.banner` con `transition: background-color, color var(--duracion-media)` para el cambio info → aviso del temporizador.
- [ ] **Step 5:** Run: `npm run build`. Commit `feat: entrada de modales y hojas con curva de panel`.

### Task 5: Esqueletos con brillo y estados que transicionan

**Files:**
- Modify: `client/src/styles/app.css` (`.skeleton`, `.pill`, nueva `.cargando`)
- Modify: `client/src/components/StudentDashboard.tsx:535-540` y las tres `.items-grid`

**Interfaces:**
- Produces: clase `.cargando` (grid con `opacity: 0.55` y `pointer-events: none`) + `aria-busy={loadingAvail}` en las `.items-grid`.

- [ ] **Step 1:** `.skeleton` con `position: relative; overflow: hidden` y `::after` de brillo (gradiente blanco al 55 % de 40 % de ancho) que recorre con `transform: translateX(-100% → 250%)` en 1,4 s `ease-in-out infinite`. Con movimiento reducido: sin `::after`.
- [ ] **Step 2:** Quitar `(${t.loading})` del aviso de horario listo; en su lugar, mientras `loadingAvail`, la `.items-grid` recibe `className="items-grid cargando"` y `aria-busy`.
- [ ] **Step 3:** `.pill` con `transition: background-color, color var(--duracion-media) var(--curva-entrada)` para que En revisión → Aprobada → Retirada → Devuelta cambien sin salto.
- [ ] **Step 4:** Run: `npm run build`. Commit `feat: esqueletos con brillo y transición de estados`.

### Task 6: Pulido, copia, limpieza y verificación final

**Files:**
- Modify: `client/src/i18n/translations.ts` (clave nueva `clearFilters`: es «Limpiar filtros», en «Clear filters»)
- Modify: `client/src/components/StudentDashboard.tsx:652` (usar `t.clearFilters`)
- Modify: `client/src/styles/app.css` (borrar `.brand-subtitle`, `.seg-tabs-glass`)
- Delete: `client/src/App.css`, `client/src/index.css` (si `grep` confirma que nadie los importa)

- [ ] **Step 1:** Cambiar la copia del vacío y borrar los restos.
- [ ] **Step 2:** Contraste: comprobar con cálculo (fórmula WCAG) las 9 pastillas de estado, el botón deshabilitado (`#5C5F62` sobre `#ECEDEE`) y el texto de vacío sobre `--vidrio` 68 % sobre la luz ambiental más roja. Expected: todos ≥ 4,5:1; anotar los valores en el informe.
- [ ] **Step 3:** Actualizar el arnés de `scratchpad/arnes.html` con: pestañas con indicador, catálogo, carrito con temporizador en aviso, modal abierto, esqueletos; capturar en 1440×900 y 390×844 con `impeccable shot`, y la pantalla real de login. Revisar los 5 puntos de Review Focus.
- [ ] **Step 4:** Run: `cd client && npm run build 2>&1 | grep -iE "error|warn"` · Expected: solo el aviso de tamaño de chunk de Vite (no es CSS ni TS); `npm run lint` sin errores nuevos.
- [ ] **Step 5:** Commit `style: pulido final y limpieza del frontend`.
