# Spec — Panel de administración (`AdminDashboard`)

**Archivos:** `client/src/components/AdminDashboard.tsx`, `RatingModal.tsx`, `EstrellasSemaforo.tsx`, `HistorialCalificaciones.tsx`, `Dialogo.tsx`, `HoldButton.tsx`, `lib/calificaciones.ts`
**Historias:** HU-08 a HU-14 · **PRD:** D3, D4, D8, D9, D13–D15, D17–D20

## Pestañas
| Pestaña (`tab`) | Función | Endpoints |
|---|---|---|
| `inbox` · Solicitudes | Reservas `en_revision`: aprobar, modificar cantidades y aprobar, rechazar con motivo (mantener para rechazar) | `GET /api/admin/reservations`, `PATCH /api/admin/reservations/:id/decision` |
| `deliveries` · Entregas y devoluciones | Registrar retiro, registrar devolución (abre `RatingModal`), cancelar por incumplimiento | `PATCH /api/admin/reservations/:id/status` |
| `inventory` · Inventario | Estado y nota de cada unidad (`assets`) y espacio; buscador por bloques | `PATCH /api/admin/assets/:id`, `PATCH /api/admin/spaces/:id` |
| `users` · Usuarios | Crear usuario institucional, rol usuario/admin, nota «Profesor», bloquear 14 días o desbloquear | `GET/POST /api/admin/users`, `PATCH /api/admin/users/:id` |
| `reports` · Reportes | Excel de ítems más rentados, rentado por usuario y comprobante por reserva; contactos de Seguridad | `GET/POST /api/admin/security-contacts`, `DELETE /api/admin/security-contacts/:id` |

## Reglas
- **Aprobación (D3, D4):** se aprueba la reserva completa. Al aprobar, el servidor envía por correo el comprobante a cada contacto de Seguridad activo (en segundo plano) y el panel muestra «Se registró el comprobante para N contactos».
- **Correos al usuario:** bienvenida al crear la cuenta; aprobada, rechazada (con motivo), devuelta, cancelada y calificación (con motivo, ítems afectados y observación si es menor a 5). Recordatorio mensual de equipos en mantenimiento a los admins (D15).
- **Transiciones (`ALLOWED_STATUS_TRANSITIONS`):** `aprobada → retirada`; `retirada | devolucion_tardia → devuelta`; `en_revision | aprobada | retirada → cancelada`. El servidor rechaza cualquier otra.
- **Tarea programada (cada minuto, `node-cron`):** aviso a los 15 min sin retiro, `vencida` a los 30 (D8) y `devolucion_tardia` con bloqueo de 14 días (D13).

## Calificaciones (semáforo)
- `RatingModal`: de 1 a 5 estrellas. Con una nota menor a 5 son obligatorios al menos un ítem afectado y un motivo; con «Otro», la observación. Se guarda con `POST /api/ratings` en `ratings` (columnas de `supabase/migracion_calificaciones_incidencias.sql`).
- `lib/calificaciones.ts`: verde de 4,5 a 5, ámbar de 3,0 a 4,4, rojo por debajo de 3; gris con «—» sin calificaciones.
- `EstrellasSemaforo` muestra la píldora con el promedio; al pulsarla se abre `HistorialCalificaciones` con las calificaciones menores a 5 (fecha, reserva, motivo, ítems, observación). Solo para el admin.

## Reportes
- La librería `xlsx` se carga con `import('xlsx')` solo al pulsar un botón de exportación.
- Los reportes excluyen las reservas rechazadas y canceladas.

## Estados
Cada pestaña tiene esqueleto de carga, estado vacío, banner de error y confirmación de éxito («Cambios guardados.», «Reserva aprobada…»). Las acciones destructivas usan `BotonMantener` o `Dialogo` de confirmación.
