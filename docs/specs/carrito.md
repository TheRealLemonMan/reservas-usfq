# Spec — Carrito y solicitud (`CartPanel`)

**Archivos:** `client/src/components/CartPanel.tsx`, `ScheduleFields.tsx`, `StudentDashboard.tsx` (validación y disponibilidad), `liquid-glass/glass-slide-to-confirm.tsx`
**Historias:** HU-04, HU-05 · **PRD:** D1, D2, D3, D4, D5, D6, D7, D11

## Estructura
1. **Fecha y horario** (arriba): fecha y hora de retiro, fecha y hora de devolución, duración `menos_de_un_mes` o `durante_el_semestre` (control segmentado) y nota del motivo opcional (D5).
2. **Ítems seleccionados** (debajo): cada fila con nombre, unidad o cantidad y «Quitar» siempre a la derecha (grid de dos columnas).
3. **Disponibilidad:** una sola ranura de estado («Consultando…», «Todo está disponible», conflictos).
4. **Confirmación:** «Desliza para confirmar reserva».

En escritorio el carrito es un panel lateral; en menos de 640 px es una hoja inferior que cierra con Escape o tocando fuera.

## Validación en el cliente (`scheduleValidation`)
| Regla | Mensaje (`translations.ts`) |
|---|---|
| Lunes a viernes, 8:00–17:20, hora de Quito (D6) | `scheduleInvalidWeekend` |
| Retiro no anterior a ahora (1 min de margen) | `scheduleInvalidPast` |
| Devolución posterior al retiro | `scheduleInvalidOrder` |
| «Menos de un mes» de 31 días como máximo | `scheduleInvalidMonth` |

## Disponibilidad y envío
- Con el horario válido: `GET /api/availability?pickup_at=…&return_at=…`. El servidor aplica 30 min de separación (D7, `BUFFER_MS`) y devuelve los ítems en conflicto, que se marcan en rojo.
- El deslizador solo se habilita si el horario es válido y no hay conflictos.
- Al confirmar: `POST /api/reservations/validate` (el servidor revalida horario, separación, bloqueo y permiso de espacios). Después se insertan `reservations` (estado `en_revision`) y `reservation_items`, y se llama a `POST /api/reservations/:id/submitted` para crear la notificación.
- Éxito: «Tu orden está siendo procesada, espera la aprobación» con el código `R-#####` (D4); el carrito se vacía.

## Expiración (D11)
- El carrito se guarda con su hora de creación. `cartExpiryInfo` muestra «Tu carrito caduca en…» y vacía el carrito a la hora (`ONE_HOUR_MS`).
- Sin límite de ítems ni de reservas por usuario (D1, D12).
