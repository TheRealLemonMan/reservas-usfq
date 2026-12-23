# Propuesta «Tienda»: plan de mejora del frontend

**Para:** equipo de Reservas USFQ (Andrés, Mateo, Pablo), y como material para presentar al cliente.
**Prototipo:** abre [`index.html`](index.html) en el navegador. Con [`index.html?demo`](index.html?demo) ya trae un horario y un carrito cargados. La barra oscura de arriba es solo para moverse entre pantallas del prototipo; no forma parte del producto.
**Estado:** aprobada. `DESIGN.md` ya refleja la dirección; falta actualizar `brand-board.html` y luego implementar en `client/` (fases F1–F6).

---

## 1. Diagnóstico de la interfaz actual

La interfaz actual cumple las reglas: tokens, contraste, estados con icono y texto, y los dos idiomas. Pero se ve como un formulario administrativo, no como una tienda:

| Hoy | Qué produce |
|---|---|
| Fecha y hora con `<input type="date">` y `<select>` | Se siente como trámite. En el celular abre selectores del sistema, uno por campo. |
| Tarjetas blancas iguales con borde, foto pequeña | El equipo (cámaras, luces) no luce. Todo pesa lo mismo. |
| Elegir unidad en un modal (`UnitPickerModal`) y calificar en un modal (`RatingModal`) | Interrumpen el flujo para tareas que no lo necesitan. |
| "Mis reservas" como lista de tarjetas con una pastilla de estado | El estudiante no ve en qué paso va ni qué sigue. |
| Títulos de 24–32 px sin jerarquía clara | Ninguna pantalla tiene un punto de entrada evidente. |

## 2. Dirección propuesta

**Reservar se compra como en la tienda Apple.** El horario se configura como se elige un modelo, el equipo se elige en mosaicos fotográficos y cada reserva se sigue como un envío. Es la misma gramática de las tiendas Apple recientes, pero con la marca USFQ:

- **Fondo Gris claro (`#F5F5F5`) y superficies Blanco** con radio grande y sombra suave, en lugar de bordes.
- **La barra superior sigue en Rojo USFQ**, como define el brand board, pero más limpia: logo, Tienda, Mis reservas, el carrito con contador blanco y el avatar.
- **Titulares grandes en dos tonos**, negro más gris en la misma frase: «Lo más pedido. *Libre en tu horario.*» Ponen jerarquía sin agregar adornos.
- **Las fotos del catálogo son las protagonistas.** Las fotos del profesor ya vienen sobre fondo blanco, así que encajan sin edición.
- **Se mantiene lo que ya funciona:** tokens de color, Inter, foco azul, estados con icono y texto, 44 px táctiles y un solo botón primario por pantalla.

### Paleta: la del brand board, sin colores nuevos

La propuesta usa **solo** los colores de [`docs/diseno/brand-board.html`](../brand-board.html), con los mismos usos. Lo que cambia es la gramática (tamaños, superficies, fotos), no el color.

| Color | Valor | Uso en la propuesta |
|---|---|---|
| Rojo USFQ | `#E11B22` | Barra superior, botón primario («Ver equipo disponible», «Agregar al carrito», «Enviar solicitud», «Iniciar sesión»), borde de la selección activa de día y hora, paso actual del seguimiento, contador de la bandeja del admin. |
| Rojo oscuro | `#B3151B` | Hover y presionado del botón primario, de los enlaces de la barra y de los enlaces de texto. |
| Rojo enlace | `#C41B1E` | Enlaces y texto rojo sobre blanco o gris claro: «Cambiar horario», «Quitar», «¿Olvidaste tu contraseña?», la categoría elegida. |
| Negro USFQ | `#231F20` | Texto principal, botón oscuro («Aprobar» del admin, chip de filtro activo) y base de las sombras suaves. |
| Gris tinta | `#5C5F62` | Segunda parte de los titulares en dos tonos, ayudas, fechas e íconos neutros. |
| Gris claro | `#F5F5F5` | Fondo de página. |
| Blanco | `#FFFFFF` | Mosaicos, resúmenes, tarjetas de pedido, texto sobre rojo, contador del carrito sobre la barra roja, barra fija del celular. |
| Azul foco | `#1D4F91` | Anillo de foco de 3 px (blanco dentro de la barra roja). |
| Estados | los del brand board | Disponible, Aprobada y el **dispositivo elegido** en verde «ok» (`#1B6B3A` sobre `#E3F3E8`, con «✓ Elegido»); En revisión y Mantenimiento en ámbar; Rechazada, Dañado, «Rechazar» y «Cancelar» en `#B3261E`; Retirada en azul; Devuelta, Vencida y No disponible en neutro. |

Las sombras de los mosaicos son el Negro USFQ con transparencia; no hay grises, negros ni azules nuevos. El rojo nunca indica error.

## 3. Recomendaciones por pantalla (en orden de impacto)

### 3.1 Tienda: la fecha primero, como un configurador *(mayor impacto)*
- Reemplazar los campos de fecha y los selectores por **mosaicos de días hábiles** (Hoy, Mié 2, Jue 3…) y **pastillas de hora** (8:00 a 17:20), en dos pasos: «Retiro» y «Devolución».
- Agregar un **resumen pegajoso «Tu horario»** con el único botón rojo: «Ver equipo disponible». En el celular se convierte en una barra fija abajo.
- Los días y las horas inválidos se deshabilitan antes de elegirlos, en vez de mostrar un error después. Cumple D2 y D6 sin mensajes.
- Al confirmar, el configurador se reduce a una línea («Mié 2 dic, 9:00 → Vie 4 dic, 16:00 · Cambiar horario») y el catálogo aparece con una transición breve. Es el único movimiento de la pantalla.

### 3.2 Catálogo en mosaicos
- **Tira de categorías con foto** (Cámaras, Microfonía, Luces…) más chips de filtro.
- **Carrusel «Lo más pedido»** y una rejilla «Todo el equipo»: 4 columnas en escritorio y 2 en el celular.
- Cada mosaico tiene la foto grande, la categoría, el nombre y la disponibilidad en el horario elegido («8 de 13 libres»), con un botón «Agregar» secundario.
- Los estados respetan D14 y D15:
  - En mantenimiento: «No disponible», con la nota visible.
  - Ocupado en el horario: «Ocupado en tu horario · Prueba otro horario».
  - Espacios para un estudiante: «Solo profesores», sin botón.

### 3.3 Detalle de producto (reemplaza `UnitPickerModal`)
- Una página propia con la foto grande a la izquierda y la elección a la derecha:
  - **«Dispositivo. ¿Cuál prefieres?»** para ítems numerados (D16): mosaicos seleccionables, con los reservados deshabilitados. El elegido se pinta en el verde «ok» del brand board y dice «✓ Elegido».
  - **«Cantidad»** con un control de − / + para ítems con stock.
- Recuerda el horario con un enlace «Cambiar» y termina en el botón «Agregar al carrito».

### 3.4 Carrito como página de revisión
- «Revisa tu carrito.» con filas grandes: foto, unidad, control de cantidad y «Quitar».
- Cada ítem dice cuándo se libera («Se libera en 52 min», D11). En los últimos 10 minutos se vuelve un aviso.
- A la derecha, un resumen con retiro y devolución, la duración como control segmentado («Menos de un mes / Durante el semestre», D5), el motivo opcional y «Enviar solicitud».
- La confirmación usa el texto exacto del PRD: «Tu orden está siendo procesada, espera la aprobación.»

### 3.5 Mis reservas como seguimiento de pedido
- Cada reserva muestra una **línea de pasos** (En revisión → Aprobada → Retirada → Devuelta), con el paso actual marcado en rojo y la palabra «Ahora».
- Debajo va un mensaje que dice qué sigue: «Retira el martes 8 de diciembre a las 10:00 en la bodega.»
- La calificación es **en línea**, con estrellas dentro de la tarjeta, y se elimina `RatingModal`. Aquí se muestra también la calificación recibida (ticket del 1 de diciembre).
- Las pestañas son «Activas y recientes» e «Historial». Las vencidas y rechazadas explican el motivo sin culpar al usuario.

### 3.6 Panel de administración (con más contención)
- **Pestañas segmentadas** con contador: Bandeja (3), Entregas, Inventario, Usuarios, Reportes.
- **Bandeja:** cada solicitud en una fila de tres columnas (persona, ítems con miniaturas, acciones).
  - «Aprobar» va como botón oscuro, para respetar un solo botón rojo por pantalla.
  - «Modificar» abre en la misma tarjeta los controles de cantidad y «Quitar» (ya implementados en el código).
- **Entregas, Inventario y Usuarios:** tablas limpias con miniatura y pastillas de estado. **Reportes:** tres filas con «Descargar Excel».

### 3.7 Login y barra superior
- **Login** sin tarjeta, con titular grande «Inicia sesión en Reservas.», campos amplios y botón rojo de ancho completo.
- **Barra superior:** se mantiene en Rojo USFQ con texto blanco, y se aligera: logo, Tienda, Mis reservas, carrito con contador blanco y avatar. Se elimina el subtítulo «Préstamo de equipos y espacios · COCOA» de la barra.

## 4. Cambios al sistema de diseño (cuando se apruebe)

Se **agregan** tokens de forma, tamaño y movimiento a `client/src/styles/tokens.css`. **No se agrega ningún color:** la paleta sigue siendo la del brand board.

| Token nuevo | Valor | Uso |
|---|---|---|
| `--radio-mosaico` | `18px` | Mosaicos, resúmenes, tarjetas de pedido |
| `--sombra-mosaico` / `--sombra-mosaico-hover` | `0 2px 12px` / `0 10px 30px` con negro USFQ al 6 % / 12 % | Profundidad en lugar de bordes |
| `--texto-vitrina` / `--texto-titular` | `3.5rem` / `1.75rem` (2.5 / 1.375 en el celular) | Títulos de pantalla y de sección |
| `--espacio-8` | `72px` | Separación entre secciones |
| `--curva-salida` | `cubic-bezier(0.16, 1, 0.3, 1)` | La única curva de movimiento |

Cambios de componente:
- Los botones pasan a forma de pastilla.
- El botón oscuro (que ya está en DESIGN.md) se vuelve la acción repetida del admin.
- La selección se marca con un borde rojo de 2 px.
- Las fechas y los códigos usan cifras tabulares.
- Los enlaces de texto siguen en Rojo enlace, subrayados en reposo para que se reconozcan en pantallas táctiles. Las acciones destructivas («Rechazar», «Cancelar») usan `--estado-error`, como pide el brand board.

`DESIGN.md` y `brand-board.html` se actualizan **juntos**, como exige DESIGN.md, al final de la fase F1.

## 5. Plan de implementación en `client/`

Sin dependencias nuevas: React, `lucide-react` e Inter alcanzan. Cada fase deja la app funcionando, con textos en `es` y `en` y los cuatro estados (cargando con skeleton, vacío, error y éxito).

| Fase | Qué | Archivos | Tamaño |
|---|---|---|---|
| **F0** | Comprobar que el bucket `catalogo` tiene las 34 fotos y que `image_url` las sirve. Sin fotos, la dirección no funciona. | Supabase Storage (fotos del catálogo privado; ya no se versionan) | 15 min |
| **F1** | Tokens nuevos, botones en pastilla, pastillas de estado, mosaico base, barra superior roja más limpia, login. Actualizar DESIGN.md y el brand board con los tokens de forma y tamaño (sin cambios de color). | `styles/tokens.css`, `styles/app.css`, `TopBar.tsx`, `LoginView.tsx`, `DESIGN.md`, `docs/diseno/brand-board.html` | 1 día |
| **F2** | Configurador de horario con mosaicos de día y pastillas de hora, a partir de `QUITO_TIME_SLOTS` y la validación actual, más el resumen pegajoso. | `StudentDashboard.tsx` (sección de fecha), `lib/dateFormat.ts` | 1–2 días |
| **F3** | Catálogo en mosaicos: tira de categorías, chips y rejilla. El carrusel «Lo más pedido» necesita un conteo de reservas por producto. Hasta tenerlo, se muestra por categoría o no se muestra. | `StudentDashboard.tsx` (catálogo); opcional: un endpoint en `server/index.js` | 1–2 días |
| **F4** | Página de detalle de producto que reemplaza `UnitPickerModal`. Carrito como página de revisión. | Nuevo `ProductView.tsx`, `CartPanel.tsx`; borrar `UnitPickerModal.tsx` | 1–2 días |
| **F5** | Seguimiento de pedido y calificación en línea en Mis reservas; borrar `RatingModal.tsx` del lado del estudiante. | `MyReservationsView.tsx`, `ReceivedRating.tsx` | 1 día |
| **F6** | Admin: pestañas segmentadas, bandeja en tres columnas y tablas. | `AdminDashboard.tsx` (conviene dividirlo por pestaña, porque hoy tiene 1.300 líneas) | 2 días |

Orden recomendado: F0 → F1 → F2 → F3 → F4 → F5 → F6. Lo que más ve el cliente en una demo (F1–F3) llega primero.

## 6. Riesgos y decisiones abiertas

- **Fotos:** la propuesta depende de las fotos. Los productos sin foto (Sony PXW-Z90V, Softbox, entre otros) y los dos espacios necesitan una imagen. Mientras tanto se muestra un marcador honesto («Foto del espacio pendiente»).
- **Logotipo:** falta el logotipo oficial con siglas del Manual USFQ 2024. El prototipo usa un marcador de texto.
- **Tipografía:** se mantiene Inter, la sustituta web de Helvetica Neue según DESIGN.md. No se usa SF Pro: su licencia solo permite usarla en plataformas Apple.
- **«Lo más pedido»:** necesita datos reales (F3). No se debe inventar un ranking.
- **No cambia:** las reglas de negocio, el flujo de fecha primero, los textos de tono de voz, los colores de estado ni la accesibilidad (WCAG 2.2 AA).

## 7. Qué mostrarle al cliente

1. Abrir `index.html` y elegir un horario. Mostrar que solo aparece lo libre.
2. Abrir Oculus Quest, elegir el dispositivo 3 y agregarlo al carrito.
3. Ir al carrito, revisar y enviar la solicitud.
4. Ir a Mis reservas y ver el seguimiento y las calificaciones.
5. Ir a Admin: pulsar «Modificar» en la solicitud de Camila, bajar los micrófonos de 3 a 2 y aprobar.

Preguntas para el cliente: ¿aprueba la dirección? ¿Tiene el logotipo oficial y fotos de los espacios? ¿Quiere el carrusel «Lo más pedido»?
