# Backlog — Historias de usuario de Reservas USFQ

Cada historia cubre una pantalla o módulo implementado y desplegado en <https://reservas-usfq.onrender.com/>.
Columnas de trazabilidad: **Épica** (`E1`–`E5`, [PRD §8](../prd/prd.md#8-épicas-del-mvp)), **PRD** (reglas y decisiones del cliente `D#`), **Spec** (documento técnico en [`docs/specs/`](../specs/)) y **Código** (archivo principal).

Roles: **estudiante** (incluye al profesor, que es el mismo perfil con la nota «Profesor» del admin, D17) y **admin** (personal de Bodega COCOA).

## Resumen

| HU | Historia | Épica | PRD | Spec | Estado |
|---|---|---|---|---|---|
| HU-01 | Iniciar sesión y recuperar la contraseña | E4 | D18, S10 | [login](../specs/login.md) | Completada |
| HU-02 | Explorar y filtrar el catálogo | E1 | D2, D17, regla 1 | [catalogo](../specs/catalogo.md) | Completada |
| HU-03 | Ver el detalle de un ítem y elegir unidad o cantidad | E1 | D16, S1, D14 | [catalogo](../specs/catalogo.md) | Completada |
| HU-04 | Elegir fecha, horario y duración en el carrito | E2 | D1, D2, D5, D6, D7, D11 | [carrito](../specs/carrito.md) | Completada |
| HU-05 | Enviar la solicitud deslizando para confirmar | E2 | D3, D4 | [carrito](../specs/carrito.md) | Completada |
| HU-06 | Consultar y cancelar mis reservas | E3 | D9, S4 | [mis-reservas](../specs/mis-reservas.md) | Completada |
| HU-07 | Recibir notificaciones en la app y por correo | E5 | D8, D21, S9 | [mis-reservas](../specs/mis-reservas.md) | Completada |
| HU-08 | Ver las solicitudes en revisión | E3 | D3 | [panel-admin](../specs/panel-admin.md) | Completada |
| HU-09 | Aprobar, rechazar o modificar una solicitud | E3 | D3, D4 | [panel-admin](../specs/panel-admin.md) | Completada |
| HU-10 | Registrar entregas y devoluciones | E3 | D8, D9, D13 | [panel-admin](../specs/panel-admin.md) | Completada |
| HU-11 | Calificar la devolución con estrellas tipo semáforo e historial de incidencias | E4 | D19, S5 | [panel-admin](../specs/panel-admin.md) | Completada |
| HU-12 | Gestionar usuarios, profesores y bloqueos | E4 | D13, D17, D18 | [panel-admin](../specs/panel-admin.md) | Completada |
| HU-13 | Gestionar el inventario y los espacios | E1 | D14, D15 | [panel-admin](../specs/panel-admin.md) | Completada |
| HU-14 | Exportar reportes en Excel y administrar contactos de Seguridad | E5 | D4, D20, P4 | [panel-admin](../specs/panel-admin.md) | Completada |
| HU-15 | Usar la app en español o inglés, en la compu o en el celular | — | D22 | [sistema-diseno](../specs/sistema-diseno.md) | Completada |
| HU-16 | Rendimiento adaptativo de los efectos visuales | — | D22, S13 | [sistema-diseno](../specs/sistema-diseno.md) | Completada |

---

## HU-01 · Iniciar sesión y recuperar la contraseña
**Como** estudiante o admin **quiero** entrar con mi correo institucional **para** usar la plataforma según mi rol.
Código: `client/src/components/LoginView.tsx`, `App.tsx` · Estado: **Completada**

- **Dado** que tengo una cuenta creada por el admin (no hay registro abierto, D18), **cuando** escribo mi correo y contraseña y pulso «Iniciar sesión», **entonces** entro: el estudiante al catálogo y el admin a «Solicitudes».
- **Dado** que escribo una contraseña incorrecta, **cuando** envío el formulario, **entonces** veo un error en español o inglés junto al campo y sigo en el login.
- **Dado** que olvidé la contraseña, **cuando** pulso «¿Olvidaste tu contraseña?» con mi correo escrito, **entonces** Supabase envía el enlace de restablecimiento y la app confirma el envío.
- **Dado** que mi sesión sigue activa, **cuando** vuelvo a abrir la app, **entonces** entro sin escribir de nuevo mis datos; «Cerrar sesión» la termina.

## HU-02 · Explorar y filtrar el catálogo
**Como** estudiante **quiero** ver el catálogo de la bodega con foto y nombre **para** encontrar rápido lo que necesito.
Código: `client/src/components/StudentDashboard.tsx` · Estado: **Completada**

- **Dado** que inicié sesión, **cuando** llego al catálogo, **entonces** veo tarjetas con foto (o imagen por defecto) y nombre, sin ningún formulario de fecha antes (regla 1, D2).
- **Dado** el catálogo, **cuando** toco una categoría de la tira de categorías, **entonces** solo veo los ítems de esa categoría; con «Todos» vuelvo al listado completo.
- **Dado** el buscador, **cuando** escribo un texto, **entonces** la rejilla se filtra por nombre al instante y aparece el botón para borrar la búsqueda.
- **Dado** que no tengo la nota «Profesor», **cuando** miro los espacios, **entonces** aparecen bloqueados con el motivo «solo profesores» (D17); con la nota, los puedo reservar.
- **Dado** que mi perfil está bloqueado (D13), **cuando** intento reservar, **entonces** la app me lo impide y muestra el motivo.
- **Dado** que la consulta falla o está cargando, **cuando** abro el catálogo, **entonces** veo un esqueleto de carga o un mensaje de error con opción de reintentar.

## HU-03 · Ver el detalle de un ítem y elegir unidad o cantidad
**Como** estudiante **quiero** abrir el detalle de un equipo **para** elegir la unidad o la cantidad antes de agregarlo.
Código: `client/src/components/ItemDetailModal.tsx` · Estado: **Completada**

- **Dado** un equipo con unidades numeradas (D16, S1), **cuando** abro su detalle, **entonces** puedo elegir el número de unidad; las unidades no disponibles aparecen deshabilitadas.
- **Dado** un ítem por cantidad (stock), **cuando** uso «+» y «−», **entonces** la cantidad cambia entre 1 y el disponible.
- **Dado** un ítem en mantenimiento, dañado o extraviado (D14, S2), **cuando** lo abro, **entonces** lo veo como «No disponible» y, si está en mantenimiento, con su nota (D15).
- **Dado** el detalle abierto, **cuando** pulso «Agregar al carrito», **entonces** el ítem entra al carrito, el panel se cierra con su animación de salida y el contador del carrito sube.
- **Dado** el detalle abierto, **cuando** pulso «Cerrar», Escape o toco fuera, **entonces** se cierra sin agregar nada.

## HU-04 · Elegir fecha, horario y duración en el carrito
**Como** estudiante **quiero** elegir el horario dentro del carrito **para** saber si todo lo que elegí está disponible.
Código: `client/src/components/CartPanel.tsx`, `ScheduleFields.tsx` · Estado: **Completada**

- **Dado** el carrito abierto, **cuando** lo miro, **entonces** «Fecha y horario» va arriba (fecha y hora de retiro, fecha y hora de devolución, duración «Menos de un mes» o «Durante el semestre») e «Ítems seleccionados» debajo, con «Quitar» siempre a la derecha (D1, D2, D5).
- **Dado** un horario en sábado, domingo o fuera de 8:00–17:20 (D6), **cuando** lo elijo, **entonces** veo «Solo se permiten retiros y devoluciones de lunes a viernes (8:00–17:20)» y no puedo confirmar.
- **Dado** una devolución anterior o igual al retiro, un retiro en el pasado o «Menos de un mes» con más de 31 días, **cuando** lo elijo, **entonces** veo el error correspondiente.
- **Dado** un horario válido, **cuando** termino de elegirlo, **entonces** la app consulta `GET /api/availability` con 30 minutos de separación (D7), marca en rojo los ítems en conflicto o muestra «Todo está disponible en ese horario».
- **Dado** que agregué ítems, **cuando** pasa 1 hora sin enviar la solicitud (D11), **entonces** el carrito se vacía; antes veo «Tu carrito caduca en…».

## HU-05 · Enviar la solicitud deslizando para confirmar
**Como** estudiante **quiero** confirmar la reserva con un gesto claro **para** no enviarla por error.
Código: `client/src/components/CartPanel.tsx`, `liquid-glass/glass-slide-to-confirm.tsx` · Estado: **Completada**

- **Dado** un horario válido sin conflictos, **cuando** arrastro el círculo de «Desliza para confirmar reserva» hasta el final (o mantengo Enter o Espacio), **entonces** el servidor vuelve a validar (`POST /api/reservations/validate`) y la reserva se crea en estado `en_revision` (D3).
- **Dado** que la solicitud se creó, **cuando** termina el envío, **entonces** veo «Tu orden está siendo procesada, espera la aprobación» con el código `R-#####` (D4) y el carrito queda vacío.
- **Dado** que el horario no es válido o hay conflictos, **cuando** miro el deslizador, **entonces** está deshabilitado.
- **Dado** que otro usuario reservó el mismo ítem mientras tanto, **cuando** confirmo, **entonces** el servidor rechaza la solicitud y la app muestra el conflicto sin crear la reserva.

## HU-06 · Consultar y cancelar mis reservas
**Como** estudiante **quiero** ver mis reservas y su estado **para** saber qué retirar y cuándo devolver.
Código: `client/src/components/MyReservationsView.tsx` · Estado: **Completada**

- **Dado** que tengo reservas, **cuando** abro «Mis reservas», **entonces** veo cada una con su código (copiable), su estado (`en_revision`, `aprobada`, `rechazada`, `retirada`, `devuelta`, `cancelada`, `vencida`, `devolucion_tardia`), el horario, los ítems y el motivo.
- **Dado** una reserva en revisión o aprobada a 1 hora o más del retiro (D9), **cuando** mantengo «Mantén para cancelar», **entonces** pasa a `cancelada`; a menos de 1 hora el botón está deshabilitado.
- **Dado** que el admin calificó una devolución mía, **cuando** abro la reserva, **entonces** veo la calificación recibida.
- **Dado** que no tengo reservas, **cuando** abro la vista, **entonces** veo el estado vacío con un mensaje claro.

## HU-07 · Recibir notificaciones en la app y por correo
**Como** estudiante **quiero** enterarme de cada cambio de mi reserva **para** no perder el retiro ni la devolución.
Código: `client/src/components/TopBar.tsx`, `server/index.js` (`createNotification`), `server/services/email.js`, `server/services/plantillasCorreo.js` · Estado: **Completada**

- **Dado** un cambio en mi reserva (enviada, aprobada, rechazada, retirada, devuelta, cancelada, vencida, equipo dañado, bloqueo por devolución tardía), **cuando** ocurre, **entonces** aparece una notificación en la campana con su texto en español e inglés.
- **Dado** una reserva aprobada sin retirar, **cuando** pasan 15 minutos de la hora de retiro (D8), **entonces** recibo el aviso «Aviso de retiro (15 min)».
- **Dado** que tengo notificaciones sin leer, **cuando** pulso «Marcar todas como leídas», **entonces** el contador de la campana vuelve a cero.
- **Dado** que la API tiene configuradas las variables `SMTP_*`, **cuando** se crea mi solicitud o el admin la aprueba, rechaza, registra la devolución o me califica, **entonces** también recibo un correo con la identidad de Reservas USFQ, en el idioma que usaba al reservar, sin que la app espere a que salga.
- **Dado** que faltan las variables `SMTP_*`, **cuando** ocurre cualquiera de esos eventos, **entonces** la acción se completa igual y el aviso queda solo en la campana.

## HU-08 · Ver las solicitudes en revisión
**Como** admin **quiero** ver todas las solicitudes pendientes **para** decidir sin buscarlas.
Código: `client/src/components/AdminDashboard.tsx` (pestaña «Solicitudes») · Estado: **Completada**

- **Dado** que entro como admin, **cuando** abro «Solicitudes», **entonces** veo el contador «Solicitudes en revisión» y una tarjeta por solicitud con código, estado, nombre, estrellas tipo semáforo del usuario, correo copiable, horario, motivo e ítems.
- **Dado** que no hay solicitudes, **cuando** abro la pestaña, **entonces** veo el estado vacío.
- **Dado** que la carga falla, **cuando** abro el panel, **entonces** veo un error con el detalle en el idioma activo.

## HU-09 · Aprobar, rechazar o modificar una solicitud
**Como** admin **quiero** aprobar la reserva completa o ajustarla **para** controlar el préstamo (D3).
Código: `AdminDashboard.tsx`, `server/index.js` (`PATCH /api/admin/reservations/:id/decision`) · Estado: **Completada**

- **Dado** una solicitud en revisión, **cuando** pulso «Aprobar», **entonces** pasa a `aprobada`, el servidor envía el comprobante por correo a los contactos de Seguridad y veo «Reserva aprobada. Se registró el comprobante para N contactos de seguridad.» (D4).
- **Dado** una solicitud, **cuando** pulso «Modificar ítems», cambio cantidades y apruebo, **entonces** se aprueba con las cantidades nuevas.
- **Dado** una solicitud, **cuando** pulso «Rechazar», escribo el motivo y mantengo «Mantén para rechazar», **entonces** pasa a `rechazada` y el estudiante recibe la notificación con el motivo.

## HU-10 · Registrar entregas y devoluciones
**Como** admin **quiero** registrar el retiro y la devolución en el mostrador **para** que el estado de cada préstamo sea real.
Código: `AdminDashboard.tsx` (pestaña «Entregas y devoluciones»), `server/index.js` (`PATCH /api/admin/reservations/:id/status`, tarea programada) · Estado: **Completada**

- **Dado** una reserva `aprobada`, **cuando** pulso «Registrar retiro», **entonces** pasa a `retirada`.
- **Dado** una reserva `retirada` o `devolucion_tardia`, **cuando** pulso «Registrar devolución», **entonces** pasa a `devuelta` y se abre el modal para calificar al usuario (HU-11).
- **Dado** una reserva aprobada cuyo usuario no llegó, **cuando** pulso «Cancelar por incumplimiento» y confirmo, **entonces** pasa a `cancelada` (D9).
- **Dado** una reserva aprobada sin retirar, **cuando** pasan 30 minutos de la hora de retiro, **entonces** la tarea programada (cada minuto) la pasa a `vencida` (D8).
- **Dado** una reserva retirada, **cuando** pasa la hora de devolución, **entonces** pasa a `devolucion_tardia` y el perfil queda bloqueado 14 días para nuevas reservas (D13).
- Solo se aceptan las transiciones `aprobada → retirada`, `retirada | devolucion_tardia → devuelta` y `en_revision | aprobada | retirada → cancelada`; el servidor rechaza las demás.

## HU-11 · Calificar la devolución con estrellas tipo semáforo e historial de incidencias
**Como** admin **quiero** calificar cada devolución y ver el historial del usuario **para** decidir con datos antes de aprobar su próxima reserva.
Código: `RatingModal.tsx`, `EstrellasSemaforo.tsx`, `HistorialCalificaciones.tsx`, `lib/calificaciones.ts`, `supabase/migracion_calificaciones_incidencias.sql` · Estado: **Completada**

- **Dado** el modal «Califica al usuario», **cuando** elijo las estrellas, **entonces** toman el color del semáforo: verde de 4,5 a 5, ámbar de 3,0 a 4,4 y rojo de 1,0 a 2,9.
- **Dado** una nota menor a 5, **cuando** intento guardar, **entonces** debo marcar al menos un ítem afectado y un motivo (entrega tardía, equipo sucio o desordenado, accesorios incompletos, daño físico o mal uso, otro); con «Otro» la observación es obligatoria.
- **Dado** una nota de 5, **cuando** pulso «Guardar calificación», **entonces** se guarda sin pedir incidencia.
- **Dado** un usuario con calificaciones, **cuando** veo su píldora de estrellas (en Solicitudes, Entregas o Usuarios), **entonces** muestra su promedio con el color del semáforo; sin calificaciones, gris con «—».
- **Dado** la píldora, **cuando** la pulso, **entonces** se abre «Registro de calificaciones» con el promedio, el número de calificaciones y cada calificación menor a 5 con fecha, reserva, motivo, ítems afectados y observación.
- **Dado** que soy estudiante, **cuando** uso la app, **entonces** nunca veo el semáforo ni el historial: son exclusivos del admin.

## HU-12 · Gestionar usuarios, profesores y bloqueos
**Como** admin **quiero** crear cuentas y marcar profesores **para** controlar quién reserva qué (D17, D18).
Código: `AdminDashboard.tsx` (pestaña «Usuarios»), `server/index.js` (`/api/admin/users`) · Estado: **Completada**

- **Dado** el formulario «Crear nuevo usuario institucional», **cuando** completo nombre, correo `@usfq.edu.ec` o `@estud.usfq.edu.ec`, contraseña y rol, **entonces** la cuenta se crea sin cerrar mi sesión (lo hace el servidor con la service role) y el usuario recibe un correo de bienvenida que nunca incluye la contraseña.
- **Dado** un correo de otro dominio, **cuando** envío el formulario, **entonces** el servidor lo rechaza.
- **Dado** un usuario, **cuando** activo la nota «Profesor», **entonces** puede reservar espacios.
- **Dado** un usuario, **cuando** lo bloqueo y confirmo, **entonces** queda bloqueado 14 días con motivo manual; puedo desbloquearlo antes.
- **Dado** un usuario, **cuando** cambio su rol entre usuario y admin, **entonces** el cambio se aplica (debe haber al menos dos admins, D18).

## HU-13 · Gestionar el inventario y los espacios
**Como** admin **quiero** cambiar el estado de cada unidad o espacio **para** que el catálogo muestre solo lo que se puede prestar.
Código: `AdminDashboard.tsx` (pestaña «Inventario»), `server/index.js` (`PATCH /api/admin/assets/:id`, `PATCH /api/admin/spaces/:id`) · Estado: **Completada**

- **Dado** la pestaña «Inventario», **cuando** la abro, **entonces** veo los espacios y las unidades físicas con su estado actual.
- **Dado** el buscador, **cuando** escribo nombre, número de serie o estado, **entonces** la lista de unidades se filtra al instante (por bloques, para no trabar la página con cientos de filas).
- **Dado** una unidad, **cuando** elijo un estado (disponible, no disponible, mantenimiento, dañado, extraviado), escribo una nota y pulso «Guardar cambios», **entonces** se guarda y veo «Cambios guardados.» (D14, D15).
- **Dado** una unidad en mantenimiento, dañada o extraviada, **cuando** un estudiante la ve, **entonces** aparece como «No disponible» (S2).

## HU-14 · Exportar reportes en Excel y administrar contactos de Seguridad
**Como** admin **quiero** descargar reportes en Excel **para** cerrar el semestre y dar comprobantes (D20).
Código: `AdminDashboard.tsx` (pestaña «Reportes») · Estado: **Completada**

- **Dado** la pestaña «Reportes», **cuando** pulso «Ítems más rentados (.xlsx)», **entonces** se descarga `Items_Mas_Rentados_USFQ.xlsx` con ítem, tipo, número de reservas y cantidad total (sin rechazadas ni canceladas).
- **Dado** la misma pestaña, **cuando** pulso «Rentado por usuario (.xlsx)», **entonces** se descarga el reporte por estudiante con código, ítems, retiro, devolución, duración, estado y motivo (P4).
- **Dado** una reserva de la lista, **cuando** pulso «Comprobante (.xlsx)», **entonces** se descarga su comprobante.
- **Dado** que abro el panel, **cuando** todavía no exporté nada, **entonces** la librería de Excel (`xlsx`, unos 430 kB) no se descarga: se importa recién al pulsar un botón (carga diferida).
- **Dado** «Contactos de seguridad», **cuando** agrego nombre y correo o mantengo «Mantén para quitar», **entonces** el contacto se agrega o se quita de los destinatarios del comprobante.

## HU-15 · Usar la app en español o inglés, en la compu o en el celular
**Como** usuario **quiero** elegir el idioma y usar la app en cualquier pantalla **para** reservar desde donde esté (D22).
Código: `client/src/i18n/translations.ts`, `TopBar.tsx`, `styles/app.css` · Estado: **Completada**

- **Dado** cualquier pantalla, **cuando** pulso «EN» o «ES», **entonces** toda la interfaz, las categorías que vienen de la base y los mensajes de error cambian de idioma sin recargar.
- **Dado** un celular de 360 px o más, **cuando** uso la app, **entonces** nada se corta ni desborda y cada control mide al menos 44 × 44 px; el carrito se abre como hoja inferior.
- **Dado** que presiono un botón de vidrio blanco, **cuando** lo toco, **entonces** responde con el rojo USFQ de presión.

## HU-16 · Rendimiento adaptativo de los efectos visuales
**Como** usuario de un equipo modesto **quiero** que la app siga fluida **para** reservar sin esperas aunque tenga fondo animado y vidrio.
Código: `client/src/lib/calidad.ts`, `FondoShaderUSFQ.tsx`, `FondoDinamico.tsx`, `BotonVidrio.tsx` · Estado: **Completada**

- **Dado** un equipo potente, **cuando** abro la app, **entonces** corre en calidad `alta` (fondo ShaderGradient, partículas y vidrio Liquid Glass en vivo).
- **Dado** que la mediana de FPS de la sonda inicial baja de 50, o que 3 de los últimos 4 segundos bajan de 45 (54 en `media`), **cuando** sucede, **entonces** la calidad baja un nivel (`alta` → `media` → `ahorro`) y nunca vuelve a subir sola; el nivel medido se recuerda 3 días.
- **Dado** `prefers-reduced-motion` o la calidad `ahorro`, **cuando** abro la app, **entonces** no se carga three.js, el fondo es estático en CSS con la misma paleta y el vidrio es estático.
- **Dado** `?calidad=alta|media|ahorro` en la URL, **cuando** abro la app, **entonces** se fija ese nivel; `?calidad=auto` vuelve al automático.
