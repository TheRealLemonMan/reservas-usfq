# DESIGN.md — Reservas USFQ

Sistema de diseño y guía de estilo del frontend. Léelo antes de crear o modificar cualquier pantalla o componente. Si una spec contradice este archivo, manda la spec y hay que actualizar este archivo en el mismo commit. Todo lo de aquí está también en `docs/diseno/brand-board.html`: si una decisión está en uno, debe estar en el otro. Las reglas de negocio viven en `docs/prd/prd.md`.

## Concepto

Reservar un equipo o un espacio debe sentirse como pedir algo en una tienda en línea: claro, rápido y sin sorpresas.

**Nombre de trabajo:** Reservas USFQ (provisional, el equipo puede cambiarlo).
**Palabras clave:** claro · rápido · confiable.
**Dirección visual «Tienda»** (aprobada; prototipo en `docs/diseno/propuesta-tienda/`): reservar se compra como en una tienda en línea moderna. Se entra directo al catálogo: mosaicos con solo foto y nombre; cada uno abre un detalle con todo lo demás, y la fecha y el horario se eligen en el carrito, como al pagar. Cada reserva se sigue como un envío. Todo dentro de la marca USFQ: rojo, negro y blanco, un campo de partículas rojas y negras que responde al puntero, superficies de **vidrio líquido** y un solo color de acción.

- **Las fotos del equipo son las protagonistas:** fotos de producto sobre fondo blanco, grandes, sin marcos.
- **Titulares grandes en dos tonos:** negro y gris tinta en la misma frase («Lo más pedido. *Libre en tu horario.*»). Dan jerarquía sin adornos.
- **Vidrio líquido:** las superficies son láminas de vidrio claro (blanco translúcido, desenfoque del fondo y un borde de luz arriba) que flotan sobre un fondo gris claro con partículas de Rojo USFQ y Negro USFQ, tan tenues que el texto sigue legible. El vidrio da profundidad sin bordes pesados; las fotos y el texto siguen sobre blanco legible. Ver «Vidrio líquido» más abajo.

## Usuarios y contexto de uso

- **Estudiantes y profesores:** reservan desde el celular entre clases, de pie, con poco tiempo. Necesitan elegir fecha, ver qué hay libre y enviar la solicitud en pocos pasos. Responsive es prioridad.
- **Administradores (Santiago y Luis Daniel):** trabajan en una computadora, en el mostrador, con filas de gente. Necesitan ver las solicitudes en revisión, aprobar o rechazar y corregir carritos con pocos clics.
- **Idioma:** toda la interfaz existe en español (por defecto) e inglés. Ningún texto va escrito dentro de una imagen.
- **Horario:** retiros y devoluciones de lunes a viernes, 8:00–17:20, hora de Quito.

## Principios

1. **Explorar primero, horario en el carrito:** el usuario entra directo al catálogo y agrega lo que necesita; la fecha, la hora y la duración se eligen dentro del carrito, donde se valida la disponibilidad de todo junto. *(Reemplaza la regla «la fecha primero» de D2 por decisión del equipo, diciembre 2026.)*
2. **Un solo botón primario por pantalla,** en rojo. Las acciones que se repiten en una lista (por ejemplo «Aprobar» en la bandeja) usan el botón oscuro.
3. **Cada estado tiene su mensaje y su icono:** nunca se comunica solo con color.
4. **Cada error dice qué pasó y cómo arreglarlo,** sin culpar al usuario.
5. **Menos pasos:** si algo puede asumirse (fecha ya elegida, nota opcional, unidad automática), no se pregunta. Elegir unidad y cantidad se hace en el detalle del ítem; no hay un segundo diálogo encima.

## Color

Usa solo estas variables. No escribas colores directamente en los componentes. El rojo y el negro vienen del manual de identidad USFQ 2024; el resto es del sistema.

| Variable | Valor | Nombre | Uso |
|---|---|---|---|
| `--color-primario` | `#E11B22` | Rojo USFQ | Barra superior, botón primario, borde de la selección activa de día y hora, paso actual del seguimiento, contador de la bandeja del admin |
| `--color-primario-hover` | `#B3151B` | Rojo oscuro | Estado hover y presionado del botón primario |
| `--color-enlace` | `#C41B1E` | Rojo enlace | Enlaces y texto rojo sobre blanco o gris claro |
| `--color-texto` | `#231F20` | Negro USFQ | Texto principal, botón oscuro, chip de filtro activo, pasos ya cumplidos, base de las sombras |
| `--color-texto-secundario` | `#5C5F62` | Gris tinta | Segunda parte de los titulares en dos tonos, ayudas, fechas, etiquetas menores |
| `--color-fondo` | `#F5F5F5` | Gris claro | Fondo de página |
| `--color-superficie` | `#FFFFFF` | Blanco | Mosaicos, resúmenes, tarjetas, formularios; texto, logotipo y contador sobre la barra roja |
| `--color-borde` | `#D9DADB` | Borde | Bordes decorativos y separadores |
| `--color-borde-campo` | `#767779` | Borde de campo | Borde de campos y casillas (4,5:1) |
| `--color-foco` | `#1D4F91` | Azul foco | Anillo de foco del teclado (3 px); dentro de la barra roja el anillo es blanco |

### Colores de estado

El texto va siempre sobre su propio fondo; todas las combinaciones superan 4,5:1. Cada estado lleva además icono y texto.

| Variable (texto / fondo) | Valor | Usos |
|---|---|---|
| `--estado-ok` / `--estado-ok-fondo` | `#1B6B3A` / `#E3F3E8` | Disponible, Aprobada, éxito, **dispositivo elegido** («✓ Elegido») |
| `--estado-aviso` / `--estado-aviso-fondo` | `#7A4A00` / `#FBF1DF` | En revisión, Mantenimiento, avisos |
| `--estado-error` / `--estado-error-fondo` | `#B3261E` / `#FBECEA` | Rechazada, Dañado, errores |
| `--estado-info` / `--estado-info-fondo` | `#1D4F91` / `#E6EEF8` | Retirada (en curso) |
| `--estado-neutro` / `--estado-neutro-fondo` | `#3F4245` / `#ECEDEE` | Devuelta, Cancelada, Vencida, No disponible, Extraviado |

Reglas de uso:
- El rojo `#E11B22` solo es texto sobre blanco; sobre gris claro o negro usa `--color-enlace` o blanco, porque no llega a 4,5:1.
- No uses rojo de marca para errores: los errores y las acciones destructivas («Rechazar», «Cancelar reserva») usan `--estado-error`.
- Las sombras usan el Negro USFQ con transparencia (`rgba(35, 31, 32, …)`). No hay más colores que los de esta sección.
- El vidrio y la luz ambiental son el Blanco, el Negro USFQ y el Rojo USFQ con transparencia. No es una paleta nueva: es la misma con distinta opacidad.

## Tipografía

Fuente web gratuita de Google Fonts, sustituta de Helvetica Neue (la tipografía de apoyo del manual, que es de pago). `--fuente-base` cae a `"Helvetica Neue", Helvetica, Arial, sans-serif` si Inter no carga.

- `--fuente-base`: **Inter** 400, 500, 600 y 700.

| Uso | Variable | Tamaño | Peso |
|---|---|---|---|
| Encabezado de la tienda («Reservas. *El equipo profesional que necesitas para tu proyecto.*») | `--texto-hero` | `clamp(32px, 4.5vw, 48px)`, interlineado 1,08, espaciado −0,03 em | 600 |
| Vitrina (título de pantalla: «Revisa tu carrito.») | `--texto-vitrina` | 56 px (40 px en móvil) | 700 |
| Nombre en la tarjeta de la tienda | `--texto-nombre-tienda` | 22 px, espaciado −0,02 em | 600 |
| Título de producto y de login | — | 40 px | 700 |
| Titular de sección en dos tonos | `--texto-titular` | 28 px (22 px en móvil) | 700 |
| Título de bloque («Retiro.», «Dispositivo.») | — | 20 px | 700 |
| Destacado | `--texto-destacado` | 18 px | 600 |
| Texto general, botones y campos | `--texto-base` | 16 px | 400 (600 en botones) |
| Ayudas, fechas, pastillas y etiquetas (mínimo) | `--texto-ayuda` | 14 px | 400, 500 o 600 |

Interlineado 1,55 en el cuerpo (1,1 en h1, 1,3 en h3). Los títulos llevan espaciado de letra negativo: −0,035 em en h1, −0,025 em en h2 y −0,015 em en h3, y `text-wrap: balance`. Fechas, horas, cantidades y códigos (`R-00482`) usan cifras tabulares (`font-variant-numeric: tabular-nums`). Ningún texto por debajo de 14 px; la única excepción son los números de los contadores (carrito, pestañas) y las iniciales del avatar, que repiten información que ya está en texto. Los campos de formulario usan 16 px para que el celular no haga zoom. El serif Baskerville del manual se reserva para el logotipo; no se usa en la interfaz.

## Espacio y forma

| Variable | Valor | Uso típico |
|---|---|---|
| `--espacio-1` | 4 px | Entre icono y texto |
| `--espacio-2` | 8 px | Entre etiqueta y campo |
| `--espacio-3` | 12 px | Relleno de botones |
| `--espacio-4` | 16 px | Entre campos y margen de página en móvil |
| `--espacio-5` | 24 px | Relleno de tarjetas |
| `--espacio-6` | 32 px | Entre secciones |
| `--espacio-7` | 48 px | Margen de página en escritorio |
| `--espacio-8` | 72 px (56 px en móvil) | Entre secciones grandes de una pantalla |

- **Radios:** `--radio-pastilla` 999 px (botones, pastillas de hora, chips, etiquetas de estado); `--radio-control` 8 px (opciones de controles segmentados); `--radio-tarjeta` 12 px (campos y modales); `--radio-mosaico` 18 px (resúmenes, tarjetas de pedido, tablas, cajas de la tira de categorías); `--radio-tienda` 28 px (tarjetas de las estanterías y de la rejilla del catálogo). Los mosaicos de día y de dispositivo usan 14 px. La pastilla blanca del logotipo usa `--radio-pastilla`.
- **Sombras de la tienda:** las tarjetas del catálogo son blanco puro (sin vidrio) con `--sombra-tienda` (`0 4px 24px`, Negro USFQ al 4 %) y, al pasar el ratón, `--sombra-tienda-hover` (`0 12px 32px`, al 8 %).
- **Sombras:** elevaciones sutiles con Negro USFQ, nunca bordes pesados: `--sombra-elevada` (`0 1px 2px` al 4 % + `0 8px 24px -4px` al 6 %) en reposo y `--sombra-elevada-hover` al pasar el cursor sobre un mosaico. Las superficies de vidrio usan `--sombra-vidrio` (= `--sombra-elevada`) junto con `--vidrio-brillo`. Fuera de eso se separa con espacio y bordes de 1 px.
- **Movimiento:** dos curvas y tres duraciones. `--curva-entrada` (`cubic-bezier(0.22, 1, 0.36, 1)`) para entradas y hover; `--curva-panel` (`cubic-bezier(0.32, 0.72, 0, 1)`) para modales, hojas e indicadores que se deslizan. `--duracion-corta` 180 ms (botones, colores), `--duracion-media` 320 ms (hover, pestañas, estados), `--duracion-larga` 480 ms (entradas). Además, `--duracion-presion` 120 ms con `--escala-presion` 0,97 para el feedback al presionar y `--duracion-salida` 160 ms para cerrar diálogos (cerrar siempre es más rápido que abrir). Solo se animan `transform` y `opacity` (y el color de las pastillas al cambiar de estado). Con `prefers-reduced-motion` nada se desplaza ni escala: los cambios de color y opacidad duran 150 ms y las animaciones se omiten.
- **Área táctil:** todo elemento interactivo mide al menos 44 × 44 px.
- **Ancho:** móvil desde 360 px; contenido centrado con un máximo de 1168 px. El catálogo usa todo el ancho del contenedor: el carrito ya no es una columna fija, vive aparte (ver «Carrito»). La rejilla de tarjetas se llena sola (`auto-fill`, mínimo 232 px). Las tarjetas llevan 28 px de relleno (24 px bajo 640 px), el cuerpo de cada mosaico 16/20 px y la página deja 112 px abajo para la barra del carrito móvil.

## Vidrio líquido

El vidrio es un material con función, no un adorno: separa lo que flota (navegación, carrito, avisos, diálogos) y agrupa el contenido sin cajas pesadas.

**Receta** (una sola, en todos lados):

| Capa | Token | Valor |
|---|---|---|
| Relleno | `--vidrio-tarjeta` (tarjetas y mosaicos, blanco al 86 % con `blur(12px) saturate(180%)`) / `--vidrio` (subnavegación) / `--vidrio-denso` (campos, botón secundario, carrito móvil, diálogos, notificaciones) | Blanco al 68 % / al 84 % |
| Desenfoque del fondo | `--vidrio-desenfoque` | `blur(16px) saturate(180%)` |
| Borde de luz | `--vidrio-borde` + `--vidrio-brillo` | Borde blanco al 72 % y una línea blanca de 1 px arriba (y una sombra negra de 1 px abajo) |
| Sombra | `--sombra-vidrio` | `= --sombra-elevada`: Negro USFQ al 4 % y al 6 %, desplazada hacia abajo y difusa |
| Vidrio sobre rojo | `--vidrio-hundido` | Negro USFQ al 16 %: botones de la barra superior |

**Fondo de partículas (`<FondoDinamico />`):** detrás de toda la aplicación, login incluido, hay un `<canvas>` fijo a pantalla completa (`.fondo-dinamico`, montado en `main.tsx`; `z-index: 0`, `pointer-events: none`, `aria-hidden`). Todo el contenido de `#root` va encima con `position: relative; z-index: 1`. Dibuja en Canvas 2D a 60 FPS con densidad de píxeles `min(devicePixelRatio, 2)`, sobre la base `--color-fondo` (`#F5F5F5`).

| Token | Valor | Uso |
|---|---|---|
| `--particula-roja` | `var(--color-primario)` (`#E11B22`) | 70 % de las partículas |
| `--particula-oscura` | `var(--color-texto)` (`#231F20`) | 30 % de las partículas, a un 80 % de la intensidad de las rojas |
| `--particula-linea` | `rgba(225, 27, 34, 0.14)` | Filamentos hacia el puntero y constelación entre partículas próximas (nunca por encima del tope de la vista) |
| `--particula-alfa-tienda` | `0.165` | Opacidad máxima en catálogo, mis reservas y administración |
| `--particula-alfa-login` | `0.48` | Opacidad máxima en el login |

- **Partículas:** 190 en pantallas de 768 px o más y 90 por debajo, en tres capas de profundidad (diámetro 1,6–2,4 px, 2,4–3,4 px y 3,4–4,4 px). Las capas cercanas son más grandes, más intensas, derivan más rápido y reaccionan más. La posición inicial sale de un generador con semilla fija, así el fondo es igual en cada visita.
- **Color opaco premezclado:** cada partícula se pinta con el color ya mezclado con la base (`base + (color − base) × opacidad`), no con transparencia. Si dos partículas se tocan no se oscurecen más, así que la opacidad máxima de la vista es un tope real. Las partículas respiran ±8 %.
- **Opacidad por vista:** 0,48 en el login y 0,165 (rojo) / 0,132 (negro) en el resto. Al entrar desde el login la opacidad baja de forma gradual, sin salto.
- **Constelación:** en reposo, las partículas a menos de 95 px se unen con hilos muy tenues (hasta el 45 % de `--particula-linea`). Las líneas se pintan también con color opaco premezclado y agrupadas en 8 tonos, un trazo por tono, para que 190 partículas sigan por encima de 60 FPS.
- **Puntero (solo ratón con `hover`):** las partículas a menos de 155 px se apartan con un resorte elástico (vuelven a su sitio sin rebote) y se unen al puntero con filamentos `--particula-linea`. En pantallas táctiles no hay repulsión.
- **Scroll:** paralaje por capa (0,05, 0,12 y 0,22 del desplazamiento), con las partículas envolviendo la pantalla.
- **Pulso:** el evento `usfq:pulso-fondo` (`pulsarFondo()` en `lib/pulsoFondo.ts`) lanza una onda desde la esquina superior derecha (donde está la bolsa) que cruza la pantalla en 750 ms con salida suave: un frente de 110 px empuja las partículas con fuerza, las enciende hasta el tope de la vista y las agranda un 50 %. Se lanza al aterrizar un ítem en el carrito y al iniciar sesión.
- **Pausa:** el bucle se detiene con la pestaña oculta (`visibilitychange`) y mientras haya un diálogo modal o el carrito abierto (`.modal-backdrop` o `[role="dialog"][aria-modal="true"]`, detectado con un `MutationObserver`). Los menús no modales, como el de notificaciones, no lo pausan.
- **Movimiento reducido:** con `prefers-reduced-motion` se dibuja la constelación estática en un solo fotograma y solo se redibuja al cambiar el tamaño o la vista. Sin repulsión, paralaje ni pulso.
- **Contraste (medido leyendo los píxeles del canvas, en reposo, durante el pulso y con el puntero encima, a 1280 y 390 px):** el píxel más intenso del catálogo es `rgb(242, 209, 210)`. Sobre él, el gris secundario (`#5C5F62`) da 4,54:1 y el Negro USFQ 11,51:1. Con 0,17 el gris quedaría en 4,50:1, justo en el límite, por eso el tope de la tienda es 0,165. En el login (0,48) el píxel más oscuro es una partícula negra (`rgb(164, 163, 163)`, 2,55:1 con el gris), pero ahí no hay texto directamente sobre el fondo: todo va en la barra roja o en la tarjeta blanca. Si se cambia un token de partículas, se repite la medición. Los colores de las partículas solo existen en el fondo, nunca en texto ni en controles.
- **Rendimiento medido (Edge):** 141 FPS en escritorio (1280 px, DPR 2), 138 con el puntero y 145 durante el pulso; 144 FPS en el celular (390 px, DPR 3). Con la CPU 4 veces más lenta: 60 FPS en escritorio y 122 en el celular.

**Dónde va:**
- Tarjetas de la tienda y tarjeta del login: **Cristal Líquido Óptico**, vidrio transparente con lente (ver abajo). Otras tarjetas y mosaicos de ítem: `--vidrio-tarjeta`. Subnavegación: `--vidrio`.
- Campos, botón secundario, pestañas segmentadas, barra flotante del carrito en el celular, diálogos y notificaciones: `--vidrio-denso`.
- Bajo 640 px los mosaicos no desenfocan el fondo (al 86 % de blanco no se nota y cada desenfoque es una capa de GPU), y la hoja inferior es blanca sólida.
- **No va** en la barra superior (es Rojo USFQ sólido con borde de luz, para que el texto blanco mantenga 4,5:1), ni debajo de las fotos (la foto vive en un panel blanco sólido), ni dentro de otro vidrio: una tarjeta dentro de otra es blanca plana con borde `--color-borde`.

**Contraste:** el texto nunca va sobre un vidrio con menos del 68 % de blanco. Sobre la luz ambiental más intensa, el Gris tinta sigue por encima de 4,5:1.

**Sin vidrio cuando se pide:** con `prefers-reduced-transparency`, `prefers-contrast: more` o un navegador sin `backdrop-filter`, los tokens de vidrio pasan a Blanco sólido y bordes `--color-borde`. La interfaz se ve igual de ordenada, solo opaca.

### Cristal Líquido Óptico (`.cristal-liquido`)

Vidrio **transparente en reposo**, como el de iOS 26: a través de cada tarjeta se ve el fondo de partículas, y en el borde las partículas se doblan, se amplían y se separan en color, como al cruzar el canto de una lente convexa. Va en las **tarjetas de la tienda** (estanterías y rejilla) y la **tarjeta del login**. Las **cajas de categoría** y el **carrito aparte** son blancos sólidos y solo llevan el bisel.

| Parte | Token | Valor |
|---|---|---|
| Fondo del vidrio | `--cristal-fondo` / `--cristal-fondo-hover` | Degradado a 145° de blanco al 52 % → 26 % → 42 % / 60 % → 48 % → 54 % con el ratón encima |
| Fondo del vidrio del login | `--cristal-fondo-login` | 74 % → 60 % → 70 %: las partículas del login van a 0,48 y el gris necesita más blanco detrás |
| Óptica del vidrio | `--cristal-optica` | `backdrop-filter: saturate(1.85) brightness(1.04)`: aviva y aclara lo de detrás |
| Borde de luz | `--cristal-borde` | 1 px blanco al 78 % |
| Bisel Fresnel | `--cristal-fresnel` | Reflejo superior `inset 0 2px 2px` blanco al 95 %, rebote inferior Rojo USFQ al 14 %, laterales blanco al 65 % y Negro al 8 %, sombra `0 14px 34px` Negro al 9 % |
| Reflejo especular | `--cristal-reflejo` | Blanco al 55 %, círculo de 220 px que sigue al cursor por toda la superficie (`::after`, debajo del texto) |
| Bisel de superficies sólidas | `--cristal-bisel` / `--cristal-bisel-activo` | Cajas de categoría (la elegida con reflejo superior de 3 px) y canto del carrito |

- **Lente SDF:** `lib/lenteCristal.ts` calcula una sola vez un mapa de normales de rectángulo redondeado de 256 × 256 (`ImageData`). En el 78 % interior es neutro `rgb(128, 128, 0)`. En el 22 % exterior el desplazamiento crece hacia el borde con curva cuadrática y llega a 11 px (lo que haría un `feDisplacementMap` con `scale="22"`). El canal azul guarda la máscara del borde.
- **Quién dibuja la refracción:** el fondo de partículas (`FondoDinamico.tsx`) estira el mapa sobre cada superficie visible y dibuja debajo de ella las partículas como se verían a través del vidrio:
  - **Centro (vidrio claro):** ampliadas un 25 % y al 55 %.
  - **Borde:** desplazadas hacia fuera, estiradas a lo largo de la normal (hasta 2,6 veces) y con un fleco Rojo USFQ 1,5 px más afuera (aberración cromática).
  - **Tope:** como todo el fondo, cada forma usa color opaco premezclado y nunca pasa de la opacidad máxima de la vista.
- **Por qué no es un filtro SVG en `backdrop-filter`:** Chromium calcula esos filtros en la CPU y, como las partículas cambian en cada fotograma, los repite por tarjeta en cada uno. Medido con 9 tarjetas de 260 × 380 px a densidad 2 sobre un fondo animado:

  | Variante | FPS |
  |---|---|
  | Sin filtro | 144 |
  | `blur(20px) saturate(1.85)` en CSS | 144 |
  | Un `feDisplacementMap` | 64 |
  | Rojo y cian por separado | 35 |
  | Aberración RGB sin esmerilado | 28 |
  | Lente completa con esmerilado | 12 |

  En la app, la lente completa dejaba el catálogo en 8 FPS. Calculada en el canvas cuesta unas operaciones por partícula y funciona igual en Chromium, Safari, Firefox y el celular.
- **Solo lo visible:** `<FiltroCristalLiquido />` (montado en `main.tsx`, no pinta nada) marca `data-en-vista` con un `IntersectionObserver` (120 px de margen) y el fondo solo calcula la lente para esas superficies.
- **Reflejo:** el mismo componente escribe `--mx` / `--my` en la superficie con `data-cristal-brillo` bajo el ratón, como mucho una vez por fotograma; al salir se borran. Solo con ratón y sin movimiento reducido.
- **Fotos:** las de producto suelen tener fondo blanco; sobre el vidrio se multiplican (`mix-blend-mode: multiply`) para que ese blanco se funda con el cristal en vez de verse como un recuadro.
- **Movimiento reducido:** el fondo queda en un fotograma con la lente aplicada y se vuelve a dibujar al hacer scroll o al cambiar el catálogo, para que la refracción siga alineada. Sin reflejo.
- **Menos transparencia** (`prefers-reduced-transparency`, `prefers-contrast: more` o sin `backdrop-filter`): el vidrio pasa a blanco sólido.
- **Contraste (medido en vivo):** con el texto y las fotos ocultos, se captura el fondo real detrás de cada texto y se toma su píxel más oscuro. Se tomaron cuatro muestras, una de ellas durante el pulso del carrito, a 1280 y a 390 px.
  - **Catálogo:** el peor caso es el gris `#5C5F62` con 5,69:1.
  - **Login:** el peor caso es el enlace `--color-enlace` con 5,09:1.
  - **Cálculo sin desenfoque:** el píxel de partícula más intenso, saturado ×1,85 y con brillo 1,04, bajo el 26 % de blanco del vidrio, deja al gris en 5,15:1. Por eso el texto no necesita halo.
- **Rendimiento medido (Edge):**

  | Situación | FPS |
  |---|---|
  | Catálogo en escritorio (1280 px, densidad 2) | 128 |
  | Escritorio, moviendo el ratón entre tarjetas | 68–77 |
  | Login en escritorio | 138 |
  | Catálogo en el celular (390 px, densidad 3) | 144 |
  | CPU 4 veces más lenta | 64 en escritorio, 117 en el celular |

  Para llegar ahí, la constelación usa una rejilla espacial en vez de comparar todos los pares, el scroll se lee una vez por fotograma y el estado del diálogo lo guarda el observador del DOM.

## Tokens en CSS

Estas variables van en `client/src/styles/tokens.css` y se importan una sola vez en la entrada de la app:

```css
:root {
  /* Marca */
  --color-primario: #e11b22;
  --color-primario-hover: #b3151b;
  --color-enlace: #c41b1e;
  --color-texto: #231f20;
  --color-texto-secundario: #5c5f62;
  --color-fondo: #f5f5f5;
  --color-superficie: #ffffff;
  --color-borde: #d9dadb;
  --color-borde-campo: #767779;
  --color-foco: #1d4f91;

  /* Estados */
  --estado-ok: #1b6b3a;
  --estado-ok-fondo: #e3f3e8;
  --estado-aviso: #7a4a00;
  --estado-aviso-fondo: #fbf1df;
  --estado-error: #b3261e;
  --estado-error-fondo: #fbecea;
  --estado-info: #1d4f91;
  --estado-info-fondo: #e6eef8;
  --estado-neutro: #3f4245;
  --estado-neutro-fondo: #ecedee;

  /* Tipografía */
  --fuente-base: "Inter", "Helvetica Neue", Helvetica, Arial, sans-serif;
  --texto-pantalla: 2rem;   /* actual; se reemplaza por --texto-vitrina en F1 */
  --texto-seccion: 1.5rem;  /* actual; se reemplaza por --texto-titular en F1 */
  --texto-vitrina: 3.5rem;
  --texto-titular: 1.75rem;
  --texto-destacado: 1.125rem;
  --texto-base: 1rem;
  --texto-ayuda: 0.875rem;

  /* Espacio */
  --espacio-1: 4px;
  --espacio-2: 8px;
  --espacio-3: 12px;
  --espacio-4: 16px;
  --espacio-5: 24px;
  --espacio-6: 32px;
  --espacio-7: 48px;
  --espacio-8: 72px;

  /* Forma */
  --radio-control: 8px;
  --radio-tarjeta: 12px;
  --radio-pastilla: 999px;
  --radio-mosaico: 18px;
  --sombra-tarjeta: 0 1px 3px rgba(35, 31, 32, 0.12);
  --sombra-mosaico: 0 2px 12px rgba(35, 31, 32, 0.06);
  --sombra-mosaico-hover: 0 10px 30px rgba(35, 31, 32, 0.12);
  --sombra-elevada: 0 1px 2px rgba(35, 31, 32, 0.04), 0 8px 24px -4px rgba(35, 31, 32, 0.06);
  --sombra-elevada-hover: 0 2px 4px rgba(35, 31, 32, 0.05), 0 16px 36px -6px rgba(35, 31, 32, 0.12);
  --radio-tienda: 28px;
  --sombra-tienda: 0 4px 24px rgba(35, 31, 32, 0.04);
  --sombra-tienda-hover: 0 12px 32px rgba(35, 31, 32, 0.08);
  --texto-hero: clamp(2rem, 4.5vw, 3rem);
  --texto-nombre-tienda: 1.375rem;
  --texto-login: clamp(1.75rem, 1.5rem + 1vw, 2.25rem);
  --sombra-cajon: -16px 0 48px rgba(35, 31, 32, 0.12);
  --area-tactil: 44px;
  --logo-pastilla-alto: 38px;

  /* Pie de página */
  --pie-fondo: rgba(255, 255, 255, 0.8);
  --pie-borde: rgba(35, 31, 32, 0.08);

  /* Movimiento */
  --curva-entrada: cubic-bezier(0.22, 1, 0.36, 1);
  --curva-resorte: cubic-bezier(0.34, 1.56, 0.64, 1); /* solo microinteracciones táctiles */
  --duracion-agregado: 220ms;
  --duracion-emergente: 260ms;
  --duracion-indicador: 380ms;
  --duracion-burbujas: 450ms;
  --duracion-mantener: 1100ms;

  /* Píldora óptica */
  --pildora-oscura: var(--color-texto);
  --pildora-borde-oscura: rgba(255, 255, 255, 0.14);
  --pildora-brillo-oscura: inset 0 1px 1px rgba(255, 255, 255, 0.22);
  --pildora-sombra-oscura: 0 1px 2px rgba(35, 31, 32, 0.16), 0 8px 24px -6px rgba(35, 31, 32, 0.32);
  --pildora-texto-tenue: rgba(255, 255, 255, 0.72);
  --pildora-hover-oscura: rgba(255, 255, 255, 0.1);
  --pildora-borde-clara: rgba(35, 31, 32, 0.14);
  --pildora-brillo-clara: inset 0 1px 0 rgba(255, 255, 255, 1), inset 0 -1px 0 rgba(35, 31, 32, 0.06);
  --pildora-sombra-clara: 0 1px 2px rgba(35, 31, 32, 0.04), 0 6px 18px -6px rgba(35, 31, 32, 0.14);
  --burbuja-relleno: rgba(225, 27, 34, 0.16);
  --burbuja-borde: rgba(225, 27, 34, 0.55);
  --burbuja-brillo: rgba(255, 255, 255, 0.95);
  --curva-panel: cubic-bezier(0.32, 0.72, 0, 1);
  --duracion-corta: 180ms;
  --duracion-media: 320ms;
  --duracion-larga: 480ms;

  /* Vidrio líquido: Blanco y Negro USFQ con transparencia, nunca colores nuevos */
  --vidrio: rgba(255, 255, 255, 0.68);
  --vidrio-denso: rgba(255, 255, 255, 0.84);
  --vidrio-borde: rgba(255, 255, 255, 0.72);
  --vidrio-hundido: rgba(35, 31, 32, 0.16);
  --vidrio-desenfoque: blur(16px) saturate(180%);
  --vidrio-brillo: inset 0 1px 0 rgba(255, 255, 255, 0.95), inset 0 -1px 0 rgba(35, 31, 32, 0.05);
  --sombra-vidrio: var(--sombra-elevada);

  /* Tarjetas sobre el fondo de partículas: blanco casi opaco */
  --vidrio-tarjeta: rgba(255, 255, 255, 0.86);
  --vidrio-tarjeta-desenfoque: blur(12px) saturate(180%);

  /* Fondo de partículas (solo <FondoDinamico />) */
  --particula-roja: var(--color-primario);
  --particula-oscura: var(--color-texto);
  --particula-linea: rgba(225, 27, 34, 0.14);
  --particula-alfa-tienda: 0.165;
  --particula-alfa-login: 0.48;

  /* Cristal Líquido Óptico (.cristal-liquido); la lente SDF la dibuja el fondo de partículas */
  --cristal-fondo: linear-gradient(145deg, rgba(255, 255, 255, 0.52) 0%, rgba(255, 255, 255, 0.26) 55%, rgba(255, 255, 255, 0.42) 100%);
  --cristal-fondo-hover: linear-gradient(145deg, rgba(255, 255, 255, 0.6) 0%, rgba(255, 255, 255, 0.48) 55%, rgba(255, 255, 255, 0.54) 100%);
  --cristal-fondo-login: linear-gradient(145deg, rgba(255, 255, 255, 0.74) 0%, rgba(255, 255, 255, 0.6) 55%, rgba(255, 255, 255, 0.7) 100%);
  --cristal-optica: saturate(1.85) brightness(1.04);
  --cristal-borde: rgba(255, 255, 255, 0.78);
  --cristal-fresnel: inset 0 2px 2px rgba(255, 255, 255, 0.95), inset 0 -2px 6px rgba(225, 27, 34, 0.14),
    inset 2px 0 4px rgba(255, 255, 255, 0.65), inset -2px 0 4px rgba(35, 31, 32, 0.08), 0 14px 34px rgba(35, 31, 32, 0.09);
  --cristal-reflejo: rgba(255, 255, 255, 0.55);
  --cristal-bisel: inset 0 1.5px 1px rgba(255, 255, 255, 0.95), inset 1.5px 0 2px rgba(255, 255, 255, 0.65),
    inset -1.5px 0 2px rgba(35, 31, 32, 0.06), inset 0 -2px 4px rgba(225, 27, 34, 0.08);
  --cristal-bisel-activo: inset 0 3px 2px rgba(255, 255, 255, 1), inset 1.5px 0 2px rgba(255, 255, 255, 0.75),
    inset -1.5px 0 2px rgba(35, 31, 32, 0.08), inset 0 -3px 6px rgba(225, 27, 34, 0.12);
}

@media (max-width: 640px) {
  :root { --texto-vitrina: 2.5rem; --texto-titular: 1.375rem; --espacio-8: 56px; }
}

@media (prefers-reduced-transparency: reduce), (prefers-contrast: more) {
  :root {
    --vidrio: var(--color-superficie);
    --vidrio-denso: var(--color-superficie);
    --vidrio-borde: var(--color-borde);
    --vidrio-desenfoque: none;
  }
}
```

El fallback para navegadores sin `backdrop-filter` (`@supports not`) hace lo mismo y vive también en `tokens.css`.

## Componentes

Todos usan solo variables. Toda lista, formulario o acción tiene los cuatro estados: **cargando**, **vacío**, **error** y **éxito**.

### Botones

| Tipo | Aspecto | Uso |
|---|---|---|
| Primario | Fondo `--color-primario`, texto blanco, borde de luz arriba y sombra roja suave debajo | Una sola acción principal por pantalla: «Agregar al carrito» en el detalle, «Iniciar sesión». En el carrito la acción principal es el deslizador «Desliza para confirmar reserva» (píldora óptica) |
| Oscuro | Fondo `--color-texto`, texto blanco | La acción que se repite en cada fila de una lista: «Aprobar» en la bandeja del admin |
| Secundario | Vidrio (`--vidrio-denso` con desenfoque y borde de luz), borde `--color-borde-campo` 1 px (`--color-texto` y blanco sólido al hover), texto `--color-texto` | «Agregar» en los mosaicos, «Modificar», «Descargar Excel», «Cambiar fecha» |
| Peligro | Fondo `--estado-error`, texto blanco | Confirmar cancelar reserva, bloquear o dar de baja; siempre dentro de una confirmación |
| Texto | Sin borde, texto `--color-enlace` subrayado en reposo (también en pantallas táctiles) | «Cambiar horario», «Quitar», «¿Olvidaste tu contraseña?». Las destructivas («Rechazar», «Cancelar») van en `--estado-error` |

- Forma de pastilla (`--radio-pastilla`), texto 16 px 600, altura mínima 44 px, relleno lateral 22 px (16 px en la versión pequeña, que mantiene los 44 px de alto).
- Al presionar se reducen al 97 % en 120 ms.
- Hover: primario pasa a `--color-primario-hover`. Foco: anillo de 3 px `--color-foco` con separación de 2 px.
- **Cargando:** el botón queda deshabilitado, muestra un indicador y cambia el texto a «Enviando…». No cambia de tamaño.
- **Deshabilitado:** fondo `--estado-neutro-fondo`, texto `--color-texto-secundario`, con la razón escrita al lado.

### Píldora óptica (Optical Pill)

Cápsulas táctiles (`--radio-pastilla`) con profundidad de vidrio óptico, solo en Negro y Blanco USFQ: el rojo aparece únicamente como relleno de progreso y en las micro-burbujas. Todo se anima con `transform`, `opacity` y `clip-path` (GPU), sin WebGL.

| Variante | Clase | Aspecto | Uso |
|---|---|---|---|
| Oscura | `.optical-pill-dark` | Fondo `--pildora-oscura` (Negro USFQ), borde especular `--pildora-borde-oscura` (blanco al 14 %), brillo interno `--pildora-brillo-oscura` (`inset 0 1px 1px` blanco al 22 %) y sombra ambiental `--pildora-sombra-oscura`. Texto blanco; el secundario, `--pildora-texto-tenue` (blanco al 72 %, 9:1) | Stepper de cantidad, deslizador de confirmar, burbuja de resultados, mini-píldora «Copiado al portapapeles» |
| Clara | `.optical-pill-light` | Fondo blanco, borde `--pildora-borde-clara` (Negro al 14 %; en el buscador, `--color-borde-campo` para 3:1), brillo `--pildora-brillo-clara` y sombra `--pildora-sombra-clara` | Buscador sobre el fondo de partículas, mantener presionado, copiar |

**Resorte:** `--curva-resorte` (`cubic-bezier(0.34, 1.56, 0.64, 1)`, sobrepasa un poco y vuelve) solo para microinteracciones táctiles: retornos, emergencias y check. Duraciones: `--duracion-agregado` 220 ms, `--duracion-emergente` 260 ms, `--duracion-indicador` 380 ms, `--duracion-burbujas` 450 ms, `--duracion-mantener` 1,1 s.

**Micro-burbujas de confirmación** (`emitirBurbujas()` en `lib/microinteracciones.ts`): al completar una acción (agregar, confirmar, copiar, cancelar) brotan 4 burbujas de 4–7 px de la esquina superior derecha del control, en trayectorias fijas (nunca aleatorias) y escalonadas 0/40/70/100 ms; flotan y se disipan en 450 ms. Son decorativas (`aria-hidden`), viven en una capa fija sobre el documento (no las recorta el `overflow` de la cápsula ni mueven el layout) y se borran al terminar. Relleno `--burbuja-relleno` (Rojo USFQ al 16 %) con brillo blanco y borde `--burbuja-borde`.

Las cinco microinteracciones:

1. **Stepper de cantidad** (detalle del ítem, `.stepper-optico`): píldora oscura de tres cámaras `−` | `2 · 5 disp.` | `+`, botones de 44 px. Al pulsar, el botón da un micro-empujón de ±3 px en la dirección del cambio y vuelve con resorte (240 ms), y un «+1» / «−1» sube desde él y se desvanece en 380 ms. «Agregar al carrito» muestra **«✓ Agregado»** con micro-burbujas durante 220 ms y luego despega el vuelo parabólico hacia la bolsa.
2. **Buscador con burbuja emergente** (catálogo): el buscador es una píldora clara. Solo cuando hay texto escrito (`busqueda.trim().length > 0`; elegir una categoría no basta) brota del borde superior derecho una burbuja oscura conectada (con una gota de unión) que dice «4 resultados» en tiempo real y lleva un «×» de 44 px de área táctil que borra solo el texto: la categoría elegida se mantiene. Entra con `translateY` + `scale` desde su base en 260 ms con resorte; el campo reserva sitio a la derecha para que el texto no pase bajo ella. Oculta, es `inert`.
3. **Deslizar para confirmar** (`DeslizadorConfirmar`, carrito): sustituye al botón «Confirmar reserva» y es la única acción principal del carrito. Píldora oscura de 56 px con un tirador blanco de 48 px. El tirador sigue al dedo o al ratón 1:1 (sin transición, sin re-render) y se estira un poco al arrastrar; detrás, una estela líquida en Rojo USFQ lo sigue con `clip-path`. Más allá de los extremos cede con resistencia (sin topes secos). Pasado el 80 % el texto cambia a «Suelta para confirmar»; al soltar (o con un impulso rápido pasado el 40 %) completa con resorte, si no vuelve. Al enviar, la cápsula queda llena con «✓ Reserva enviada» y micro-burbujas. Mientras no hay horario válido o hay conflictos queda en su sitio atenuada (sin saltos de layout). Teclado: Enter o Espacio sobre el tirador.
4. **Mantener presionado** (`BotonMantener`): para acciones destructivas: cancelar una reserva (Mis reservas, sin diálogo: el gesto es la confirmación), rechazar y cancelar en los diálogos del administrador y quitar un contacto de Seguridad. Una onda en Rojo USFQ avanza de izquierda a derecha durante 1,1 s en `linear` (representa tiempo) con el porcentaje escrito; es una copia del botón recortada con `clip-path`, así el texto blanco sobre rojo mantiene 4,8:1 en cualquier punto. En los últimos 300 ms tiembla ±1 px. Si se suelta antes, retrocede con resorte; al 100 % ejecuta la acción, muestra «✓ Cancelado», «✓ Rechazado» o «✓ Quitado» con micro-burbujas, y luego se actualiza la vista: en Mis reservas, tras 350 ms la tarjeta pasa a «Cancelada» sin recargar (la lista se refresca por detrás, sin esqueletos); en el administrador, el diálogo o la fila se cierran 0,7 s después. Si la acción falla, vuelve a reposo y el error se muestra en el banner. Teclado: mantener Enter o Espacio.
5. **Copia líquida** (`BotonCopiar`): el código de la reserva (Mis reservas y la pantalla de éxito del carrito) y el correo institucional del estudiante (bandeja y entregas del administrador) son píldoras claras con el icono de copiar. Al copiar, el icono se convierte en un check que se dibuja, una mini-píldora oscura «Copiado al portapapeles» sube con resorte y se desvanece, y vuelve a reposo a los 1,6 s. Sin API del portapapeles (http local) usa un respaldo.

**Accesibilidad:** todos los textos ≥ 14 px; áreas táctiles de 44 px; los anuncios van por `role="status"` (los efectos son `aria-hidden`); el deslizador y mantener explican su uso con `aria-describedby`. **Con `prefers-reduced-motion`:** sin resortes, sin empujones, sin temblor, sin burbujas ni flotantes; el deslizador se confirma con un clic (sigue fijo en el carrito, atenuado mientras el horario no es válido) y mantener presionado se reemplaza por una confirmación estándar (`window.confirm` con la pregunta concreta, p. ej. «¿Rechazar la solicitud R-00011?»): un toque accidental nunca cancela, rechaza ni quita nada; la burbuja del buscador solo aparece por opacidad.

### Campos de formulario

- Etiqueta siempre visible arriba (no solo placeholder), 14 px 600. Borde 1 px `--color-borde-campo` (`--color-texto` al hover), radio `--radio-tarjeta`, altura 44 px, relleno `--vidrio-denso` con una sombra interior leve; al enfocar pasa a blanco sólido. El cursor de escritura es Rojo USFQ.
- **Pestañas en pastilla** (el catálogo usa ahora la tira de categorías): vidrio `--vidrio-denso` con borde `--color-borde-campo`; la activa es Negro USFQ con texto blanco.
- **Control segmentado** para elegir entre pocas opciones (duración de la reserva, pestañas): fondo `--estado-neutro-fondo`, columnas iguales, una lámina blanca que se desliza bajo la opción elegida (texto `--color-texto`; las demás en `--color-texto-secundario`, todas en 600) y `aria-pressed`. Cada opción mide 44 px de alto.
- Obligatorios se marcan con la palabra «(obligatorio)»; los opcionales, con «(opcional)». La nota del motivo es opcional.
- **Error:** borde y mensaje en `--estado-error`, con icono, debajo del campo y enlazado con `aria-describedby`. El mensaje dice qué pasó y cómo arreglarlo.
- **Éxito:** solo se confirma al enviar, no campo por campo.

### Horario dentro del carrito

- El catálogo no tiene formularios arriba. **Fecha de retiro, hora de retiro, fecha de devolución, hora de devolución y duración** («Menos de un mes» o «Durante el semestre») viven en el bloque **«Fecha y horario»** del carrito (panel aparte que entra desde la derecha, hoja en el celular), separado de los ítems por una línea fina. Fechas en rejilla de dos columnas; la duración ocupa el ancho completo.
- Mismas reglas de siempre: lunes a viernes, 8:00–17:20 hora de Quito (D6), retiro no en el pasado, devolución posterior al retiro y «Menos de un mes» hasta 31 días. El error se muestra debajo con el mensaje de qué arreglar.
- Con un horario válido se consulta la disponibilidad (`GET /api/availability`) y el catálogo pasa a mostrar lo libre en ese horario. Cada ítem del carrito que choca se marca en rojo suave (`--estado-error-fondo`, borde `--estado-error`) con «No disponible en ese horario.», y arriba del botón aparece el aviso para cambiar la hora o quitarlo.
- **«Desliza para confirmar reserva»**, la única acción principal del carrito, se habilita solo con horario válido, la disponibilidad ya consultada y ningún ítem en conflicto. Al enviar, el servidor vuelve a validar (`POST /api/reservations/validate`) antes de crear la reserva.

### Catálogo

Estructura editorial de tienda, de arriba abajo:

1. **Encabezado en dos tonos** (`.tienda-hero`, relleno 48 px arriba y 32 px abajo desde 768 px): a la izquierda el `h1` «**Reservas.** El equipo profesional que necesitas para tu proyecto.», con la primera frase en `--color-texto` y el resto en `--color-texto-secundario` (`--texto-hero`, 600). A la derecha, separado por una línea `--color-borde`, el bloque de asistencia: «Horario de atención», «Lun–Vie · 8:00–17:20», cuántas reservas activas tiene el usuario (en revisión, aprobadas o retiradas, contadas de sus datos reales) y el enlace «Mis reservas». En el celular el bloque va debajo del titular en dos líneas.
2. **Tira de categorías** (`.tira-categorias`): fila desplazable sin barra visible. Cada categoría es una caja blanca de 72 × 72 px con un icono lineal propio (lucide, lienzo de 24 × 24, trazo 1,75; **ninguno se repite**) (`--radio-mosaico`, `--cristal-bisel` y `--sombra-tienda`) con su icono y la etiqueta debajo en 14 px 600. «Todos» primero, luego **las categorías reales de la base de datos** (no una lista fija), y al final Kits y Espacios. La elegida lleva un contorno de 2 px `--color-texto`, el reflejo superior marcado de `--cristal-bisel-activo` y la etiqueta en negro (`aria-pressed`). Debajo, el buscador.
   - **Iconos únicos** (`asignarIconos` en `StudentDashboard.tsx`): Todos → cuadrícula, Kits → caja y Espacios → edificio quedan reservados. Cada categoría de la base de datos toma, en el orden de la tira, el primer candidato semántico libre según su nombre: Accesorios de Cámara → batería, Accesorios de Video → videocámara, Cámaras → cámara, Foto → diafragma, Óptica → enfoque, Grabadoras y Mezcladoras → faders, Microfonía → micrófono, Grip → claqueta, Trípodes → trípode (dibujado con `createLucideIcon`, lucide no lo trae), Interactividad → gafas VR, Medios interactivos → control, Luces → bombilla, MOJO → smartphone; hay reglas para drones, audio, computadores, monitores y cables. Una categoría nueva sin regla, o con sus candidatos ocupados, toma un icono libre de reserva. Las tarjetas sin foto y el detalle usan el mismo icono que su categoría.
3. **Vista general («Todos», sin búsqueda): estanterías horizontales.** Cada una tiene un titular en dos tonos (`--texto-titular`, 600) y un carril con `scroll-snap`: como máximo **cinco estanterías curadas**: «Disponibles ahora. *Listos para tu próximo proyecto.*» (o «Libres en tu horario.» cuando el carrito ya tiene horario), «Cámaras.» (categorías cuyo nombre contiene «cámara»), «Óptica y Grip.» (óptica, grip y trípodes), «Kits.» y «Espacios.». Una estantería sin ítems no se muestra; cada categoría suelta se abre desde la tira o el buscador. Flechas circulares `<` / `>` de 44 px en vidrio `--vidrio-denso` con `blur(12px)`, solo con ratón.
4. **Al elegir una categoría o buscar: rejilla limpia** de las mismas tarjetas (`repeat(auto-fill, minmax(232px, 1fr))`) con el titular «Cámaras. *2 resultados.*».
5. El catálogo termina en la última estantería o rejilla; no hay enlaces sueltos debajo. Los atajos y el reglamento viven en el **pie de página** (ver «Pie de página»).

No hay estantería «Lo más pedido» mientras no exista un conteo real de reservas.

### Tarjeta de la tienda (ítem o espacio)

Tarjeta de **Cristal Líquido Óptico** (`.cristal-liquido`: vidrio transparente con lente SDF en el borde, borde de luz y bisel Fresnel; las fotos se multiplican con el vidrio) con `--radio-tienda` (28 px) y `--sombra-tienda`. Jerarquía invertida: arriba a la izquierda la **categoría** en mayúsculas (14 px 600, `--color-texto-secundario`), debajo el **nombre** (22 px 600, hasta tres líneas) y la insignia cuando aplica; la **mitad inferior es la foto** centrada con aire alrededor (`object-fit: contain`). Todo la tarjeta es un botón que abre el detalle («Ver detalles de …» para lectores de pantalla); el flujo D2 no cambia. En las estanterías mide entre 232 y 280 px de ancho; alto mínimo 380 px (340 px bajo 640 px).

- **Insignia mínima** debajo del nombre, solo cuando aplica: «No disponible» (sin unidades libres, o ocupado en el horario del carrito) o «Solo profesores» con candado en los espacios, para estudiantes (D17).
- **Sin foto:** icono de la categoría sobre el panel blanco, nunca una imagen inventada.
- **Cargando:** una estantería de tarjetas esqueleto con las mismas medidas. **Error:** aviso con el mensaje sobre el catálogo. **Vacío:** «No hay equipos que coincidan» con botón secundario «Limpiar filtros».

### Detalle del ítem (diálogo)

Diálogo de vidrio (`--vidrio-denso`, `blur(16px) saturate(180%)`), de 560 px de ancho y hoja que sube desde abajo en el celular. Se cierra con el botón redondo de 44 px arriba a la derecha, con Escape o tocando fuera.

- **Foto grande** en panel blanco 16:10 de borde a borde; debajo, categoría, nombre, pastilla de disponibilidad con «n de m disponibles», descripción técnica y, si aplica, la nota de mantenimiento en `--estado-aviso` (D15).
- **Ítem numerado (D16): «Elige el número de dispositivo»**, una fila por unidad (nombre y S/N). La elegida lleva borde `--estado-ok`, fondo `--estado-ok-fondo` y un check; las ocupadas o en el carrito, deshabilitadas con «No disponible».
- **Ítem con stock: «Cantidad»** con el stepper de la píldora óptica (− | cantidad · disponible | +, botones de 44 px), entre 1 y las unidades libres. La unidad se asigna automáticamente.
- **Kits:** la línea «Incluye: 2× …».
- **Un solo botón primario rojo, «Agregar al carrito»**, pegado abajo del diálogo para que no se pierda al desplazarse. Al pulsarlo muestra «✓ Agregado» 220 ms y luego despega el vuelo a la bolsa. Si el usuario no puede reservar (espacio y no es profesor, o perfil bloqueado) el botón se reemplaza por la pastilla con el motivo.

### Barra superior y login

- **Barra superior** en `--color-primario` sólido, con un borde de luz arriba y una sombra roja suave debajo, texto blanco. Sus botones (notificaciones, bolsa del carrito, idioma, cerrar sesión) son pastillas de vidrio hundido (`--vidrio-hundido`, borde blanco al 34 %), y su anillo de foco es blanco. Contenido: el **logotipo oficial** (ver «Logotipos»), la bolsa del carrito (solo estudiantes y profesores) junto a las notificaciones, con su insignia numérica, y el avatar con iniciales sobre negro. Sin subtítulo.
- **Login** en una tarjeta de Cristal Líquido Óptico (`--radio-tienda`, `--sombra-tienda-hover`, 480 px de ancho, con reflejo que sigue al cursor) centrada sobre la luz ambiental: titular en dos tonos «**Reservas USFQ.** El equipo y espacios de COCOA para tus proyectos.» (`--texto-login`, 600), «Inicia sesión con tu cuenta institucional», campos de 44 px con anillo de foco de 3 px, botón primario de ancho completo y el enlace «¿Olvidaste tu contraseña?». El acceso es con correo institucional y contraseña (no hay código de un solo uso). No hay registro abierto (D18).
- **Subnavegación** (Catálogo, Mis reservas): franja de vidrio bajo la barra roja; la pestaña actual en `--color-enlace` con subrayado de 3 px `--color-primario`.

### Logotipos

Los dos logotipos oficiales de Bodega COCOA viven en `client/public/` como PNG con fondo transparente, recortados al borde del dibujo (los originales de 2720 × 1530 px quedan fuera del repositorio, en `docs/marca/originales/`). Llevan las siglas USFQ con el dragón rojo; nunca el escudo clásico.

| Archivo | Forma | Dónde | Medidas |
|---|---|---|---|
| `LogoBodegaCOCOA2.png` (591 × 112 px) | Horizontal: «USFQ \| Bodega COCOA» | Barra superior, en todas las vistas (login incluido) | Pastilla blanca `--color-superficie`, `--radio-pastilla`, alto `--logo-pastilla-alto` (38 px), relleno 5 × 14 px; imagen a 28 px de alto con `object-fit: contain` |
| `LogoBodegaCOCOA3.png` (438 × 192 px) | Apilado: «USFQ» y «Bodega COCOA» debajo | Primera columna del pie | 64 px de alto como máximo, ancho automático, `object-fit: contain` |

- **Por qué la pastilla:** el dragón es Rojo USFQ y no se lee sobre la barra roja; el blanco le da fondo propio sin recolorear la marca.
- **Es un enlace** (`alt="USFQ - Bodega COCOA"`, `href="/"`): con sesión vuelve al inicio del catálogo (estudiantes y profesores) o a Solicitudes (administrador) y sube al principio de la página. La pastilla mide 38 px y su área táctil se extiende a 44 px con un pseudo-elemento. Al presionar escala a `--escala-presion`; foco con anillo blanco de 2 px.
- No se recolorea, no se estira ni se pone sobre fotos. El texto «Bodega COCOA» del logotipo no reemplaza al texto de la interfaz: todo lo que se lee sigue en `translations.ts`.

### Pie de página

Pie editorial (`Footer.tsx`) al final de Catálogo, Mis reservas y Administración. Fondo `--pie-fondo` (blanco al 80 % sobre las partículas), línea superior de 1 px `--pie-borde` (Negro USFQ al 8 %), texto de 14 px en `--color-texto-secundario` y títulos de 14 px 600 en `--color-texto`. Mismo ancho máximo y márgenes que el catálogo (1280 px, 16 px de margen; 48 px desde 1024 px).

1. **Columnas** (tres desde 768 px en proporción 1,4 : 1 : 1 con 48 px de separación; una sola columna apilada en el celular):
   - **Marca:** `LogoBodegaCOCOA3.png` y «Sistema oficial de préstamo de equipos audiovisuales y espacios académicos — Colegio de Comunicación y Artes Contemporáneas (COCOA), Universidad San Francisco de Quito.» (42 caracteres de ancho como máximo).
   - **Atención:** «Atención en Bodega — Lunes a viernes, 08:00 a 17:20 (hora de Quito).» y «Ubicación — Campus Cumbayá, Diego de Robles y Vía Interoceánica, Quito – Ecuador.».
   - **Enlaces** (`<nav>`): estudiantes y profesores ven «Catálogo de equipos» y «Mis reservas»; el administrador, «Solicitudes», «Entregas y devoluciones» e «Inventario». Todos cambian de vista y suben al inicio. El último es «Reglamento de préstamo / Ayuda», que despliega debajo de las columnas, a todo el ancho y tras una línea fina, las reglas reales del PRD (horario D6, carrito de 1 h D11, revisión, cancelar hasta 1 h antes, bloqueo de 2 semanas D13, espacios solo para profesores D17). Los enlaces son texto en `--color-texto` de 44 px de alto, subrayado solo al pasar el ratón; el reglamento abierto va en 600 (`aria-expanded`).
2. **Línea legal**, tras una línea fina `--pie-borde`: «© 2026 Universidad San Francisco de Quito (USFQ) · Bodega COCOA» a la izquierda y «Creado por MAP» / «Created by MAP» a la derecha, en `--color-texto` 600. En el celular pasan a dos líneas.
- **Login:** solo la línea legal (`compacto`), con 12 px de relleno vertical; el login también reduce su relleno vertical a 12 px para que la tarjeta y el pie quepan sin scroll a 1280 × 800 y 390 × 844.
- Bajo 1024 px, si existe la barra flotante del carrito, el pie deja 112 px abajo para no quedar tapado.
- **Contraste medido** (texto oculto, píxel más oscuro detrás de cada línea, a 1280, 390 y 360 px): el peor caso es el gris `#5C5F62` con 5,4:1 en el login y 6,0:1 en el catálogo.

### Etiquetas de estado

Pastilla con icono + texto, 14 px 600, fondo y texto de la tabla de estados. Nunca solo el color.

**Estados de una reserva:**

| Estado | Variables | Icono | Texto (ES / EN) |
|---|---|---|---|
| En revisión | aviso | reloj | En revisión / Under review |
| Aprobada | ok | check | Aprobada / Approved |
| Rechazada | error | equis | Rechazada / Rejected |
| Retirada | info | caja | Retirada / Picked up |
| Devuelta | neutro | check doble | Devuelta / Returned |
| Cancelada | neutro | círculo tachado | Cancelada / Cancelled |
| Vencida | neutro | reloj tachado | Vencida (no retirada) / Expired |
| Devolución tardía | error, sólido: fondo `--estado-error`, texto blanco | alerta | Devolución tardía / Late return |

**Estados de un ítem:**

| Estado | Quién lo ve | Variables | Texto |
|---|---|---|---|
| Disponible | Todos | ok | Disponible |
| No disponible | Todos | neutro | No disponible |
| Mantenimiento | Solo administrador (al estudiante se le muestra «No disponible» con la nota) | aviso | Mantenimiento |
| Dañado | Solo administrador | error | Dañado |
| Extraviado | Solo administrador | neutro con borde `--estado-error` | Extraviado |

### Carrito

- Es una página de revisión, **«Revisa tu carrito.»**: filas grandes con foto, nombre, unidad («Dispositivo 3») o control de cantidad, y el enlace «Quitar». Sin límite de ítems.
- **Carrito aparte:** el catálogo no tiene columna de carrito. La bolsa de la barra superior lleva una insignia blanca con el número de ítems y abre el panel lateral (hoja en el celular), un panel blanco con el bisel de lente en su canto; por dentro es el mismo `CartPanel` con «Fecha y horario» y «Desliza para confirmar reserva». En el celular, mientras hay ítems, una barra de vidrio flotante (`--vidrio-denso`, radio `--radio-mosaico`, separada 12 px de los bordes y respetando el área segura) dice «2 equipos en tu carrito · Se liberan en 1 hora si no envías» con «Revisar».
- **Caducidad (D11):** cada fila dice cuándo se libera («Se libera en 52 min»); en los últimos 10 minutos se vuelve una pastilla de aviso.
- **Debajo de los ítems:** el bloque «Fecha y horario» (ver «Horario dentro del carrito»), el motivo «(opcional)» y **«Desliza para confirmar reserva»** (ver «Píldora óptica»), que sustituye al botón primario.
- **Vacío:** «Tu carrito está vacío. Abre un equipo del catálogo para agregarlo.» (el bloque de horario sigue visible para elegirlo antes). **Conflicto:** si un ítem no está libre en el horario elegido, su fila se marca con «No disponible en ese horario.» y se ofrece quitarlo o cambiar la hora.
- **Éxito al enviar:** pantalla con un sello verde, el mensaje «Tu orden está siendo procesada, espera la aprobación», el número de la solicitud (píldora de copia líquida) y la línea «Te avisaremos por correo y aquí». Encima, el deslizador lleno con «✓ Reserva enviada».

### Mis reservas (seguimiento)

- Pestañas segmentadas «Activas y recientes» e «Historial».
- Cada reserva es una tarjeta de pedido: código, etiqueta de estado, rango de fechas, miniaturas de los ítems y una **línea de pasos** En revisión → Aprobada → Retirada → Devuelta. Los pasos cumplidos llevan un punto negro con check; el actual, un anillo `--color-primario` y la palabra «Ahora».
- Sobre los pasos, una frase que dice qué sigue: «Retira el martes 8 de diciembre a las 10:00 en la bodega.» Rechazada, Cancelada y Vencida explican el motivo sin culpar.
- **Cancelar** (hasta 1 h antes del inicio): botón «Mantén para cancelar» (ver «Píldora óptica»); el gesto es la confirmación, sin diálogo. El código de la reserva es una píldora de copia líquida.
- **Calificar el servicio** (reserva devuelta): en línea, dentro de la tarjeta, con cinco estrellas de 44 px (`role="radio"`, `aria-checked`), comentario opcional y «Enviar». Sin modal.
- **Calificación recibida:** en cuanto el administrador califica la devolución, la tarjeta muestra «Calificación que recibiste» con estrellas, puntuación `N/5` y el comentario. Después de calificar, se muestra también «Tu calificación del servicio».

### Panel del administrador

- Barra superior roja (sin bolsa de carrito). **Encabezado editorial en dos tonos**, el mismo de la tienda: «**Administración.** Gestión de inventario, solicitudes y préstamos.» y, a la derecha, «Solicitudes en revisión» con la cifra real y «3 solicitudes esperan tu revisión.».
- Las pestañas de la subnavegación y todos los botones se reducen al 97 % en 120 ms al presionar (`--duracion-presion`, `--escala-presion`). Los diálogos de rechazar, confirmar cancelación, bloquear y calificar usan `Dialogo`: entran con su velo, salen en 160 ms (también al confirmar) y se cierran con Escape o tocando fuera. Rechazar y cancelar se confirman con «Mantén para rechazar» / «Mantén para cancelar», y quitar un contacto de Seguridad con «Mantén para quitar»; el correo de cada estudiante es una píldora de copia líquida.
- **Pestañas segmentadas:** Bandeja (con contador rojo de solicitudes en revisión), Entregas, Inventario, Usuarios y Reportes.
- **Bandeja:** cada solicitud es un mosaico en tres columnas: persona (avatar, nombre y correo), solicitud (código, estado, fechas, hace cuánto llegó, ítems con miniatura y cantidad «×3», motivo) y acciones: «Aprobar» (botón oscuro), «Modificar» (secundario) y «Rechazar» (enlace en `--estado-error`).
- **Modificar el carrito:** abre en el mismo mosaico, por cada ítem, un control − / + entre 1 y la cantidad pedida y el enlace «Quitar». Así se puede bajar 3 micrófonos a 2 sin quitar el ítem. «Guardar cambios» y «Descartar» cierran la edición.
- **Entregas:** registrar retiro y devolución; al registrar la devolución, calificar al usuario en un diálogo (estrellas y comentario opcional). La calificación del servicio que dejó el estudiante se muestra en la misma fila.
- **Inventario y Usuarios:** tablas blancas con miniatura y etiquetas de estado; los estados internos (mantenimiento, dañado, extraviado) solo aquí. **Reportes:** filas con «Descargar Excel».
- En pantallas menores a 640 px cada fila se vuelve una tarjeta y las acciones pasan debajo. Los botones de aprobar y rechazar no quedan a menos de 8 px entre sí.
- **Vacío:** «No hay solicitudes pendientes.» **Éxito:** «Reserva aprobada. Se envió el comprobante a [número] destinatarios.»

### Mensajes y notificaciones

- Mensaje en pantalla: bloque con icono, fondo del estado, borde de luz arriba, texto 16 px, radio `--radio-tarjeta`, `role="status"` (o `role="alert"` para errores).
- **Diálogos:** panel de vidrio `--vidrio-denso` con radio `--radio-mosaico`; el fondo se oscurece al 32 % con Negro USFQ y se desenfoca 8 px (4 px en el celular, donde el panel es una hoja blanca sólida). Una tarjeta dentro de un diálogo pierde su vidrio, borde y relleno.
- **Notificaciones:** panel de vidrio `--vidrio-denso` bajo la campana; las no leídas con fondo `--estado-info-fondo`.
- Confirmaciones breves («Agregado al carrito», «Cambios guardados»): aviso flotante negro con texto blanco, en pastilla, abajo al centro, con `role="status"`.
- Toda notificación por correo se muestra también dentro de la aplicación, con fecha y estado de envío.
- Confirmación obligatoria antes de cancelar, bloquear o dar de baja: título, consecuencia en una frase y botones «Volver» y la acción.

## Datos y textos

| Dato | Formato | Ejemplo |
|---|---|---|
| Fecha | día abreviado, número y mes abreviado; año solo si no es el actual | `mié 2 dic` |
| Hora | 24 horas, hora de Quito | `8:00` |
| Rango | inicio a fin con raya | `mié 2 dic · 8:00–12:00` |
| Rango de varios días | fecha y hora de cada extremo | `lun 7 dic 8:00 → vie 11 dic 17:00` |
| Cantidad | «N de M disponibles» | `3 de 5 disponibles` |
| Unidad numerada | «Dispositivo N» | `Dispositivo 2` |
| Disponibilidad en el horario | «N de M libres» | `8 de 13 libres` |
| Calificación | «N/5» con estrellas | `4/5` |
| Números | punto para miles y coma para decimales | `1.250`, `4,5` |
| Identificador de reserva | `R-` y número de 5 cifras | `R-00482` |
| Plazos | siempre con unidad y fecha exacta cuando existe | «Cancela hasta las 7:00 de hoy» |

En inglés se usan los mismos formatos con los textos traducidos; las horas siguen en 24 horas.

## Tono de voz

Directo, amable y concreto. Se habla de «tú». Se dice qué pasó y qué sigue. Sin jerga técnica ni culpa.

| Así sí | Así no |
|---|---|
| Tu solicitud está en revisión. Te avisaremos por correo. | Solicitud pendiente de procesamiento. |
| Esa cámara ya está reservada de 10:00 a 12:00. Prueba otro horario. | Error 409: conflicto. |
| Pasaron 15 minutos. Acércate a retirar tu reserva antes de las 8:30. | ¡Llegas tarde! |
| Tienes un bloqueo hasta el 9 de diciembre por una devolución tardía. | Usuario sancionado. |
| Solo los profesores pueden reservar este espacio. | Acceso denegado. |

## Accesibilidad

- Contraste de 4,5:1 o más en todo texto y 3:1 en bordes de campos y componentes (verificado con la paleta de este archivo).
- Todo se puede usar con teclado; el foco siempre es visible. El orden de tabulación sigue el orden visual.
- Estado, error y éxito nunca dependen solo del color: llevan icono y texto.
- Cada campo tiene etiqueta; los errores se anuncian con `role="alert"`; las imágenes tienen texto alternativo.
- Áreas táctiles de 44 px mínimo; el contenido funciona al 200 % de zoom y desde 360 px de ancho.
- Atributo `lang` según el idioma elegido (`es` o `en`). Se respeta `prefers-reduced-motion`.
- Se respetan `prefers-reduced-transparency` y `prefers-contrast: more`: el vidrio pasa a superficies opacas.

## No hacemos

- No usamos rojo para errores ni como único indicador de estado.
- No ponemos más de un botón primario por pantalla.
- No escribimos colores, tamaños ni espacios sueltos fuera de las variables.
- No usamos el escudo clásico en la interfaz: solo el logotipo con las siglas (el escudo es para documentos oficiales).
- No usamos Baskerville ni University Roman en la interfaz (solo en el logotipo).
- No mostramos los estados internos (mantenimiento, dañado, extraviado) a estudiantes ni profesores.
- No limitamos el número de ítems del carrito ni de reservas por usuario (regla del cliente).
- No ofrecemos renovar reservas ni chatbot (fuera de alcance).
- No ponemos texto dentro de imágenes ni mensajes que culpen al usuario.
- No usamos modales para elegir unidad ni para que el estudiante califique: se hace en la página. El administrador sí califica al usuario en un diálogo al registrar la devolución.
- No marcamos la unidad elegida en rojo: va en verde «ok» con «✓ Elegido».
- No inventamos fotos, rankings («Lo más pedido» sin datos), testimonios ni cifras.
- No ponemos vidrio dentro de vidrio, ni sobre la barra roja, ni debajo de fotos, ni texto sobre vidrio con menos del 68 % de blanco.
- No usamos degradados en texto ni colores fuera de la paleta para «teñir» el vidrio.
