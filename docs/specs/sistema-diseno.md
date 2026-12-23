# Spec — Sistema de diseño: Liquid Glass, tokens, idioma y rendimiento

**Archivos:** `client/src/styles/tokens.css`, `styles/app.css`, `styles/liquid-glass.css`, `components/liquid-glass/`, `BotonVidrio.tsx`, `TarjetaVidrio.tsx`, `BloqueVidrio.tsx`, `FondoShaderUSFQ.tsx`, `FondoDinamico.tsx`, `lib/calidad.ts`, `lib/tokens.ts`, `i18n/translations.ts`
**Historias:** HU-15, HU-16 · **PRD:** D22 · **Referencia completa:** [DESIGN.md](../../DESIGN.md)

## Tokens
- `tokens.css` es la única fuente de color, sombra, radio, tipografía (Inter) y movimiento. Los componentes y `app.css` solo usan `var(--…)`.
- Paleta USFQ: rojo primario `--color-primario` para la acción principal (una por pantalla); `--estado-error` para errores, nunca el rojo primario.
- Las clases Tailwind v4 de la librería usan la sintaxis de variable: `ring-(--vidrio-acento-libreria)`, `bg-(--vidrio-error-fondo)`, `shadow-(--vidrio-pulgar-sombra)`.
- Verificación: `grep -rE "#[0-9a-fA-F]{3,8}\b|rgba?\(\s*[0-9]" client/src --include=*.tsx --include=*.ts --include=*.css` solo debe encontrar `tokens.css` y el centinela de `lib/tokens.ts` (sonda de lectura de color, ver la deuda DT-10).

## Liquid Glass
- Motor WebGL2 en `components/liquid-glass/engine.ts`, con `glass-layer`, `glass-button`, `glass-input` y `glass-slide-to-confirm`. Es una librería con licencia MIT (`LICENSE`); solo se conservan los archivos que usa la app.
- `resolveColor` resuelve `var(--token)` midiendo un elemento en `body`, así que el vidrio también toma sus colores de `tokens.css`.
- Regla: nunca vidrio dentro de vidrio (DESIGN.md).

## Rendimiento adaptativo (`calidad.ts`)
| Nivel | Fondo | Vidrio |
|---|---|---|
| `alta` | ShaderGradient (three.js) a densidad 1 y hasta 60 fps, partículas completas | Hasta 8 tarjetas en vivo (2 en el celular) |
| `media` | ShaderGradient a densidad 0,5 y 30 fps, ~60 % de las partículas | 2 tarjetas en vivo (1 en el celular) |
| `ahorro` | Fondo estático en CSS con la misma paleta, sin three.js | Estático |

- La estimación inicial usa núcleos, memoria y `saveData` (un celular modesto arranca en `media`). Una sonda de 2 s mide los FPS (mediana menor a 50 → baja de nivel). Después se vigila: 3 de 4 segundos por debajo de 45 (54 en `media`) bajan un nivel, sin volver a subir. El nivel se recuerda 3 días.
- `prefers-reduced-motion` fuerza `ahorro`. `?calidad=alta|media|ahorro|auto` fija o libera el nivel.

## Idioma y responsive (D22)
- `translations.ts` tiene `es` (por defecto) y `en` con las mismas claves. Las categorías del catálogo y los errores del servidor (`message` y `messageEn`) también se traducen.
- Diseño desde 360 px, controles de 44 × 44 px como mínimo, carrito como hoja inferior en menos de 640 px y presión de los botones con escala 0,97 y el rojo USFQ.
