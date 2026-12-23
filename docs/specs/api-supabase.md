# Spec — API Express y Supabase

**Archivos:** `server/index.js`, `supabase/schema.sql`, `supabase/migracion_calificaciones_incidencias.sql`, `supabase/seed.example.sql`, `client/src/lib/api.js`, `client/src/lib/supabase.js`
**Historias:** todas · **PRD:** reglas 1–27, D6–D8, D13, D17, D18

## Despliegue
| Pieza | Dónde | Variables (ver `.env.example`) |
|---|---|---|
| Frontend (Vite, estático) | Render: <https://reservas-usfq.onrender.com/> | `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`, `VITE_API_URL` |
| API (Express) | Render: `reservas-usfq-api.onrender.com` | `PORT`, `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `CLIENT_URL`; opcionales `APP_URL`, `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `EMAIL_FROM` |
| Base de datos y Auth | Supabase (instancia privada) | — |

La service role key solo existe en el servidor. El cliente usa la anon key, con RLS.

## Cliente
- `lib/supabase.js` crea el cliente con sesión persistente.
- `lib/api.js` (`apiRequest`) llama a `VITE_API_URL` con `Authorization: Bearer <JWT de Supabase>` y convierte los errores en `ApiError` con `message` y `messageEn`.

## Endpoints
| Método y ruta | Rol | Qué hace |
|---|---|---|
| `GET /api/health` | público | Estado del servicio; `email: true/false` indica si el SMTP está configurado (sin revelar valores) |
| `GET /api/me` | usuario | Perfil actual |
| `GET /api/availability` | usuario | Conflictos para un horario, con 30 min de separación |
| `POST /api/reservations/validate` | usuario | Revalida horario (L–V 8:00–17:20, Quito), separación, bloqueo y permiso de espacios |
| `POST /api/reservations/:id/submitted` | usuario | Notifica la solicitud enviada y envía el correo; recibe `{ idioma: 'es' \| 'en' }` y lo guarda en `user_metadata.idioma` |
| `PATCH /api/reservations/:id/cancel` | usuario | Cancela hasta 1 h antes del retiro |
| `GET/POST /api/ratings` | usuario / admin | Lee y guarda calificaciones |
| `PATCH /api/notifications/:id/read`, `/read-all` | usuario | Marca notificaciones como leídas |
| `GET/POST /api/admin/users`, `PATCH /api/admin/users/:id` | admin | Usuarios, roles, nota «Profesor», bloqueos |
| `GET /api/admin/reservations` | admin | Todas las reservas |
| `PATCH /api/admin/reservations/:id/decision` | admin | Aprobar (con cantidades) o rechazar con motivo |
| `PATCH /api/admin/reservations/:id/status` | admin | Retiro, devolución, cancelación (transiciones permitidas) |
| `PATCH /api/admin/assets/:id`, `/api/admin/spaces/:id` | admin | Estado y nota |
| `GET/POST/DELETE /api/admin/security-contacts` | admin | Contactos de Seguridad |

## Constantes del servidor
`QUITO_TZ = 'America/Guayaquil'` · horario 8:00–17:20 L–V · `BUFFER_MS` = 30 min · aviso 15 min y vencimiento 30 min sin retiro · `LATE_BLOCK_DAYS` = 14 · `ALLOWED_EMAIL_REGEX` = `@(estud.)?usfq.edu.ec` · `VALID_ITEM_TYPES` = `asset`, `stock`, `kit`, `space`.

## Tarea programada
`node-cron`, cada minuto: aviso `pickup_warning_15m`, paso a `vencida` a los 30 min sin retiro, paso a `devolucion_tardia` al vencer la devolución y bloqueo de 14 días con notificación `late_return_block`.

## Correo
- `server/services/email.js`: `nodemailer` con SMTP genérico. TLS directo en 465 y 2465, STARTTLS obligatorio en los demás (587, 2525). Sin las 5 variables `SMTP_*`, `enviarCorreo` devuelve `{ omitido: true }` y avisa una vez en consola. Nunca lanza.
- `server/services/plantillasCorreo.js`: bienvenida, solicitud recibida, cambio de estado (aprobada, rechazada, devuelta, calificada), aviso genérico, comprobante a Seguridad y recordatorio de mantenimiento. HTML responsivo más texto plano, ES/EN, paleta USFQ en línea y escape de todo dato del usuario.
- `programarCorreo` y `enviarComprobanteSeguridad` (en `index.js`) corren con `setImmediate`, después de responder.
- Tarea `0 8 1 * *` (Quito): recordatorio de `assets` en `mantenimiento` a los admins activos.
- Pruebas: `cd server && npm test` (`server/test/`), en seco, con un transporte que captura los mensajes y un Supabase en memoria.

## Base de datos
- **Catálogo:** `categories`, `products`, `assets`, `stock_items`, `product_images`, `kits`, `kit_items` y las vistas `v_catalogo` y `v_kits`. Datos reales solo en la instancia privada; en local, `seed.example.sql`.
- **Operación (`schema.sql`):** `profiles`, `spaces`, `reservations`, `reservation_items`, `notifications`, `ratings`, `security_contacts`, con RLS.
- **Migración:** `migracion_calificaciones_incidencias.sql` agrega motivo, ítems afectados y observación a `ratings`.
- **Orden de instalación:** `seed.example.sql` → `schema.sql` → migraciones.
