# DESIGN.md — Reservas USFQ

Sistema de diseño y guía de estilo del frontend. Léelo antes de crear o modificar cualquier pantalla o componente. Si una spec contradice este archivo, manda la spec y hay que actualizar este archivo en el mismo commit. Todo lo de aquí está también en `docs/diseno/brand-board.html`: si una decisión está en uno, debe estar en el otro. Las reglas de negocio viven en `docs/prd/prd.md`.

## Concepto

Reservar un equipo o un espacio debe sentirse como pedir algo en una tienda en línea: claro, rápido y sin sorpresas.

**Nombre de trabajo:** Reservas USFQ (provisional, el equipo puede cambiarlo).
**Palabras clave:** claro · rápido · confiable.
**Dirección visual «Tienda»** (aprobada; prototipo en `docs/diseno/propuesta-tienda/`): reservar se compra como en una tienda en línea moderna. Se entra directo al catálogo: mosaicos con solo foto y nombre; cada uno abre un detalle con todo lo demás, y la fecha y el horario se eligen en el carrito, como al pagar. Cada reserva se sigue como un envío. Todo dentro de la marca USFQ: rojo, negro y blanco, un fondo fluido 3D en marfil cálido y rojo coral con partículas rojas que responden al puntero, superficies de **vidrio líquido** y un solo color de acción.

- **Las fotos del equipo son las protagonistas:** fotos de producto sobre fondo blanco, grandes, sin marcos.
- **Titulares grandes en dos tonos:** negro y gris tinta en la misma frase («Lo más pedido. *Libre en tu horario.*»). Dan jerarquía sin adornos.
- **Vidrio líquido:** las superficies son láminas de vidrio claro (blanco translúcido, desenfoque del fondo y un borde de luz arriba) que flotan sobre ondas marfil, rojo vivo y coral (aclaradas por un velo marfil) con una constelación de partículas rojas. El texto suelto sobre el fondo es Negro USFQ con un halo marfil; el de dentro del vidrio sigue en Negro y Gris tinta. El vidrio da profundidad sin bordes pesados; las fotos y el texto siguen sobre blanco legible. Ver «Vidrio líquido» más abajo.

## Usuarios y contexto de uso

- **Estudiantes y profesores:** reservan desde el celular entre clases, de pie, con poco tiempo. Necesitan elegir fecha, ver qué hay libre y enviar la solicitud en pocos pasos. Responsive es prioridad.
- **Administradores (Santiago y Luis Daniel):** trabajan en una computadora, en el mostrador, con filas de gente. Necesitan ver las solicitudes en revisión, aprobar o rechazar y corregir carritos con pocos clics.
- **Idioma:** toda la interfaz existe en español (por defecto) e inglés. Ningún texto va escrito dentro de una imagen.
- **Horario:** retiros y devoluciones de lunes a viernes, 8:00–17:20, hora de Quito.

## Principios

1. **Explorar primero, horario en el carrito:** el usuario entra directo al catálogo y agrega lo que necesita; la fecha, la hora y la duración se eligen dentro del carrito, donde se valida la disponibilidad de todo junto. *(Reemplaza la regla «la fecha primero» de D2 por decisión del equipo, diciembre 2026.)*
2. **Un solo botón primario por pantalla o diálogo,** en rojo. La excepción son las tarjetas de solicitud del administrador: cada una es una decisión aparte y lleva su «Aprobar», «Registrar retiro» o «Registrar devolución» en primario. Las acciones que se repiten en una lista («Califica al usuario» en Entregas) van en secundario.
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
| `--color-texto` | `#231F20` | Negro USFQ | Texto principal, anillo del botón elegido, chip de filtro activo, pasos ya cumplidos, base de las sombras |
| `--color-texto-secundario` | `#5C5F62` | Gris tinta | Segunda parte de los titulares en dos tonos, ayudas, fechas, etiquetas menores |
| `--texto-deshabilitado` | `#4A4C4F` | Gris de botón deshabilitado | Texto de un `BotonVidrio` deshabilitado: el sombreado del vidrio oscurece el gris de fondo y `#5C5F62` bajaba a 4,19:1; con este, ≥ 5,6:1 |
| `--color-fondo` | `var(--fondo-marfil)` (`#FFF5ED`) | Marfil cálido | Base de la página (la pinta el `html` mientras llega el fondo fluido) |
| `--fondo-marfil` / `--fondo-rojo` / `--fondo-coral` | `#FFF5ED` / `#FF3526` / `#FF4D54` | Marfil y rojo coral | Solo los tres colores del fondo fluido (`FondoShaderUSFQ`); nunca en texto ni controles |
| `--texto-sobre-fondo` / `--texto-sobre-fondo-secundario` | `var(--color-texto)` / `#3D393A` | Tinta sobre fondo | Texto suelto directamente sobre el fondo fluido, siempre con `--halo-texto-fondo`. El segundo tono es más oscuro que el Gris tinta porque `#5C5F62` no llega a 4,5:1 sobre una cresta roja |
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

### Semáforo de calificación

Solo para la calificación que el administrador da al usuario (estrellas y promedio). Las estrellas llenas toman el color del tramo y las vacías van en gris; el número va siempre sobre blanco (`--semaforo-fondo`), donde todos superan 4,5:1. El tramo sale del promedio redondeado a un decimal (4,45 se lee 4,5 y es verde).

| Variable | Valor | Tramo | Contraste sobre blanco |
|---|---|---|---|
| `--semaforo-alto` | `#15803D` | 4,5 a 5,0 | 5,02:1 |
| `--semaforo-medio` | `#B45309` | 3,0 a 4,4 | 5,02:1 (`#D97706` solo llega a 3,19:1, por eso no se usa) |
| `--semaforo-bajo` | `#B91C1C` | 1,0 a 2,9 | 6,47:1 (más que `#E11B22`, 4,79:1, y no es el rojo de marca) |
| `--semaforo-vacio` | `#6B7280` | sin calificaciones | 4,83:1 |
| `--semaforo-fondo` | `#FFFFFF` | fondo de la píldora y del valor «3/5» | — |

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
- **Sombras de la tienda:** las tarjetas del catálogo son de vidrio (ver «Liquid Glass») con `--sombra-vidrio-tarjeta` (`0 10px 22px -10px`, Negro USFQ al 10 %): corta, sin halo hacia los lados (llega 12 px por los lados y 22 px abajo). Las cajas de categoría y otras superficies blancas usan `--sombra-tienda` (`0 4px 24px`, al 4 %) y `--sombra-tienda-hover` (`0 12px 32px`, al 8 %).
- **Estanterías transparentes:** el carril (`.estante-pista`) no tiene fondo, sombra ni máscara: las tarjetas flotan sobre las partículas. Su relleno (16 px a los lados, 32 px abajo, compensado con margen negativo) es más ancho que la sombra de la tarjeta, porque un carril con `overflow` recorta lo que sobresale: con la sombra de 56 px de `GlassCard` ese recorte dibujaba un rectángulo gris alrededor de cada fila.
- **Sombras:** elevaciones sutiles con Negro USFQ, nunca bordes pesados: `--sombra-elevada` (`0 1px 2px` al 4 % + `0 8px 24px -4px` al 6 %) en reposo y `--sombra-elevada-hover` al pasar el cursor sobre un mosaico. Las superficies de vidrio usan `--sombra-vidrio` (= `--sombra-elevada`) junto con `--vidrio-brillo`. Fuera de eso se separa con espacio y bordes de 1 px.
- **Movimiento:** dos curvas y tres duraciones. `--curva-entrada` (`cubic-bezier(0.22, 1, 0.36, 1)`) para entradas y hover; `--curva-panel` (`cubic-bezier(0.32, 0.72, 0, 1)`) para modales, hojas e indicadores que se deslizan. `--duracion-corta` 180 ms (botones, colores), `--duracion-media` 320 ms (hover, pestañas, estados), `--duracion-larga` 480 ms (entradas). Además, `--duracion-presion` 120 ms con `--escala-presion` 0,97 para el feedback al presionar y `--duracion-salida` 160 ms para cerrar diálogos (cerrar siempre es más rápido que abrir). Solo se animan `transform` y `opacity` (y el color de las pastillas al cambiar de estado). Con `prefers-reduced-motion` nada se desplaza ni escala: los cambios de color y opacidad duran 150 ms y las animaciones se omiten.
- **Área táctil:** todo elemento interactivo mide al menos 44 × 44 px.
- **Ancho:** móvil desde 360 px; contenido centrado con un máximo de 1168 px. El catálogo usa todo el ancho del contenedor: el carrito ya no es una columna fija, vive aparte (ver «Carrito»). La rejilla de tarjetas se llena sola (`auto-fill`, mínimo 232 px). Las tarjetas llevan 28 px de relleno (24 px bajo 640 px), el cuerpo de cada mosaico 16/20 px y la página deja 112 px abajo para la barra del carrito móvil.

## Vidrio líquido

El vidrio es un material con función, no un adorno: separa lo que flota (navegación, carrito, avisos, diálogos) y agrupa el contenido sin cajas pesadas.

**Receta** (una sola, en todos lados):

| Capa | Token | Valor |
|---|---|---|
| Relleno | `--vidrio-tarjeta` (tarjetas y mosaicos, `blur(12px) saturate(180%)`) / `--vidrio` (subnavegación, diálogos, notificaciones, carrito móvil) / `--vidrio-denso` (campos, botón secundario) | Blanco al 88 % / al 92 % / al 88 % |
| Desenfoque del fondo | `--vidrio-desenfoque` | `blur(16px) saturate(180%)` |
| Borde de luz | `--vidrio-borde` + `--vidrio-brillo` | Borde blanco al 72 % y una línea blanca de 1 px arriba (y una sombra negra de 1 px abajo) |
| Sombra | `--sombra-vidrio` | `= --sombra-elevada`: Negro USFQ al 4 % y al 6 %, desplazada hacia abajo y difusa |
| Vidrio sobre rojo | `--vidrio-hundido` | Negro USFQ al 16 % (ya no lo usan los botones de la barra superior, que son `BotonVidrio`) |

**Fondo: tres capas fijas detrás de toda la aplicación, login incluido** (`pointer-events: none`, `aria-hidden`):

| Capa | `z-index` | Qué es |
|---|---|---|
| `.fondo-shader` (`<FondoFluido />` → `FondoShaderUSFQ.tsx`) | 0 | Fondo fluido 3D de [ShaderGradient](https://github.com/ruucm/shadergradient) |
| `.fondo-dinamico` (`<FondoDinamico />`) | 1 | Canvas 2D transparente: velo marfil y partículas rojas |
| Contenido de `#root` | 2 | `position: relative` |

**Fondo fluido (`FondoShaderUSFQ`):** `@shadergradient/react` 2.4.20 (versión exacta) con `three` 0.169.0 (versión exacta: el shader usa `#include <cube_uv_reflection_fragment>`, que three quitó en versiones posteriores) y `@react-three/fiber` 9 (el que acepta React 19). Se carga en un chunk aparte (`React.lazy`, ~270 kB gzip) y entra con un fundido de 900 ms; mientras llega se ve la base marfil.

- **Configuración:** `type="waterPlane"`, `shader="defaults"`, `color1` = `--fondo-marfil`, `color2` = `--fondo-rojo`, `color3` = `--fondo-coral` (leídos de `tokens.css`, sin hexadecimales en el código), `brightness` 1,2, `reflection` 0,1, `uDensity` 1,8, `uFrequency` 5,5, `uSpeed` 0,2, `uStrength` 3, `uAmplitude` 0, `uTime` 0,2, posición (0, −2,1, 0), rotación (0, 0, 225°), cámara `cAzimuthAngle` 180, `cPolarAngle` 95, `cDistance` 2,41, `fov` 45, `pixelDensity` 1, `lightType="3d"` (solo luz ambiental: no descarga ningún HDR externo), `grain="off"`.
- **Del editor web a React:** `axesHelper`, `gizmoHelper`, `bgColor1/2`, `destination` y `embedMode` solo existen en el editor/Framer, y `frameRate` (10) solo sirve para exportar GIF desde el editor: no es una prop de render. Los ejes se apagan con `toggleAxis={false}` y el color de fondo lo pone el `html` (`--color-fondo`, marfil). `control="props"` evita que lea la URL.
- **`preserveDrawingBuffer`:** permite que el Liquid Glass copie el canvas WebGL para refractarlo.
- **Pausa:** `animate="off"` con `prefers-reduced-motion` y con la pestaña oculta (`visibilitychange`). Medido: con movimiento reducido dos capturas separadas 1,5 s son idénticas.

**Velo marfil:** el canvas de partículas pinta primero `--velo-fondo` (marfil al 50 %) sobre el fluido. Sin velo, las crestas rojas llegan a `rgb(245, 0, 0)` (luminancia 0,19) y el marfil a 0,98: el blanco no se lee en el marfil y el Negro USFQ da ~3,8:1 en el rojo. Con el velo el punto más oscuro sube a ~`rgb(232, 97, 96)` (0,25–0,27) y las crestas se ven salmón. Se eligió el texto oscuro porque un velo vino que dejara el blanco a 4,5:1 sobre el marfil tendría que cubrir ~85 % del fluido. Se pinta en el canvas (no en CSS) para que el Liquid Glass, que copia los canvas, lo refracte igual.

**Partículas (`<FondoDinamico />`):** Canvas 2D con alfa (transparente: deja ver el fluido), densidad de píxeles `min(devicePixelRatio, 2)`.

| Token | Valor | Uso |
|---|---|---|
| `--particula-color` | `var(--color-primario-hover)` (`#B3151B`) | Todas las partículas y el pulso (el blanco desaparecía sobre el marfil) |
| `--particula-linea` | `rgba(179, 21, 27, 0.5)` | Filamentos hacia el puntero y constelación entre partículas próximas (nunca por encima del tope de la vista) |
| `--particula-alfa-tienda` | `0.3` | Opacidad máxima en catálogo, mis reservas y administración |
| `--particula-alfa-login` | `0.3` | Opacidad máxima en el login (igual que la tienda; con 0,55 el login dibujaba más y pesaba en el celular) |

- **Partículas:** 190 en pantallas de 768 px o más y 90 por debajo, en tres capas de profundidad (diámetro 1,6–2,4 px, 2,4–3,4 px y 3,4–4,4 px). Las capas cercanas son más grandes, más intensas, derivan más rápido y reaccionan más. La posición inicial sale de un generador con semilla fija, así el fondo es igual en cada visita.
- **Alfa real:** cada partícula se pinta en rojo profundo con transparencia sobre el fluido. Las partículas respiran ±8 %.
- **Opacidad por vista:** 0,3 en el login y en el resto (los dos tokens se mantienen por si una vista necesita otra). Mientras un campo del login tiene el foco, el bucle de partículas se detiene en su último fotograma y vuelve al salir del campo.
- **Constelación:** en reposo, las partículas a menos de 95 px se unen con hilos muy tenues (hasta el 45 % de `--particula-linea`), agrupados en 8 tonos, un trazo por tono, para que 190 partículas sigan por encima de 60 FPS.
- **Puntero (solo ratón con `hover`):** las partículas a menos de 155 px se apartan con un resorte elástico (vuelven a su sitio sin rebote) y se unen al puntero con filamentos rojos. En pantallas táctiles no hay repulsión.
- **Scroll:** paralaje por capa (0,05, 0,12 y 0,22 del desplazamiento), con las partículas envolviendo la pantalla.
- **Pulso:** el evento `usfq:pulso-fondo` (`pulsarFondo()` en `lib/pulsoFondo.ts`) lanza una onda desde la esquina superior derecha (donde está la bolsa) que cruza la pantalla en 750 ms con salida suave: un frente de 110 px empuja las partículas con fuerza, las enciende hasta el tope de la vista y las agranda un 50 %. Se lanza al aterrizar un ítem en el carrito y al iniciar sesión.
- **Pausa:** el bucle se detiene con la pestaña oculta (`visibilitychange`) y mientras haya un diálogo modal o el carrito abierto (`.modal-backdrop` o `[role="dialog"][aria-modal="true"]`, detectado con un `MutationObserver`). Los menús no modales, como el de notificaciones, no lo pausan.
- **Movimiento reducido:** con `prefers-reduced-motion` se dibuja la constelación estática en un solo fotograma y solo se redibuja al cambiar el tamaño o la vista. Sin repulsión, paralaje ni pulso.

**Texto sobre el fondo:** lo que no vive dentro de una tarjeta, un vidrio o un panel blanco va en Negro USFQ (`--texto-sobre-fondo`), y la segunda parte de los titulares en dos tonos, las etiquetas y ayudas sueltas en `#3D393A` (`--texto-sobre-fondo-secundario`). Todo lleva `--halo-texto-fondo`: cuatro sombras marfil (`0 0 2px` al 90 %, `0 0 6px` al 75 %, `0 0 14px` al 65 % y `0 0 28px` al 50 %) que aclaran el fondo pegado a las letras y a las partículas que cruzan por detrás.
- **Dónde:** hero del catálogo y de administración (`.tienda-hero-*`, el enlace «Mis reservas» en Negro USFQ subrayado: el rojo no contrasta sobre una cresta roja), titulares de las estanterías (`.titular-dos-tonos`), etiquetas de la tira de categorías (la elegida en Negro USFQ 700, con el contorno negro de su caja) y los titulares sueltos de Mis reservas y Administración (clase `.sobre-fondo`; la ayuda de usuarios, `.sobre-fondo-secundario`).
- **Dentro del vidrio no cambia nada:** el titular en dos tonos del login va dentro de la tarjeta y sigue en Negro y Gris tinta.
- **Contraste medido** (Edge, 1280 y 390 px, login, catálogo en cinco posiciones de scroll, pie, Mis reservas y las cinco pestañas del administrador; se oculta el texto, se captura y se compara el color del texto con cada píxel detrás de cada línea, partículas incluidas):

  | Texto | Píxel más desfavorable |
  |---|---|
  | Negro USFQ y `#3D393A` sobre el fluido | 4,98:1 (escritorio), 5,18:1 (celular) |
  | Negro y Gris tinta dentro del vidrio (tarjetas, login, buscador, pie, subnavegación) | 4,79:1 |

  Con velo al 35 % y el Gris tinta como segundo tono, ese gris bajaba a 2,1:1 sobre las crestas. Si se cambia un token del fondo, se repite la medición.

**Dónde va:**
- Tarjetas de la tienda, tarjeta del login, buscador, botones principales y deslizador del carrito: **Liquid Glass** (WebGL2, ver abajo). Otras tarjetas y mosaicos de ítem: `--vidrio-tarjeta`. Subnavegación: `--vidrio`.
- Campos, botón secundario, pestañas segmentadas, barra flotante del carrito en el celular, diálogos y notificaciones: `--vidrio-denso`.
- Bajo 640 px los mosaicos no desenfocan el fondo (al 86 % de blanco no se nota y cada desenfoque es una capa de GPU), y la hoja inferior es blanca sólida.
- **No va** en la barra superior (es Rojo USFQ sólido con borde de luz, para que el texto blanco mantenga 4,5:1), ni debajo de las fotos (la foto vive en un panel blanco sólido), ni dentro de otro vidrio: una tarjeta dentro de otra es blanca plana con borde `--color-borde`.

**Contraste:** el texto oscuro nunca va sobre un vidrio con menos del 88 % de blanco. Así el Gris tinta mantiene 4,5:1 aunque detrás pase la cresta roja más oscura. El vidrio toma siempre blanco como tinte (`[data-glass-host] { --glass-tint: var(--color-superficie) }`): la librería elige un tinte gris oscuro si la página es oscura.

**Sin vidrio cuando se pide:** con `prefers-reduced-transparency`, `prefers-contrast: more` o un navegador sin `backdrop-filter`, los tokens de vidrio pasan a Blanco sólido y bordes `--color-borde`. La interfaz se ve igual de ordenada, solo opaca.

### Liquid Glass (WebGL2)

Vidrio real dibujado en la GPU con la librería [`bilalgursen/liquid-glass`](https://github.com/bilalgursen/liquid-glass) (MIT), copiada en `client/src/components/liquid-glass/` con su `LICENSE`. Tiene **un solo cambio local**, marcado en `glass-layer.tsx`: el atributo `data-glass-pausa` en el host congela la copia en vivo sin desmontar el vidrio (cambiar la prop `live` lo desmonta y la tarjeta parpadea en blanco), y además hace que el vidrio pausado ignore el scroll de la ventana. Sin eso, las ~150 tarjetas quietas volvían a copiar el fondo fijo en cada fotograma de scroll (≈ 2 de cada 2,5 s de CPU con la CPU 4 veces más lenta). Cada pieza copia lo que tiene detrás (el fondo fluido y el canvas de partículas), lo esmerila, lo tiñe de blanco y dobla el canto como una lente. Depende de `@ui-sdk/core` y `@ui-sdk/react` (versión exacta `0.1.0-beta.13`).

| Pieza | Componente | Dónde |
|---|---|---|
| Tarjeta de producto | `TarjetaVidrio` (`components/TarjetaVidrio.tsx`, sobre `GlassLayer`; `.tarjeta-vidrio`) | Tarjetas de la tienda (estanterías y rejilla), **en vivo** |
| Tarjeta del login | `VidrioLogin` (`components/VidrioLogin.tsx`, sobre `GlassLayer`, tinte 0,88 y 3 px de escarcha; al 85 % el enlace rojo quedaba en 4,48:1) | Login (ver «Login en el celular») |
| Botones | `BotonVidrio` (`components/BotonVidrio.tsx`, sobre `GlassButton material="tinted"`; `.boton-vidrio`) | Todos los botones de la app (ver «Botones»). El vidrio toma como color el fondo CSS del botón: Rojo USFQ, blanco translúcido o rojo de error |
| Buscador | `GlassInput tint={0.88}` (`.buscador-vidrio`) | Catálogo |
| Deslizar para confirmar | `GlassSlideToConfirm` (`.deslizador-vidrio`) | Carrito: única acción principal |

- **Un solo motor:** todas las piezas comparten un único contexto WebGL2 (`getGlassEngine()`, un singleton). No hace falta envolver la app en un proveedor. Con el fondo fluido hay 2 contextos WebGL2 en total (motor del vidrio + three.js); medido: 0 pérdidas en toda la sesión.
- **Tarjeta de producto en vivo (`TarjetaVidrio`):** cada fotograma copia el fondo fluido y el canvas de partículas que tiene detrás y los pasa por una lente de canto redondo, así las ondas marfil y coral y las partículas rojas se doblan, se amplían y se separan en color al cruzar la tarjeta.

  | Parte | Valor |
  |---|---|
  | Tinte | Blanco al 86 % (al 50 % el gris no llegaba a 4,5:1 sobre las crestas rojas; `--color-superficie` antes del primer fotograma y sin WebGL2) |
  | Lente | `bendMode: 'bezel'`: bisel del 20 % de media tarjeta, refracción 2,2, separación de color 0,7, centro ampliado ×1,06, saturación 1,35 |
  | Luz | Solo la línea de luz del canto (`rimShine` 0,6) y un Fresnel al 25 %. Sin sombreado interior, cáustica ni reflejo superior: con ellos la cara quedaba gris azulada |
  | Sombra | CSS, `--sombra-vidrio-tarjeta` en `::after` (el motor quita la `box-shadow` del host al dibujar) |

- **Qué se copia:** solo el fondo fluido y el canvas de partículas (`except="#root > :not(.fondo-dinamico):not(.fondo-shader)"` deja fuera el resto de la app). Copiar el DOM completo en cada fotograma hundía el scroll a 72 FPS.
- **Qué tarjetas van en vivo** (controlador en `TarjetaVidrio.tsx`, un `IntersectionObserver` para todas):
  - Las que tienen al menos la mitad a la vista: en calidad alta hasta 8 en escritorio (≥ 768 px) y 2 en el celular; en media 2 y 1; en ahorro ninguna (ver «Calidad adaptativa»). Las que están fuera de pantalla, asoman por el borde o quedan en un estante desplazado no se copian.
  - Mientras la página o un estante se desplazan, ninguna: viajan con la página como vidrio quieto y vuelven a ir en vivo 150 ms después del último scroll. Al terminar, las tarjetas quietas que quedaron a la vista se vuelven a copiar una por fotograma, para que no muestren el fondo de antes.
  - Tope adaptativo: si con tarjetas en vivo la página baja de 55 FPS dos segundos seguidos, el número de tarjetas vivas se reduce a la mitad (hasta 0); tras 10 s buenos sube de una en una. Un equipo débil se queda con el vidrio estático.
  - Con `prefers-reduced-motion`, ninguna.
- **Sin reflejo del entorno en el canto** (`mirror: 0`): en vivo, el motor fotografiaba lo que rodea a cada tarjeta y lo comparaba en la CPU en cada fotograma; era el mayor coste y bajo un tinte del 86 % no se ve.
- **Solo lo visible:** además, el motor dibuja cada pieza solo mientras está en pantalla (`IntersectionObserver` propio).
- **Antes del primer fotograma y sin WebGL2:** cada pieza conserva su fondo CSS (blanco en las tarjetas, Rojo USFQ en el botón). Cuando el vidrio ya dibujó, la librería marca `data-glass-ready` y quita ese fondo.
- **Tailwind solo para la librería:** la librería escribe sus estilos con clases de Tailwind v4. `styles/liquid-glass.css` carga solo el tema y las utilidades (sin preflight), escanea únicamente `components/liquid-glass/` y `lib/clasesVidrio.ts`, y añade un reinicio mínimo para el `input` y los botones de la librería. Los colores de la app que la librería necesita (relleno del deslizador, texto de ayuda) van en `lib/clasesVidrio.ts` como clases con tokens (`bg-(--color-primario)`), nunca con hexadecimales.
- **El canto no ensancha la página:** cada vidrio se dibuja en un canvas un poco más grande que su elemento (para la sombra y la hinchazón). `#root` lleva `overflow-x: clip` para que ese margen no cree scroll horizontal en el celular. `clip` no crea un contenedor de scroll, así `position: sticky` sigue funcionando.
- **Fotos:** las de producto suelen tener fondo blanco; sobre el vidrio se multiplican (`mix-blend-mode: multiply`) para que ese blanco se funda con el cristal en vez de verse como un recuadro.
- **Sin elevación al pasar el ratón** en las tarjetas de vidrio: el vidrio ya responde a lo que tiene detrás y moverlo obligaría a volver a copiar el fondo.
- **Fotos sin recuadro:** la foto no tiene panel propio y se multiplica con el vidrio; el blanco de la imagen queda a 1 nivel (de 255) del vidrio que la rodea.
- **Bisel de superficies sólidas:** las cajas de categoría y el canto del carrito aparte siguen siendo blancos sólidos con `--cristal-bisel` / `--cristal-bisel-activo` (la elegida con reflejo superior de 3 px).
- **Movimiento reducido:** la librería respeta `prefers-reduced-motion`. El vidrio se dibuja igual, sin ondas ni brillo que recorre el texto.
- **Contraste:** ver «Texto sobre el fondo» arriba (el texto oscuro dentro del vidrio queda en ≥ 4,9:1).
- **Rendimiento:** ver «Calidad adaptativa y rendimiento» abajo.

### Calidad adaptativa y rendimiento

Tres capas cuestan por fotograma: el fondo fluido (three.js), el canvas de partículas con el velo y las tarjetas de vidrio en vivo. La app elige cuánto de cada una según el equipo (`client/src/lib/calidad.ts`, hook `useCalidad()`; el nivel también queda en `<html data-calidad>`).

| Nivel | Fondo fluido | Partículas | Tarjetas de vidrio | Botones |
|---|---|---|---|---|
| **Alta** | Shader completo, densidad de píxel 1, como máximo a 60 FPS (en 120/144 Hz no se ve más suave y gastaba el doble de GPU) | 190 (escritorio) / 90 (celular), con parallax | Hasta 8 en vivo en escritorio, 2 en el celular | `GlassButton` |
| **Media** | Shader a densidad 0,5 y 30 FPS (`frameloop="demand"` + `invalidate()`) | 110 / 54, dibujadas a 30 FPS | 2 / 1 en vivo | `GlassButton` |
| **Ahorro** | Sin three.js: `.fondo-estatico`, marfil con dos ondas rojo y coral en CSS (degradados radiales quietos) | 80 / 40, quietas y sin parallax (se dibujan una vez y al cambiar de tamaño) | Ninguna en vivo: `.tarjeta-vidrio-estatica`, blanco del vidrio con canto de luz en CSS, sin `GlassLayer` | Botón CSS con reflejo y canto (`--vidrio-estatico-reflejo`, `--vidrio-estatico-canto`, `--sombra-boton-estatico`), sin canvas por botón |

- **Cómo se elige:**
  1. `?calidad=alta|media|ahorro` en la URL lo fija y lo guarda (`localStorage`, `reservas-calidad-forzada`); `?calidad=auto` vuelve a la detección.
  2. `prefers-reduced-motion: reduce` → ahorro (también si cambia con la página abierta).
  3. Estimación: `saveData`, ≤ 2 núcleos o ≤ 2 GB de memoria → ahorro; ≤ 4 núcleos o < 4 GB → media; un celular (`pointer: coarse` o < 768 px) con ≤ 6 núcleos o ≤ 4 GB (Safari no da la memoria y cuenta como 4) → media; si no, alta.
  4. Sonda: mediana del intervalo entre fotogramas de 1,5 a 3,5 s después de cargar (en el celular, de 0,3 a 1,5 s, para no arrastrar el login a tirones). Bajo 50 FPS baja un nivel y vuelve a medir.
  5. Vigilancia (empieza después de la sonda, así los tirones de la carga no cuentan): ventanas de 1 s; si 3 de las últimas 4 quedan bajo 45 FPS en alta o bajo 54 en media, baja un nivel (un equipo que en media ronda 45–54 FPS va mejor en ahorro, que da 144 en reposo). En ahorro se apaga.
  6. El nivel medido se recuerda 3 días (`reservas-calidad-medida`) y nunca sube solo dentro de la sesión.
- **Las ondas de ahorro no se animan:** una animación CSS de pantalla completa obliga a un fotograma nuevo en cada refresco (y con él a recalcular todos los `IntersectionObserver` del vidrio). Animadas, el reposo con la CPU 4 veces más lenta bajaba de 143 a 74 FPS.
- **Carga diferida:** el panel del estudiante y el del administrador son `React.lazy` (el del estudiante se precarga desde el login 2,5 s después de llegar y en un momento libre del hilo; si en ese momento se está escribiendo, espera a que se salga del campo); `xlsx` se importa al pulsar un botón de exportar; el fondo fluido ya era un chunk aparte y en ahorro no se descarga.
- **Tokens leídos desde JavaScript:** el build minifica `tokens.css` y cambia el formato de los valores (`1100ms` → `1.1s`, `rgba(255, 245, 237, 0.5)` → `#fff5ed80`). Lee siempre con `client/src/lib/tokens.ts` (`duracionMs`, `colorToken`), nunca con `parseFloat` ni con una expresión regular para `rgba()`. Antes de esto, en producción el velo marfil no se pintaba (texto sobre el rojo puro, 2,9:1), «Mantén para cancelar» duraba 1,1 ms y las microinteracciones 0,2 ms.

**Login en el celular.** El login iba a tirones en el teléfono aunque el catálogo ya iba fluido. Cambios:

| Antes | Ahora |
|---|---|
| `GlassCard live`: el motor volvía a pintar el DOM completo de la página en cada fotograma (GlassCard no deja pasar `except`) | `VidrioLogin`: en alta, `GlassLayer` en vivo que copia solo el fondo y las partículas (`SOLO_PARTICULAS`, `lib/capturaVidrio.ts`), como las tarjetas del catálogo |
| El vidrio seguía copiando mientras se escribía | Con un campo enfocado, `data-glass-pausa`: el vidrio se queda quieto y el teclado virtual abre sin competir con él |
| Vidrio en vivo en todos los niveles | En media y ahorro, `.vidrio-login-estatico`: 88 % de blanco, 3 px de escarcha y el canto del vidrio estático, sin lienzo |
| Partículas al 0,55 y siempre en marcha | Al 0,3, y quietas mientras se escribe |
| Precarga del panel del estudiante en el primer momento libre | 2,5 s después y nunca mientras se escribe |
| Celulares de gama media arrancaban en alta | Arrancan en media; la sonda mide de 0,3 a 1,5 s |

Medido en Edge con un celular emulado (390 × 844, táctil, 8 núcleos y 4 GB), en automático. FPS en reposo / escribiendo en correo y contraseña; «tirón» es el peor fotograma del segundo después de tocar el campo:

| CPU | Antes | Ahora |
|---|---|---|
| Normal | alta: 137 / 142–144, tirón 28 ms | media: 144 / 144, tirón 7 ms |
| 4 veces más lenta | alta: 100 / 76–91, tirón 83 ms | ahorro (la sonda baja en ~1,5 s): 144 / 139–144, tirón 63 ms |

Con alta forzada y la CPU 4 veces más lenta, escribir pasa de 81–86 a 128–139 FPS. El texto de la tarjeta queda en ≥ 5,9:1 en los tres niveles (medido píxel a píxel, 390 y 1280 px) y la consola sin errores.

**Medición** (diciembre 2026; Edge, GPU integrada, pantalla de 144 Hz, build de producción, catálogo del estudiante con ~150 tarjetas; FPS promedio de 3 s en reposo y durante un scroll continuo; con CPU 4× = `Emulation.setCPUThrottlingRate(4)`). Entre pasadas varía ±15 FPS en scroll.

| Situación | Antes (sin niveles) | Alta | Media | Ahorro | Auto (nivel elegido) |
|---|---|---|---|---|---|
| 1280 px, reposo | 142 | 135 | 144 | 144 | 144 (alta) |
| 1280 px, scroll | 66 | 56–65 | 89 | 123 | 72–80 (alta) |
| 1280 px, CPU 4×, reposo | 42 | 44–48 | 74–83 | 143–144 | 51 (media) |
| 1280 px, CPU 4×, scroll | 6 | 12–13 | 12–16 | 51–58 | 16 (media) |
| 390 px, reposo | — | 139 | 144 | 144 | 144 (alta) |
| 390 px, scroll | — | 109 | 135 | 128 | 133 (alta) |
| 390 px, CPU 4×, reposo | — | 55 | 76–93 | 144 | 62 (media) |
| 390 px, CPU 4×, scroll | — | 27 | 20–33 | 68–91 | 32 (media) |

«Antes» ya era sin velo (el error de los tokens): el velo, ahora pintado, cuesta ~25 FPS de scroll en escritorio (89 → 65 en alta). El contraste medido píxel a píxel del texto sobre el fondo queda en ≥ 5,5:1 (alta) y ≥ 9,1:1 (ahorro) en las tres anchuras. 2 contextos WebGL2 en alta y media (motor del vidrio + three.js), 1 en ahorro (solo si hay vidrio), 0 errores de consola.

| Descarga inicial | Antes | Ahora |
|---|---|---|
| JS de entrada (`index`) | 1 047 KB (329 KB gzip) | 646 KB (200 KB gzip) |
| `xlsx` | dentro de `index` | 420 KB (141 KB gzip), solo al exportar |
| Panel del estudiante / del admin | dentro de `index` | 82 KB (28 KB gzip) / 28 KB (7 KB gzip) |
| Fondo fluido (three.js) | 1 091 KB (272 KB gzip), diferido | Igual; no se descarga en ahorro |
| Logos | 71,8 KB (PNG) | 35,9 KB (WebP sin pérdida) |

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
  --texto-deshabilitado: #4a4c4f;
  --color-fondo: var(--fondo-marfil);
  --color-superficie: #ffffff;
  --color-borde: #d9dadb;
  --color-borde-campo: #767779;
  --color-foco: #1d4f91;

  /* Fondo fluido 3D (FondoShaderUSFQ) y texto suelto sobre él */
  --fondo-marfil: #fff5ed;
  --fondo-rojo: #ff3526;
  --fondo-coral: #ff4d54;
  --texto-sobre-fondo: var(--color-texto);
  --texto-sobre-fondo-secundario: #3d393a;
  --velo-fondo: rgba(255, 245, 237, 0.5);
  --halo-texto-fondo: 0 0 2px rgba(255, 245, 237, 0.9), 0 0 6px rgba(255, 245, 237, 0.75), 0 0 14px rgba(255, 245, 237, 0.65), 0 0 28px rgba(255, 245, 237, 0.5);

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

  /* Semáforo de calificación de usuarios */
  --semaforo-alto: #15803d;
  --semaforo-medio: #b45309;
  --semaforo-bajo: #b91c1c;
  --semaforo-vacio: #6b7280;
  --semaforo-fondo: #ffffff;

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
  --sombra-vidrio-tarjeta: 0 10px 22px -10px rgba(35, 31, 32, 0.1);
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
  --vidrio: rgba(255, 255, 255, 0.92);
  --vidrio-denso: rgba(255, 255, 255, 0.88);
  --vidrio-borde: rgba(255, 255, 255, 0.72);
  --vidrio-hundido: rgba(35, 31, 32, 0.16);
  --vidrio-desenfoque: blur(16px) saturate(180%);
  --vidrio-brillo: inset 0 1px 0 rgba(255, 255, 255, 0.95), inset 0 -1px 0 rgba(35, 31, 32, 0.05);
  --sombra-vidrio: var(--sombra-elevada);

  /* Tarjetas sobre el fondo fluido: blanco casi opaco */
  --vidrio-tarjeta: rgba(255, 255, 255, 0.88);
  --vidrio-tarjeta-desenfoque: blur(12px) saturate(180%);

  /* Partículas rojas (solo <FondoDinamico />) */
  --particula-color: var(--color-primario-hover);
  --particula-linea: rgba(179, 21, 27, 0.5);
  --particula-alfa-tienda: 0.3;
  --particula-alfa-login: 0.3;

  /* Bisel de superficies sólidas (cajas de categoría y canto del carrito). El vidrio de tarjetas,
     botones, buscador y deslizador lo dibuja Liquid Glass (WebGL2), sin tokens propios */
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

Todos los botones son **`<BotonVidrio />`** (`components/BotonVidrio.tsx`): el mismo `GlassButton` de Liquid Glass del botón «Iniciar sesión», con su bisel especular, su luz que sigue al puntero y sus resortes (se hincha al pasar, crece al presionar y, si se arrastra, lo sigue estirado como gel y vuelve). Todos comparten el único contexto WebGL2 del motor.

| Variante | Prop | Aspecto | Uso |
|---|---|---|---|
| Primario | `variante="primario"` | Vidrio tintado en `--color-primario`, texto blanco (≥ 5,17:1 medido en el peor píxel) | La acción principal de la pantalla o del diálogo: «Iniciar sesión», «Agregar al carrito», «Tu reserva» (barra del carrito en el celular), «Nueva reserva», «Guardar calificación», «Crear usuario», «Ítems más rentados (.xlsx)»; en el administrador, «Aprobar», «Registrar retiro» y «Registrar devolución» en cada tarjeta. En el carrito la acción principal es el deslizador (`GlassSlideToConfirm`) |
| Secundario | `variante="secundario"` (por defecto) | Vidrio tintado en blanco translúcido (`--vidrio-denso`), arista `--color-borde-campo`, texto `--color-texto` (≥ 12:1) | Todo lo demás: pestañas de la subnavegación, botones de la barra superior, «Cerrar», «Cancelar», «Volver», «Quitar», «Rechazar», «Modificar ítems», «Guardar cambios», «Mis reservas» del encabezado, − / + del stepper, flechas de los estantes, exportaciones secundarias |
| Peligro | `variante="peligro"` | Vidrio tintado en `--estado-error`, texto blanco (6,5:1) | «Cancelar» del administrador sobre una reserva aprobada, «Bloquear 14 días» y su confirmación. Nunca el rojo de marca |

| Modificador | Prop | Efecto |
|---|---|---|
| Compacto | `tamano="compacto"` | Texto de 14 px y 16 px de relleno lateral (22 px el normal); sigue midiendo 44 px de alto. Filas de tablas y tarjetas |
| Solo ícono | `soloIcono` | Círculo de 44 × 44 px con el nombre en `aria-label`; la insignia numérica (notificaciones, bolsa) va en la esquina |
| Ancho completo | `anchoCompleto` | Botones de formulario del login y «Agregar al carrito» |
| Elegido | `activo` | Anillo interior de 2 px `--color-texto` y negrita: pestaña actual (con `aria-current="page"`) |

- **Por qué todos son tintados:** el vidrio transparente (`material="clear"`) refracta la página y para eso pinta el DOM que tiene detrás en cada cuadro en que se mueve; con decenas de botones el scroll cayó a 11–16 FPS. El tintado no copia la página: se ve igual de vidrio (bisel, luz y resortes) y no cuesta al desplazarse.
- **Listas largas:** cada vidrio trae su `IntersectionObserver` y, con el fondo animado, el navegador los recalcula todos en cada cuadro (~970 en el inventario: 1 s de cada 2 con la CPU ×4). El inventario agrupa las filas en bloques de 20 (`BloqueVidrio`, `.bloque-vidrio` con `content-visibility: auto`): un bloque fuera de pantalla no se pinta y sus botones se dibujan planos con las mismas clases (nadie los ve); al entrar en pantalla montan el vidrio. Quedan unos 20–40 vidrios vivos.
- Forma de pastilla (`--radio-pastilla`), texto 16 px 600 (14 px el compacto), altura mínima 44 px.
- **Hover y presión:** los da el resorte del vidrio: el texto conserva su contraste en reposo y al pasar (medido ≥ 5,17:1). Con `prefers-reduced-motion` los resortes quedan quietos en su destino.
- **Presión en Rojo USFQ (solo secundarios de vidrio blanco):** mientras se toca, el vidrio se tiñe de rojo: fondo `--presion-fondo` (`#E11B22` al 14 %), borde `--presion-borde` (`#E11B22`, 4,79:1 contra blanco) y texto e ícono `--presion-texto` (`#B91C1C`, 5,16:1 sobre el fondo resultante). Cubre «Quitar», «Cerrar» y ×, − / +, pestañas y acciones de tarjeta. Con vidrio WebGL, `BotonVidrio` pone `.boton-vidrio-presionado` al bajar el dedo o el ratón y la quita al soltar, salir o cancelar (el motor relee fondo y borde al cambiar la clase y funde el tinte); en el vidrio estático (`ahorro`) es `:active`, con 120 ms y `scale(0.97)`. No se aplica en la barra superior roja (rojo sobre rojo) ni en primarios ni en peligro. Las cajas de categoría usan `--presion-fondo-solido` (`#FBDFE0`, el mismo tinte ya mezclado con blanco).
- **Foco:** `outline` de 3 px `--color-foco` con separación de 2 px (blanco en la barra roja). Va en `outline` porque el vidrio borra la sombra del botón.
- **Cargando:** el botón queda deshabilitado y el texto cambia a «Enviando…» letra por letra (`GlassSwap`). Una acción que devuelve una promesa deja el botón pendiente hasta que termina.
- **Deshabilitado:** sin bajar la opacidad. El primario y el de peligro pasan a vidrio gris (`--estado-neutro-fondo`) con texto `--texto-deshabilitado` (≥ 5,6:1); el secundario conserva el blanco con ese mismo texto.
- **No son `BotonVidrio`** (son controles con otra forma o gesto, no botones de acción): las tarjetas de la tienda y las cajas de categoría (abren o filtran), la «×» dentro del buscador, las filas de unidad del detalle (opciones de un grupo de radio), el control segmentado de la duración, los enlaces del pie, «Mantén para cancelar/rechazar/quitar» (`BotonMantener`), la píldora de copia (`BotonCopiar`) y el deslizador de confirmar.

### Píldora óptica (Optical Pill)

Cápsulas táctiles (`--radio-pastilla`) con profundidad de vidrio óptico, solo en Negro y Blanco USFQ: el rojo aparece únicamente como relleno de progreso y en las micro-burbujas. Todo se anima con `transform`, `opacity` y `clip-path` (GPU), sin WebGL (el vidrio WebGL2 es solo Liquid Glass).

| Variante | Clase | Aspecto | Uso |
|---|---|---|---|
| Oscura | `.optical-pill-dark` | Fondo `--pildora-oscura` (Negro USFQ), borde especular `--pildora-borde-oscura` (blanco al 14 %), brillo interno `--pildora-brillo-oscura` (`inset 0 1px 1px` blanco al 22 %) y sombra ambiental `--pildora-sombra-oscura`. Texto blanco; el secundario, `--pildora-texto-tenue` (blanco al 72 %, 9:1) | Stepper de cantidad, mini-píldora «Copiado al portapapeles» |
| Clara | `.optical-pill-light` | Fondo blanco, borde `--pildora-borde-clara` (Negro al 14 %; en el buscador, `--color-borde-campo` para 3:1), brillo `--pildora-brillo-clara` y sombra `--pildora-sombra-clara` | Buscador sobre el fondo de partículas, mantener presionado, copiar |

**Resorte:** `--curva-resorte` (`cubic-bezier(0.34, 1.56, 0.64, 1)`, sobrepasa un poco y vuelve) solo para microinteracciones táctiles: retornos, emergencias y check. Duraciones: `--duracion-agregado` 220 ms, `--duracion-emergente` 260 ms, `--duracion-indicador` 380 ms, `--duracion-burbujas` 450 ms, `--duracion-mantener` 1,1 s.

**Micro-burbujas de confirmación** (`emitirBurbujas()` en `lib/microinteracciones.ts`): al completar una acción (agregar, confirmar, copiar, cancelar) brotan 4 burbujas de 4–7 px de la esquina superior derecha del control, en trayectorias fijas (nunca aleatorias) y escalonadas 0/40/70/100 ms; flotan y se disipan en 450 ms. Son decorativas (`aria-hidden`), viven en una capa fija sobre el documento (no las recorta el `overflow` de la cápsula ni mueven el layout) y se borran al terminar. Relleno `--burbuja-relleno` (Rojo USFQ al 16 %) con brillo blanco y borde `--burbuja-borde`.

Las cinco microinteracciones:

1. **Stepper de cantidad** (detalle del ítem, `.stepper-optico`): tres cámaras `−` | `2 · 5 disp.` | `+`; los extremos son `BotonVidrio` secundarios de solo ícono (44 px) y la cifra va en tinta sobre el diálogo. Al pulsar, el botón da un micro-empujón de ±3 px en la dirección del cambio y vuelve con resorte (240 ms), y un «+1» / «−1» sube desde él y se desvanece en 380 ms. «Agregar al carrito» muestra **«✓ Agregado»** con micro-burbujas durante 220 ms y luego despega el vuelo parabólico hacia la bolsa.
2. **Buscador** (catálogo, `GlassInput` de Liquid Glass, 48 px): sin burbuja ni conteo flotante, el número de resultados vive en el titular de la rejilla. Solo cuando hay texto escrito (`busqueda.trim().length > 0`) aparece dentro del campo, a la derecha, una «×» en gris secundario con 44 px de área táctil que borra solo el texto y devuelve el foco al campo: la categoría elegida se mantiene. El anillo de foco de 3 px rodea todo el campo redondo.
3. **Deslizar para confirmar** (`GlassSlideToConfirm` de Liquid Glass, carrito): sustituye al botón «Confirmar reserva» y es la única acción principal del carrito. Carril de 48 px con un tirador de vidrio que sigue al dedo o al ratón; al completar, se llena de Rojo USFQ (`RELLENO_DESLIZADOR` en `lib/clasesVidrio.ts`) mientras se envía («Enviando…») y termina con «Reserva enviada»; si el envío falla muestra «No se envió. Desliza para reintentar.» en `--estado-error`. Mientras no hay horario válido, se consulta la disponibilidad o hay conflictos, queda deshabilitado en su sitio: se atenúan el carril y el tirador, la instrucción sigue legible (6,1:1). Teclado: mantener Enter o Espacio, o pulsar Fin. Tras enviar, el carrito muestra solo el aviso de éxito.
4. **Mantener presionado** (`BotonMantener`): para acciones destructivas: cancelar una reserva (Mis reservas, sin diálogo: el gesto es la confirmación), rechazar y cancelar en los diálogos del administrador y quitar un contacto de Seguridad. Una onda en Rojo USFQ avanza de izquierda a derecha durante 1,1 s en `linear` (representa tiempo) con el porcentaje escrito; es una copia del botón recortada con `clip-path`, así el texto blanco sobre rojo mantiene 4,8:1 en cualquier punto. En los últimos 300 ms tiembla ±1 px. Si se suelta antes, retrocede con resorte; al 100 % ejecuta la acción, muestra «✓ Cancelado», «✓ Rechazado» o «✓ Quitado» con micro-burbujas, y luego se actualiza la vista: en Mis reservas, tras 350 ms la tarjeta pasa a «Cancelada» sin recargar (la lista se refresca por detrás, sin esqueletos); en el administrador, el diálogo o la fila se cierran 0,7 s después. Si la acción falla, vuelve a reposo y el error se muestra en el banner. Teclado: mantener Enter o Espacio.
5. **Copia líquida** (`BotonCopiar`): el código de la reserva (Mis reservas y la pantalla de éxito del carrito) y el correo institucional del estudiante (bandeja y entregas del administrador) son píldoras claras con el icono de copiar. Al copiar, el icono se convierte en un check que se dibuja, una mini-píldora oscura «Copiado al portapapeles» sube con resorte y se desvanece, y vuelve a reposo a los 1,6 s. Sin API del portapapeles (http local) usa un respaldo.

**Accesibilidad:** todos los textos ≥ 14 px; áreas táctiles de 44 px; los anuncios van por `role="status"` (los efectos son `aria-hidden`); el deslizador y mantener explican su uso con `aria-describedby`. **Con `prefers-reduced-motion`:** sin resortes, sin empujones, sin temblor, sin burbujas ni flotantes; el deslizador se completa sin animaciones (sigue fijo en el carrito, deshabilitado mientras el horario no es válido) y mantener presionado se reemplaza por una confirmación estándar (`window.confirm` con la pregunta concreta, p. ej. «¿Rechazar la solicitud R-00011?»): un toque accidental nunca cancela, rechaza ni quita nada.

### Campos de formulario

- Etiqueta siempre visible arriba (no solo placeholder), 14 px 600. Borde 1 px `--color-borde-campo` (`--color-texto` al hover), radio `--radio-tarjeta`, altura 44 px, relleno `--vidrio-denso` con una sombra interior leve; al enfocar pasa a blanco sólido. El cursor de escritura es Rojo USFQ.
- **Pestañas en pastilla** (el catálogo usa ahora la tira de categorías): vidrio `--vidrio-denso` con borde `--color-borde-campo`; la activa es Negro USFQ con texto blanco.
- **Control segmentado** para elegir entre pocas opciones (duración de la reserva, pestañas): fondo `--estado-neutro-fondo`, columnas iguales, una lámina blanca que se desliza bajo la opción elegida (texto `--color-texto`; las demás en `--color-texto-secundario`, todas en 600) y `aria-pressed`. Cada opción mide 44 px de alto.
- Obligatorios se marcan con la palabra «(obligatorio)»; los opcionales, con «(opcional)». La nota del motivo es opcional.
- **Error:** borde y mensaje en `--estado-error`, con icono, debajo del campo y enlazado con `aria-describedby`. El mensaje dice qué pasó y cómo arreglarlo.
- **Éxito:** solo se confirma al enviar, no campo por campo.

### Horario dentro del carrito

- El catálogo no tiene formularios arriba. **Fecha de retiro, hora de retiro, fecha de devolución, hora de devolución y duración** («Menos de un mes» o «Durante el semestre») viven en el bloque **«Fecha y horario»** del carrito (panel aparte que entra desde la derecha, hoja en el celular), **arriba de la lista de ítems**, justo después del aviso de caducidad. Una línea fina lo separa del aviso y otra de «Ítems seleccionados». Fechas en rejilla de dos columnas; la duración ocupa el ancho completo.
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

Tarjeta de **Liquid Glass en vivo** (`TarjetaVidrio`, `.tarjeta-vidrio`: lente WebGL2 que dobla y amplía las partículas que pasan por detrás; las fotos se multiplican con el vidrio; sin elevación al pasar el ratón) con `--radio-tienda` (28 px) y `--sombra-vidrio-tarjeta`. Jerarquía invertida: arriba a la izquierda la **categoría** en mayúsculas (14 px 600, `--color-texto-secundario`), debajo el **nombre** (22 px 600, hasta tres líneas) y la insignia cuando aplica; la **mitad inferior es la foto** centrada con aire alrededor (`object-fit: contain`). Todo la tarjeta es un botón que abre el detalle («Ver detalles de …» para lectores de pantalla); el flujo D2 no cambia. En las estanterías mide entre 232 y 280 px de ancho; alto mínimo 380 px (340 px bajo 640 px).

- **Insignia mínima** debajo del nombre, solo cuando aplica: «No disponible» (sin unidades libres, o ocupado en el horario del carrito) o «Solo profesores» con candado en los espacios, para estudiantes (D17).
- **Sin foto:** icono de la categoría sobre el panel blanco, nunca una imagen inventada.
- **Cargando:** una estantería de tarjetas esqueleto con las mismas medidas. **Error:** aviso con el mensaje sobre el catálogo. **Vacío:** «No hay equipos que coincidan» con botón secundario «Limpiar filtros».

### Detalle del ítem (diálogo)

Diálogo de vidrio (`--vidrio-denso`, `blur(16px) saturate(180%)`), de 560 px de ancho y hoja que sube desde abajo en el celular. Se cierra con el botón de vidrio redondo de 44 px arriba a la derecha (a `--espacio-4` = 16 px del borde superior y del derecho, en el celular y en escritorio), con Escape o tocando fuera. El selector es `.modal-panel.detalle-panel > .detalle-cerrar` para ganar al botón estático de la calidad ahorro, que lo dejaba a la izquierda.

- **Foto grande** en panel blanco 16:10 de borde a borde, con 68 px de relleno arriba (16 + 44 del botón cerrar + 8), así el botón nunca queda sobre la foto; debajo, categoría, nombre, pastilla de disponibilidad con «n de m disponibles», descripción técnica y, si aplica, la nota de mantenimiento en `--estado-aviso` (D15).
- **Ítem numerado (D16): «Elige el número de dispositivo»**, una fila por unidad (nombre y S/N). La elegida lleva borde `--estado-ok`, fondo `--estado-ok-fondo` y un check; las ocupadas o en el carrito, deshabilitadas con «No disponible».
- **Ítem con stock: «Cantidad»** con el stepper (− | cantidad · disponible | +, botones de vidrio de 44 px), entre 1 y las unidades libres. La unidad se asigna automáticamente.
- **Kits:** la línea «Incluye: 2× …».
- **Un solo botón primario rojo, «Agregar al carrito»**, pegado abajo del diálogo para que no se pierda al desplazarse. Al pulsarlo muestra «✓ Agregado» 220 ms y luego despega el vuelo a la bolsa. Si el usuario no puede reservar (espacio y no es profesor, o perfil bloqueado) el botón se reemplaza por la pastilla con el motivo.

### Barra superior y login

- **Barra superior** en `--color-primario` sólido, con un borde de luz arriba y una sombra roja suave debajo, texto blanco. Sus botones (notificaciones, bolsa del carrito, idioma, cerrar sesión) son `BotonVidrio` secundarios: vidrio blanco con texto Negro USFQ, y su anillo de foco es blanco. En el celular (< 640 px) el logotipo ocupa la primera fila y las acciones caben en **una sola fila** debajo: notificaciones, bolsa, idioma («EN»/«ES») y salir son círculos de 44 px (salir conserva su nombre en `aria-label`) y el chip de rol toma el resto y recorta el nombre con puntos suspensivos. Contenido: el **logotipo oficial** (ver «Logotipos»), la bolsa del carrito (solo estudiantes y profesores) junto a las notificaciones, con su insignia numérica, y el avatar con iniciales sobre negro. Sin subtítulo.
- **Login** en una tarjeta de Liquid Glass (`VidrioLogin`, ver «Login en el celular»; `--radio-tienda`, 480 px de ancho) centrada sobre la luz ambiental: titular en dos tonos «**Reservas USFQ.** El equipo y espacios de COCOA para tus proyectos.» (`--texto-login`, 600), «Inicia sesión con tu cuenta institucional», campos de 44 px con anillo de foco de 3 px, botón primario de vidrio (`BotonVidrio variante="primario"`) de ancho completo y, debajo, «¿Olvidaste tu contraseña?» como `BotonVidrio` secundario de ancho completo. El acceso es con correo institucional y contraseña (no hay código de un solo uso). No hay registro abierto (D18).
- **Subnavegación** (Catálogo, Mis reservas; en el administrador sus cinco pestañas): franja de vidrio bajo la barra roja con una pastilla `BotonVidrio` secundaria por pestaña; la actual lleva el anillo Negro USFQ y negrita (`activo`, `aria-current="page"`). En el celular la franja se desplaza en horizontal.

### Logotipos

Los dos logotipos oficiales de Bodega COCOA viven en `client/public/` como PNG con fondo transparente, recortados al borde del dibujo (los originales de 2720 × 1530 px quedan fuera del repositorio, en `docs/marca/originales/`). Llevan las siglas USFQ con el dragón rojo; nunca el escudo clásico.

| Archivo | Forma | Dónde | Medidas |
|---|---|---|---|
| `LogoBodegaCOCOA2.webp` (591 × 112 px, WebP sin pérdida: 17 KB frente a 30 KB del PNG) | Horizontal: «USFQ \| Bodega COCOA» | Barra superior, en todas las vistas (login incluido) | Pastilla blanca `--color-superficie`, `--radio-pastilla`, alto `--logo-pastilla-alto` (38 px), relleno 5 × 14 px; imagen a 28 px de alto con `object-fit: contain` |
| `LogoBodegaCOCOA3.webp` (438 × 192 px, WebP sin pérdida: 19 KB frente a 41 KB del PNG) | Apilado: «USFQ» y «Bodega COCOA» debajo | Primera columna del pie | 64 px de alto como máximo, ancho automático, `object-fit: contain` |

- **Por qué la pastilla:** el dragón es Rojo USFQ y no se lee sobre la barra roja; el blanco le da fondo propio sin recolorear la marca.
- **Es un enlace** (`alt="USFQ - Bodega COCOA"`, `href="/"`): con sesión vuelve al inicio del catálogo (estudiantes y profesores) o a Solicitudes (administrador) y sube al principio de la página. La pastilla mide 38 px y su área táctil se extiende a 44 px con un pseudo-elemento. Al presionar escala a `--escala-presion`; foco con anillo blanco de 2 px.
- No se recolorea, no se estira ni se pone sobre fotos. El texto «Bodega COCOA» del logotipo no reemplaza al texto de la interfaz: todo lo que se lee sigue en `translations.ts`.

### Favicon

El favicon es el **dragón rojo USFQ** solo, sin texto (a 16 px las siglas no se leen). Se genera desde el original de 1254 × 1254 px con fondo transparente, que vive en `docs/marca/originales/favicon-dragon.png` (fuera del repositorio). El dibujo se recorta a su contorno (alfa ≥ 16; el dragón ya llena el original, recuadro 1247 × 1248 px) y se escala de forma uniforme (`min(caja / ancho, caja / alto)`, sin estirar). En la pestaña lleva solo un **2 % de margen** por lado para verse lo más grande posible; el ícono de inicio conserva un **10 %** para la máscara redondeada de iOS. Se compone a 8× con el margen exacto y se reduce todo el lienzo con Lanczos, así queda centrado sin el píxel de desvío que daba redondear a 16 o 32 px.

| Archivo (`client/public/`) | Medidas | Fondo | Uso |
|---|---|---|---|
| `favicon.ico` | 16 × 16 y 32 × 32 (dos PNG dentro del ICO) | Transparente | Pestañas, marcadores y la petición automática a `/favicon.ico` |
| `favicon-32x32.png` | 32 × 32 | Transparente | Pestañas en pantallas de alta densidad |
| `apple-touch-icon.png` | 180 × 180 | Blanco `--color-superficie` | Pantalla de inicio en iOS y Android |

Los tres van enlazados en el `<head>` de `client/index.html` con `?v=2` para que los navegadores no sigan mostrando el favicon anterior guardado en caché (subir el número si se vuelve a cambiar). El dragón no se recolorea ni se pone sobre rojo: en la pestaña se ve sobre el gris o el blanco del navegador, y en la pantalla de inicio sobre blanco.

### Pie de página

Pie editorial (`Footer.tsx`) al final de Catálogo, Mis reservas y Administración. Vidrio blanco esmerilado: `--pie-fondo` (blanco al 88 %) con `--vidrio-desenfoque`, borde de luz arriba (`--vidrio-borde` + `--cristal-bisel`), líneas internas de 1 px `--pie-borde` (Negro USFQ al 8 %), texto de 14 px en `--color-texto-secundario` y títulos de 14 px 600 en `--color-texto`. Mismo ancho máximo y márgenes que el catálogo (1280 px, 16 px de margen; 48 px desde 1024 px).

1. **Columnas** (tres desde 768 px en proporción 1,4 : 1 : 1 con 48 px de separación; una sola columna apilada en el celular):
   - **Marca:** `LogoBodegaCOCOA3.webp` y «Sistema oficial de préstamo de equipos audiovisuales y espacios académicos — Colegio de Comunicación y Artes Contemporáneas (COCOA), Universidad San Francisco de Quito.» (42 caracteres de ancho como máximo).
   - **Atención:** «Atención en Bodega — Lunes a viernes, 08:00 a 17:20 (hora de Quito).» y «Ubicación — Campus Cumbayá, Diego de Robles y Vía Interoceánica, Quito – Ecuador.».
   - **Enlaces** (`<nav>`): estudiantes y profesores ven «Catálogo de equipos» y «Mis reservas»; el administrador, «Solicitudes», «Entregas y devoluciones» e «Inventario». Todos cambian de vista y suben al inicio. El último es «Reglamento de préstamo / Ayuda», que despliega debajo de las columnas, a todo el ancho y tras una línea fina, las reglas reales del PRD (horario D6, carrito de 1 h D11, revisión, cancelar hasta 1 h antes, bloqueo de 2 semanas D13, espacios solo para profesores D17). Los enlaces son texto en `--color-texto` de 44 px de alto, subrayado solo al pasar el ratón; el reglamento abierto va en 600 (`aria-expanded`).
2. **Línea legal**, tras una línea fina `--pie-borde`: «© 2026 Universidad San Francisco de Quito (USFQ) · Bodega COCOA» a la izquierda y «Creado por MAP» / «Created by MAP» a la derecha, en `--color-texto` 600. En el celular pasan a dos líneas.
- **Login:** solo la línea legal (`compacto`), con 12 px de relleno vertical; el login también reduce su relleno vertical a 12 px para que la tarjeta y el pie quepan sin scroll a 1280 × 800 y 390 × 844.
- Bajo 1024 px, si existe la barra flotante del carrito, el pie deja 112 px abajo para no quedar tapado.
- **Contraste medido** sobre el fondo fluido (texto oculto, cada píxel detrás de cada línea, a 1280 y 390 px): las tres columnas, «Creado por MAP» y la línea legal quedan por encima de 4,79:1.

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
- **Fila de «Ítems seleccionados» en dos columnas fijas** (`.cart-item-fila`: `grid-template-columns: minmax(0, 1fr) auto`, centradas en vertical, 12 px entre columnas). A la izquierda (`.cart-item-datos`, `min-width: 0`) van el nombre, que se corta limpio en dos líneas con «…» (nombre completo en `title`), el S/N y la cantidad, que parten la línea donde haga falta. A la derecha va «Quitar», siempre en el mismo sitio, a 13 px del borde de la fila: lo mismo con «Apple Box Grande» que con «Hollyland Mars 400S PRO SDI/HDMI Wireless Video Transmission System», en 360, 390 y 1280 px.
- **Filas de Reportes (comprobantes y contactos de seguridad)** (`.cart-item-row.row-between`): la misma tarjeta, en la misma rejilla de dos columnas (datos a la izquierda con `min-width: 0` y cortes donde haga falta; el botón a la derecha, a 13 px del borde). En el celular (< 640 px) los botones son largos («Comprobante (.xlsx)», «Mantén para quitar») y van debajo de los datos, alineados a la izquierda. Antes heredaban la columna de `.cart-item-row` y el `align-items: center` de `.row-between` las centraba.
- **Carrito aparte:** el catálogo no tiene columna de carrito. La bolsa de la barra superior lleva una insignia blanca con el número de ítems y abre el panel lateral (hoja en el celular), un panel blanco con `--cristal-bisel` en su canto; arriba, «Cerrar» va en su propia fila (`.carrito-cerrar-fila`), separada 16 px del título «Tu reserva» y de la píldora con el número de ítems; por dentro es el mismo `CartPanel` con «Fecha y horario» y «Desliza para confirmar reserva». En el celular, mientras hay ítems, una barra de vidrio flotante (`--vidrio-denso`, radio `--radio-mosaico`, separada 12 px de los bordes y respetando el área segura) muestra solo el conteo («1 ítem» / «3 ítems»; «1 item» / «3 items» en inglés) y el botón primario «Tu reserva». Antes llevaba una frase larga que en inglés se partía en dos líneas.
- **Caducidad (D11):** cada fila dice cuándo se libera («Se libera en 52 min»); en los últimos 10 minutos se vuelve una pastilla de aviso.
- **Orden del panel:** «Tu reserva», aviso de caducidad, **«Fecha y horario»** (ver «Horario dentro del carrito»), **«Ítems seleccionados» / «Selected items»** (mismo divisor y mismo título en `.etiqueta-fuerte` que el horario; `.cart-items`), el aviso de disponibilidad, el motivo «(opcional)» y **«Desliza para confirmar reserva»** (ver «Píldora óptica»), que sustituye al botón primario.
- **Vacío:** «Tu carrito está vacío. Abre un equipo del catálogo para agregarlo.» (el bloque de horario sigue visible para elegirlo antes). **Conflicto:** si un ítem no está libre en el horario elegido, su fila se marca con «No disponible en ese horario.» y se ofrece quitarlo o cambiar la hora.
- **Éxito al enviar:** pantalla con un sello verde, el mensaje «Tu orden está siendo procesada, espera la aprobación», el número de la solicitud (píldora de copia líquida) y la línea «Te avisaremos por correo y aquí». Encima, el deslizador lleno con «✓ Reserva enviada».

### Mis reservas (seguimiento)

- Pestañas segmentadas «Activas y recientes» e «Historial».
- Cada reserva es una tarjeta de pedido: código, etiqueta de estado, rango de fechas, miniaturas de los ítems y una **línea de pasos** En revisión → Aprobada → Retirada → Devuelta. Los pasos cumplidos llevan un punto negro con check; el actual, un anillo `--color-primario` y la palabra «Ahora».
- Sobre los pasos, una frase que dice qué sigue: «Retira el martes 8 de diciembre a las 10:00 en la bodega.» Rechazada, Cancelada y Vencida explican el motivo sin culpar.
- **Cancelar** (hasta 1 h antes del inicio): botón «Mantén para cancelar» (ver «Píldora óptica»); el gesto es la confirmación, sin diálogo. El código de la reserva es una píldora de copia líquida.
- **El estudiante no califica a la bodega.** No hay botón, estrellas ni diálogo para hacerlo, y el servidor rechaza con 403 cualquier calificación que no venga del administrador.
- **Calificación recibida:** en cuanto el administrador califica la devolución, la tarjeta muestra «Calificación que recibiste» con la puntuación `N/5` y la observación.

### Panel del administrador

- Barra superior roja (sin bolsa de carrito). **Encabezado editorial en dos tonos**, el mismo de la tienda: «**Administración.** Gestión de inventario, solicitudes y préstamos.» y, a la derecha, «Solicitudes en revisión» con la cifra real y «3 solicitudes esperan tu revisión.».
- Las pestañas de la subnavegación y todos los botones son `BotonVidrio`: responden con el resorte del vidrio al pasar y al presionar. Los diálogos de rechazar, confirmar cancelación, bloquear y calificar usan `Dialogo`: entran con su velo, salen en 160 ms (también al confirmar) y se cierran con Escape o tocando fuera. Rechazar y cancelar se confirman con «Mantén para rechazar» / «Mantén para cancelar», y quitar un contacto de Seguridad con «Mantén para quitar»; el correo de cada estudiante es una píldora de copia líquida.
- **Pestañas segmentadas:** Bandeja (con contador rojo de solicitudes en revisión), Entregas, Inventario, Usuarios y Reportes.
- **Bandeja:** cada solicitud es un mosaico en tres columnas: persona (avatar, nombre y correo), solicitud (código, estado, fechas, hace cuánto llegó, ítems con miniatura y cantidad «×3», motivo) y acciones: «Aprobar» (primario de vidrio), «Rechazar» y «Modificar ítems» (secundarios); el rechazo se confirma en su diálogo manteniendo presionado.
- **Modificar el carrito:** abre en el mismo mosaico, por cada ítem, un control − / + entre 1 y la cantidad pedida y el enlace «Quitar». Así se puede bajar 3 micrófonos a 2 sin quitar el ítem. «Guardar cambios» y «Descartar» cierran la edición.
- **Entregas:** registrar retiro y devolución; al registrar la devolución se abre «Califica al usuario» (ver «Calificación de usuarios»). Una reserva ya calificada muestra «Calificado» con sus estrellas de semáforo.
- **Semáforo junto al solicitante:** en Solicitudes, Entregas y Usuarios (columna «Calificación»; en el celular, dentro de la tarjeta), el nombre de cada usuario lleva su promedio como píldora de semáforo (ver «Calificación de usuarios»).
- **Inventario y Usuarios:** tablas blancas con miniatura y etiquetas de estado; los estados internos (mantenimiento, dañado, extraviado) solo aquí. **Reportes:** filas con «Descargar Excel».
- En pantallas menores a 640 px cada fila se vuelve una tarjeta y las acciones pasan debajo. Los botones de aprobar y rechazar no quedan a menos de 8 px entre sí.
- **Vacío:** «No hay solicitudes pendientes.» **Éxito:** «Reserva aprobada. Se envió el comprobante a [número] destinatarios.»

### Calificación de usuarios

Solo el administrador califica, de 1 a 5 estrellas, al usuario que devuelve. Colores en «Semáforo de calificación».

- **Diálogo «Califica al usuario»** (`RatingModal`, en `Dialogo`): cinco estrellas de 44 px (`role="radiogroup"` con `role="radio"`, `aria-checked`, flechas para cambiar la nota) que se pintan en el color del tramo de la nota elegida, y al lado el valor «3/5» en ese color sobre blanco. Parte en 5.
- **Con 5 estrellas** se guarda directo. **Con 1 a 4** aparece «Registro de la incidencia» con dos campos obligatorios: «Ítems afectados» (casillas de 44 px con los ítems de esa reserva) y «Motivo» (píldoras de radio: Entrega tardía, Equipo sucio o desordenado, Accesorios incompletos, Daño físico / mal uso, Otro), más «Observación», que es opcional salvo con «Otro». Si falta algo, «Guardar calificación» no envía: el grupo se bordea en `--estado-error` y su mensaje aparece debajo. El servidor repite estas reglas.
- **Píldora de semáforo** (`PildoraCalificacion`): botón de 44 px de alto con fondo blanco, borde del color del tramo al 45 %, cinco estrellas de 14 px y el promedio con un decimal («4,3»; «—» sin calificaciones). `title` y `aria-label`: «Ver registro de calificaciones». Responde al presionar con `scale(0.97)`.
- **Registro de calificaciones** (`HistorialCalificaciones`, en `Dialogo`): cabecera con el nombre, las estrellas de 20 px y «Promedio 4,0 de 5 · 3 calificaciones»; debajo, «Calificaciones menores a 5», de la más reciente a la más antigua, cada una con fecha y hora exactas, estrellas, código de reserva, motivo, ítems afectados y observación. Las notas anteriores a este registro dicen «Sin detalle de ítems ni motivo». **Vacío:** franja `--estado-ok` con «Sin incidencias: todas sus calificaciones son de 5 estrellas.» o «Este usuario aún no tiene calificaciones.».
- **Datos:** `ratings.items_afectados` (jsonb con id y nombre copiado de cada ítem) y `ratings.motivo`; la observación va en `ratings.comment`. Se crean con `supabase/migracion_calificaciones_incidencias.sql`. Sin esa migración, una nota de 5 se sigue guardando y una menor avisa que falta aplicarla.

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
| Calificación | «N/5» o promedio con un decimal, con estrellas de semáforo | `4/5`, `4,3` |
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
- No usamos modales para elegir unidad: se hace en la página. El estudiante no califica a la bodega; solo el administrador califica al usuario, en un diálogo al registrar la devolución.
- No marcamos la unidad elegida en rojo: va en verde «ok» con «✓ Elegido».
- No inventamos fotos, rankings («Lo más pedido» sin datos), testimonios ni cifras.
- No ponemos vidrio dentro de vidrio, ni sobre la barra roja, ni debajo de fotos, ni texto sobre vidrio con menos del 68 % de blanco.
- No usamos degradados en texto ni colores fuera de la paleta para «teñir» el vidrio.
