# Registro de deuda técnica — Reservas USFQ

**Actualizado:** 22 de diciembre de 2026 · **Versión:** Final / Producción (<https://reservas-usfq.onrender.com/>)

**Prioridad:**
- **Alta:** afecta la operación o la seguridad.
- **Media:** afecta una decisión del cliente o la calidad del código.
- **Baja:** mejora o limpieza.

Cada ítem indica su origen (`D#` del PRD o hallazgo técnico) y cómo mitigarlo.

## Resumen

| ID | Deuda | Prioridad | Origen | Estado |
|---|---|---|---|---|
| DT-01 | 7 errores de lint previos (reglas de React Hooks) | Media | ESLint | **Resuelto** |
| DT-02 | Carga completa del catálogo real y alta de productos desde la app | Alta | D18, P5 | Abierta |
| DT-03 | Sin envío real de correos (comprobante, avisos, recordatorios) | Alta | D4, D15, D21, P2 | **Resuelto** (activo en producción) |
| DT-04 | Migración de calificaciones aplicada a mano | Media | `migracion_calificaciones_incidencias.sql` | Mitigada |
| DT-05 | `xlsx@0.18.5` con vulnerabilidades conocidas | Media | `npm audit` | Abierta |
| DT-06 | Sin pantalla para las excepciones de horario por equipo | Media | D6, P3 | Abierta |
| DT-07 | El seed anterior sigue en el historial de git | Alta | Revisión del repositorio | Mitigada en parte |
| DT-08 | Sin pruebas automatizadas en el cliente | Media | Revisión del repositorio | Mitigada en parte |
| DT-09 | Las fotos de `propuesta-tienda` solo funcionan en copias locales | Baja | `docs/diseno/propuesta-tienda` | Mitigada |
| DT-10 | Literal de color centinela en `lib/tokens.ts` | Baja | Migración de colores a tokens | Aceptada |

---

## DT-01 · 7 errores de lint previos — Resuelto
**Estado:** resuelto el 22 de diciembre de 2026. `npm run lint` en `client/` termina con 0 errores y 0 avisos.

| Antes | Después |
|---|---|
| Los cargadores iniciales (`loadMe`, `loadAll`, `loadCatalog`, `loadMyReservations`) cambiaban estado al empezar, dentro del efecto de montaje | Ya no tocan el estado antes de su primer `await` (el estado inicial ya es «cargando») y se inician desde una promesa |
| El efecto de disponibilidad limpiaba `availability` y `loadingAvail` cuando el horario dejaba de ser válido | La respuesta se guarda junto al horario que la pidió; `availability` y `loadingAvail` se derivan al renderizar |
| `Date.now()` durante el render en el carrito y en Mis reservas | La hora vive en estado (`nowMs`, `ahora`) y se actualiza con un intervalo; el manejador de «Agregar al carrito» usa `marcaDeTiempo()` |

Se verificó en el navegador (sin enviar reservas): el catálogo carga, Mis reservas muestra su lista, la disponibilidad se consulta al elegir un horario válido y desaparece con uno inválido sin pedir de nuevo.

Registro original: `npx eslint .` en `client/` reportaba 7 errores de `eslint-plugin-react-hooks`. Ninguno rompe el build (`npm run build` termina con código 0) ni la app en producción:

| Archivo y línea | Regla |
|---|---|
| `App.tsx:93` | `setState` síncrono dentro de un efecto |
| `AdminDashboard.tsx:204` | `setState` síncrono dentro de un efecto |
| `StudentDashboard.tsx:339` | `setState` síncrono dentro de un efecto |
| `StudentDashboard.tsx:375` | `setState` síncrono dentro de un efecto |
| `MyReservationsView.tsx:86` | Función impura (`Date.now()`) durante el render |
| `StudentDashboard.tsx:359` | Función impura (`Date.now()`) durante el render |
| `StudentDashboard.tsx:497` | Función impura (`Date.now()`) durante el render |

**Pendiente menor:** agregar `npm run lint` como paso obligatorio de CI (por ahora es un paso manual antes de entregar, ver [AGENTS.md](../AGENTS.md)).

## DT-02 · Carga completa del catálogo real y alta de productos
- **Confidencialidad:** el catálogo real de Bodega COCOA (modelos, números de serie, costos y fotos) vive solo en la instancia privada de Supabase y no está en el repositorio.
- **Desarrollo local:** se usa `supabase/seed.example.sql`, con 9 productos ficticios.
- **Lo cargado:** en la instancia privada está la primera tanda que entregó el cliente (44 productos, más kits). El inventario completo de la bodega es mayor y falta cargarlo.
- **Lo que falta en la app (D18):** el admin solo edita el estado y la nota de cada unidad. Crear, editar o retirar productos y subir fotos se hace hoy directamente en Supabase.

**Mitigación:**
1. Pedir al cliente el inventario completo en Excel con las columnas acordadas (P4, P5).
2. Importarlo con un script que lea el archivo local (nombres `*.privado.*`, ignorados por git) y escriba con la service role.
3. Agregar una pantalla de productos (CRUD y fotos en Supabase Storage) en la pestaña Inventario.

## DT-03 · Envío real de correos — Resuelto
**Estado:** resuelto el 22 de diciembre de 2026 (`e8114ff`) y activo en producción: las variables `SMTP_*` están configuradas en Render y `https://reservas-usfq-api.onrender.com/api/health` responde `"email": true`. Si alguna vez faltan, la app sigue funcionando: notificaciones solo en la campanita y un aviso en el log del servidor (ver el [README](../README.md#correo-electrónico)).

**Qué se implementó:**
- `server/services/email.js`: envío por SMTP genérico con `nodemailer` (Gmail con contraseña de aplicación, Brevo, Resend SMTP o SMTP institucional), usando solo `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS` y `EMAIL_FROM`. Si falta alguna, omite el envío con un aviso y nunca devuelve error 500.
- `server/services/plantillasCorreo.js`: plantillas HTML responsivas con texto plano, en la paleta USFQ, en español o inglés. Todo dato del usuario se escapa.
- Los envíos corren en segundo plano: la respuesta HTTP no espera al correo. Cuando el correo sale, la notificación queda con `email_sent = true`.

| Evento | Destinatario | Ruta o tarea |
|---|---|---|
| Cuenta creada por el admin (bienvenida, sin la contraseña) | Usuario nuevo | `POST /api/admin/users` |
| Solicitud recibida (código, horario, equipos, campanita) | Estudiante | `POST /api/reservations/:id/submitted` |
| Aprobada / Rechazada (con motivo) | Estudiante | `PATCH /api/admin/reservations/:id/decision` |
| Comprobante de la reserva aprobada (D4) | Contactos de Seguridad | `PATCH /api/admin/reservations/:id/decision` |
| Devuelta / Cancelada por el admin | Estudiante | `PATCH /api/admin/reservations/:id/status` |
| Calificación (con motivo, ítems afectados y observación si es menor a 5) | Estudiante | `POST /api/ratings` |
| Aviso de 15 min, vencida, bloqueo por devolución tardía, equipo dañado (D8, D13, D21) | Estudiante | Tarea programada y `PATCH /api/admin/assets/:id` |
| Recordatorio mensual de equipos en mantenimiento (D15) | Admins | Tarea del día 1 de cada mes, 08:00 de Quito |

**Idioma:** el cliente envía su idioma activo al crear la solicitud y el servidor lo guarda en `user_metadata.idioma` de Supabase Auth, sin cambiar el esquema. Los correos siguientes salen en ese idioma; sin dato, en español. El comprobante a Seguridad y el recordatorio a los admins van siempre en español.

**Pruebas:** `cd server && npm test` corre 19 pruebas en seco, sin red ni correos reales: plantillas, escape de HTML, omisión sin SMTP, fallos del proveedor y las rutas reales con un Supabase en memoria.

**Fuera de este cambio:** el restablecimiento de contraseña lo envía Supabase Auth, no este servidor. Para que salga desde el mismo remitente hay que configurar SMTP propio en Supabase (ver el [README](../README.md#correo-electrónico)).

## DT-04 · Migración de calificaciones aplicada a mano
`supabase/migracion_calificaciones_incidencias.sql` (motivo, ítems afectados y observación en `ratings`) se ejecutó a mano en el editor SQL de Supabase. Ya está aplicada en producción, pero no hay un registro de migraciones versionado.

**Mitigación:** adoptar la CLI de Supabase (`supabase/migrations/` con marca de tiempo) y documentar el orden: `seed.example.sql` → `schema.sql` → migraciones.

## DT-05 · `xlsx@0.18.5` con vulnerabilidades
La versión de SheetJS en npm está congelada en 0.18.5 y tiene avisos conocidos (contaminación de prototipo y ReDoS al **leer** archivos). La app solo **escribe** Excel con datos propios, así que el riesgo práctico es bajo. Además se carga de forma diferida, solo en el panel admin.

**Mitigación:** instalar la versión mantenida desde el CDN oficial de SheetJS (`https://cdn.sheetjs.com/`) o cambiar a `exceljs`.

## DT-06 · Excepciones de horario por equipo (D6)
- **Lo que existe:** el horario general (L–V, 8:00–17:20, Quito) se valida en el cliente y en el servidor. La columna `spaces.custom_schedule` permite excepciones para espacios.
- **Lo que falta:** no hay pantalla para configurarlas, ni excepciones para equipos. El cliente no definió qué equipos ni qué horarios (P3).

**Mitigación:**
1. Cuando el cliente responda P3, agregar `custom_schedule` a `products` o `assets`.
2. Hacer que `/api/availability` y `/api/reservations/validate` lo lean.
3. Exponer un editor en la pestaña Inventario.

## DT-07 · El seed anterior sigue en el historial de git
- Hasta el 22 de diciembre de 2026 el repositorio incluía `supabase/seed-profesor/` con el catálogo real: números de serie, costos, fotos y la URL del proyecto de Supabase. Ya se quitó del seguimiento, se agregó a `.gitignore` y se reemplazó por `seed.example.sql`.
- Sigue visible en los commits anteriores. No había claves: la service role key y los `.env` nunca se subieron.

**Mitigación:**
1. Decidir en equipo si reescribir el historial con `git filter-repo --path supabase/seed-profesor --invert-paths` y forzar el push. Eso cambia los hashes citados en `registro-visita.md` y obliga a cada integrante a volver a clonar.
2. Por ahora, mantener el repositorio con acceso limitado.

## DT-08 · Sin pruebas automatizadas en el cliente
**Avance:** el servidor ya tiene pruebas (`cd server && npm test`, 19 pruebas del correo y de sus rutas, en seco). El cliente sigue sin pruebas unitarias ni de extremo a extremo. Las reglas críticas se verificaron a mano y con scripts temporales de Playwright: horario, separación de 30 min, transiciones de estado y expiración del carrito.

**Mitigación:**
- Vitest para `scheduleValidation`, `lib/calificaciones.ts` y `lib/dateFormat.ts`.
- Extender las pruebas del servidor (`server/test/`, mismo Supabase en memoria) a `ALLOWED_STATUS_TRANSITIONS`, `BUFFER_MS` y el horario.
- Un flujo de Playwright (login → carrito → solicitud) contra una base de prueba.

## DT-09 · Fotos de `propuesta-tienda`
`docs/diseno/propuesta-tienda/index.html` carga las fotos desde `supabase/seed-profesor/fotos`, que ya no está en el repositorio.

**Mitigado (22 de diciembre de 2026):** si una foto no existe, la maqueta la cambia por un ícono neutro (`.foto-ausente`). En una copia sin las fotos no queda ninguna imagen rota, verificado en el navegador.

**Pendiente opcional:** reemplazar las rutas por imágenes de ejemplo libres de derechos, o por la URL pública de Supabase Storage una vez que exista el bucket de fotos.

## DT-10 · Centinela de color en `lib/tokens.ts`
`const centinela = '#010203'` es el único literal de color fuera de `tokens.css`. No es un color de la interfaz: es una sonda que detecta si el canvas pudo interpretar un valor de token. Se acepta como excepción documentada en [`docs/specs/sistema-diseno.md`](specs/sistema-diseno.md).

**Mitigación:** ninguna necesaria. Si se quisiera eliminar, leerlo de un token `--centinela-lectura`.

---

## Mejoras futuras (fuera del MVP)
- Antelación máxima configurable para reservar (P1).
- Duración configurable del bloqueo manual (P7).
- Aviso de daño al responsable que el cliente defina (P6).
- Panel de métricas de uso por semestre dentro de la app, además del Excel.
- Si la API sigue en un plan gratuito de Render, pasar a uno pago para evitar el arranque en frío tras inactividad.
- Renovación de reservas y chatbot: excluidos por decisión del cliente (D10, D19); se revisarán solo si el cliente lo pide.
