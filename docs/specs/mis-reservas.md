# Spec — Mis reservas y notificaciones (`MyReservationsView`, `TopBar`)

**Archivos:** `client/src/components/MyReservationsView.tsx`, `StatusPill.tsx`, `ReceivedRating.tsx`, `HoldButton.tsx`, `TopBar.tsx`
**Historias:** HU-06, HU-07 · **PRD:** D8, D9, D21, S4, S9

## Mis reservas
- Lee `reservations` con sus `reservation_items` del usuario actual (RLS), de la más reciente a la más antigua.
- Cada tarjeta muestra el código copiable (`CopyButton`), la pastilla de estado (`StatusPill`, 8 estados de S4), el retiro y la devolución en formato de Quito (`lib/dateFormat.ts`), los ítems y el motivo.
- **Cancelación (D9):** se puede si el estado es `en_revision` o `aprobada` y faltan al menos 60 min para el retiro (`canCancelByTime`). Se confirma manteniendo «Mantén para cancelar» (`BotonMantener`) y llama a `PATCH /api/reservations/:id/cancel`.
- Si el admin calificó la devolución, se muestra la calificación recibida (`ReceivedRating`). El estudiante no ve el semáforo ni el historial de incidencias.

## Notificaciones
- La campana de `TopBar` lee `notifications` del usuario, con contador de no leídas.
- Marcar como leída: `PATCH /api/notifications/:id/read`; todas: `PATCH /api/notifications/read-all`.
- Tipos creados por el servidor: `reservation_submitted`, `reservation_approved`, `reservation_rejected`, `reservation_cancelled`, `reservation_cancelled_by_user`, `reservation_expired`, `reservation_picked_up`, `reservation_returned`, `pickup_warning_15m`, `late_return_block`, `equipment_damaged`.
- **Correo:** con `createNotification({ …, correo })` el servidor envía también un correo en segundo plano y marca `email_sent = true` si sale. Usa plantillas propias para la solicitud recibida, aprobada, rechazada y devuelta, y un aviso genérico para `pickup_warning_15m`, `reservation_expired`, `late_return_block`, `equipment_damaged` y la cancelación por el admin. Ver [api-supabase.md](api-supabase.md#correo).

## Estados
| Estado | Qué ve el usuario |
|---|---|
| Cargando | Esqueleto de tarjetas |
| Vacío | `myReservationsEmpty` con acceso al catálogo |
| Error | Banner con el mensaje en el idioma activo |
| Éxito | Lista; tras cancelar, la tarjeta cambia a `cancelada` sin recargar |
