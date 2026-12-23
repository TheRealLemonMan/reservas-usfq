# Registro de la visita del cliente — 2 de diciembre de 2026

**Proyecto:** Reservas USFQ (Bodega COCOA, Colegio de Comunicación y Artes Contemporáneas, USFQ)
**Equipo:** Andrés Merino, Mateo Gordon, Pablo Vargas
**Cliente:** área administrativa de la facultad: Santiago (administrador de la bodega) y su jefe, Luis Daniel
**Formato:** visita en clase, preguntas y respuestas sobre el flujo de reserva, las reglas y las restricciones
**Resultado:** 22 decisiones del cliente (`D1`–`D22`), registradas en la [sección 6 del PRD](prd/prd.md#6-decisiones-del-cliente). Lo que el cliente no definió quedó como supuesto (`S1`–`S14`) o pregunta abierta (`P1`–`P9`) en la sección 7.

## Estado de cada pedido

**Resuelto** = implementado y desplegado en <https://reservas-usfq.onrender.com/>, con el commit que lo introdujo.
**Justificado** = implementado en parte o no implementado, con la razón. Lo pendiente está en el [registro de deuda técnica](deuda-tecnica.md).

| N.º | Pedido del cliente | Estado | Evidencia o razón |
|---|---|---|---|
| D1 | Reserva tipo Amazon: varios ítems en una sola reserva y carrito sin límite | Resuelto | `f3a9251` (carrito y solicitud), `20ea130` (carrito deslizable) · HU-04, HU-05 |
| D2 | Pocos pasos y fechas claras. Revisada el mismo 2-dic: catálogo primero, detalle del ítem y horario obligatorio dentro del carrito | Resuelto | `b377a98` (catálogo libre con horario en el carrito), `3bb2618` (fecha y hora arriba del carrito) · HU-02, HU-04 |
| D3 | Aprobación manual; el admin aprueba la reserva completa y puede quitar ítems o cambiar cantidades | Resuelto | `f3a9251`, `2941d36` (ajustar cantidades del carrito en admin) · HU-09 |
| D4 | Mensaje «tu orden está siendo procesada» y comprobante digital a Seguridad al aprobar | Resuelto | Mensaje y comprobante en Excel (`1eed0dc`, `f3a9251`). Envío por correo a cada contacto de Seguridad al aprobar: `server/services/email.js` (commit «feat(server): implementar envio real de correos SMTP…», 22-dic). En producción requiere las variables `SMTP_*` en Render (DT-03) |
| D5 | Dos duraciones (menos de un mes, durante el semestre) y nota del motivo sin exigir razón | Resuelto | `f3a9251`, `d661aa6` · HU-04 |
| D6 | Lunes a viernes de 8:00 a 17:20; excepciones por equipo | Justificado (parcial) | El horario se valida en cliente y servidor (`1eed0dc`). Las excepciones existen para espacios (`spaces.custom_schedule`), pero sin pantalla para configurarlas: el cliente no dijo qué equipos ni qué horarios (P3). Deuda DT-06 |
| D7 | 30 minutos de separación entre reservas | Resuelto | `1eed0dc` (`BUFFER_MS`, validación en `/api/reservations/validate` y `/api/availability`) · HU-04 |
| D8 | Aviso a los 15 min de retraso en el retiro y cancelación a los 30 | Resuelto | `1eed0dc` (tarea programada cada minuto: aviso `pickup_warning_15m` y estado `vencida`) · HU-10 |
| D9 | El estudiante cancela hasta 1 h antes; el admin cancela a quien no llega | Resuelto | `f3a9251` (Mis reservas, «Mantén para cancelar»), «Cancelar por incumplimiento» en Entregas · HU-06, HU-10 |
| D10 | Sin renovación de reservas | Resuelto | No se implementa, por decisión del cliente (PRD §5) |
| D11 | Los ítems del carrito se eliminan a la hora | Resuelto | `f3a9251` (expiración de 1 h y aviso «Tu carrito caduca en…») · HU-04 |
| D12 | Sin límite de reservas por usuario | Resuelto | `1eed0dc` (el servidor no limita reservas por usuario) |
| D13 | Devolución tardía o incumplimiento: bloqueo automático de 2 semanas; el admin puede bloquear | Resuelto | `1eed0dc` (`devolucion_tardia` + 14 días), bloqueo manual en Usuarios · HU-12 |
| D14 | Cinco estados de ítem; tres solo visibles para el admin | Resuelto | `f3a9251` (inventario admin; el estudiante ve «No disponible») · HU-13 |
| D15 | El ítem en mantenimiento muestra una nota; recordatorios mensuales al admin | Resuelto | La nota se guarda y se muestra (`f680104`, `f3a9251`). Recordatorio por correo a los admins el día 1 de cada mes, 08:00 de Quito (commit de correos SMTP, 22-dic; requiere `SMTP_*`) |
| D16 | Elección del número de dispositivo en ítems numerados (Oculus); fotos generales | Resuelto | `b377a98` (detalle del ítem con unidades) · HU-03 |
| D17 | Laboratorios = espacios, solo para profesores; computadores = ítems; profesor y estudiante con el mismo perfil y nota del admin | Resuelto | `f3a9251` (pestaña de espacios bloqueada sin la nota «Profesor»; validación en el servidor) · HU-02, HU-12 |
| D18 | El admin crea los perfiles, modifica el catálogo y controla la disponibilidad; al menos dos admins | Justificado (parcial) | Creación de usuarios, roles y disponibilidad: sí (`f3a9251`). La edición del catálogo se limita a estado y nota de mantenimiento: el alta de productos se hace sobre el inventario privado de Supabase. Deuda DT-02 |
| D19 | Calificación dentro del MVP; chatbot fuera | Resuelto | `d1192af`, `04c12b8`, `bc72ea6` (semáforo e historial de incidencias) · HU-11 |
| D20 | Reporte por reserva y reportes de fin de semestre en Excel | Resuelto | `f3a9251` (comprobante, ítems más rentados y rentado por usuario en .xlsx), `42437d4` (librería de Excel con carga diferida) · HU-14 |
| D21 | Notificaciones al estudiante, también de devolución y de equipo dañado | Resuelto | 11 tipos en la campana y, por correo, solicitud, aprobada, rechazada, devuelta, calificación, cancelada, 15 min, vencida, bloqueo y equipo dañado (commit de correos SMTP, 22-dic; requiere `SMTP_*`) |
| D22 | Responsive, español e inglés, React y manual de marca de la universidad | Resuelto | `f3a9251` (React), `602f65d` (inglés completo), `28385c1` (logos oficiales de Bodega COCOA), `DESIGN.md` · HU-15 |

**Resumen:** 20 resueltos y 2 justificados (D6, D18). Los dos pendientes dependen de datos del cliente: excepciones de horario y catálogo completo. D4, D15 y D21 pasaron a resueltos el 22 de diciembre con el envío de correos. En producción ese envío empieza cuando se configuran las variables `SMTP_*` en Render.

## Cambio de flujo acordado el mismo día (D2)

La primera propuesta pedía la fecha antes de ver los productos, como en Airbnb. El mismo 2 de diciembre el equipo la revisó: el estudiante entra directo al catálogo, abre el detalle para elegir unidad o cantidad y elige fecha, hora y duración dentro del carrito. Con el horario válido se consulta la disponibilidad y solo entonces se habilita la confirmación (commit `b377a98`, PRD regla 1 y D2).

## Preguntas que siguen abiertas

Las preguntas `P1`–`P9` del PRD (antelación máxima, presupuesto de hosting y correo, excepciones de horario, campos del Excel, fotos del inventario, a quién avisar un daño, duración del bloqueo manual, profesores y equipos, estados de reserva) siguen sin respuesta del cliente. Mientras tanto se aplica el supuesto anotado junto a cada una.
