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
| DT-01 | 7 errores de lint previos (reglas de React Hooks) | Media | ESLint | Abierta |
| DT-02 | Carga completa del catálogo real y alta de productos desde la app | Alta | D18, P5 | Abierta |
| DT-03 | Sin envío real de correos (comprobante, avisos, recordatorios) | Alta | D4, D15, D21, P2 | Abierta |
| DT-04 | Migración de calificaciones aplicada a mano | Media | `migracion_calificaciones_incidencias.sql` | Mitigada |
| DT-05 | `xlsx@0.18.5` con vulnerabilidades conocidas | Media | `npm audit` | Abierta |
| DT-06 | Sin pantalla para las excepciones de horario por equipo | Media | D6, P3 | Abierta |
| DT-07 | El seed anterior sigue en el historial de git | Alta | Revisión del repositorio | Mitigada en parte |
| DT-08 | Sin pruebas automatizadas | Media | Revisión del repositorio | Abierta |
| DT-09 | Las fotos de `propuesta-tienda` solo funcionan en copias locales | Baja | `docs/diseno/propuesta-tienda` | Abierta |
| DT-10 | Literal de color centinela en `lib/tokens.ts` | Baja | Migración de colores a tokens | Aceptada |

---

## DT-01 · 7 errores de lint previos
`npx eslint .` en `client/` reporta 7 errores de `eslint-plugin-react-hooks`. Ninguno rompe el build (`npm run build` termina con código 0) ni la app en producción:

| Archivo y línea | Regla |
|---|---|
| `App.tsx:93` | `setState` síncrono dentro de un efecto |
| `AdminDashboard.tsx:204` | `setState` síncrono dentro de un efecto |
| `StudentDashboard.tsx:339` | `setState` síncrono dentro de un efecto |
| `StudentDashboard.tsx:375` | `setState` síncrono dentro de un efecto |
| `MyReservationsView.tsx:86` | Función impura (`Date.now()`) durante el render |
| `StudentDashboard.tsx:359` | Función impura (`Date.now()`) durante el render |
| `StudentDashboard.tsx:497` | Función impura (`Date.now()`) durante el render |

**Mitigación:**
- Para los `setState`: derivar el estado durante el render o moverlo al callback del evento que lo causa.
- Para `Date.now()`: leer la hora en un estado `ahora` que se actualice con un intervalo (el carrito y la cancelación ya se recalculan por minuto).
- Agregar `npm run lint` como paso obligatorio antes del build en CI.

## DT-02 · Carga completa del catálogo real y alta de productos
- **Confidencialidad:** el catálogo real de Bodega COCOA (modelos, números de serie, costos y fotos) vive solo en la instancia privada de Supabase y no está en el repositorio.
- **Desarrollo local:** se usa `supabase/seed.example.sql`, con 9 productos ficticios.
- **Lo cargado:** en la instancia privada está la primera tanda que entregó el cliente (44 productos, más kits). El inventario completo de la bodega es mayor y falta cargarlo.
- **Lo que falta en la app (D18):** el admin solo edita el estado y la nota de cada unidad. Crear, editar o retirar productos y subir fotos se hace hoy directamente en Supabase.

**Mitigación:**
1. Pedir al cliente el inventario completo en Excel con las columnas acordadas (P4, P5).
2. Importarlo con un script que lea el archivo local (nombres `*.privado.*`, ignorados por git) y escriba con la service role.
3. Agregar una pantalla de productos (CRUD y fotos en Supabase Storage) en la pestaña Inventario.

## DT-03 · Sin envío real de correos
- El servidor crea las notificaciones con `email_sent: false` y solo se ven en la campana de la app.
- El comprobante a Seguridad queda registrado y descargable en Excel, pero no se envía (D4). Tampoco existen los recordatorios mensuales de mantenimiento (D15).
- La pantalla de éxito dice «Te avisaremos por correo y en la campanita» (`orderSubmittedBody`), lo que hoy promete más de lo que hace.

**Mitigación:**
1. Elegir un proveedor dentro del presupuesto (P2), por ejemplo Resend o SMTP institucional, y enviar desde el servidor los tipos que ya existen.
2. Marcar `email_sent: true` al enviar.
3. Agregar a la tarea programada el recordatorio mensual de ítems en mantenimiento.
4. Mientras tanto, ajustar `orderSubmittedBody` para que mencione solo la campana.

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

## DT-08 · Sin pruebas automatizadas
No hay pruebas unitarias ni de extremo a extremo. Las reglas críticas se verificaron a mano y con scripts temporales de Playwright: horario, separación de 30 min, transiciones de estado y expiración del carrito.

**Mitigación:**
- Vitest para `scheduleValidation`, `lib/calificaciones.ts` y `lib/dateFormat.ts`.
- Supertest para `ALLOWED_STATUS_TRANSITIONS`, `BUFFER_MS` y el horario de `server/index.js`.
- Un flujo de Playwright (login → carrito → solicitud) contra una base de prueba.

## DT-09 · Fotos de `propuesta-tienda`
`docs/diseno/propuesta-tienda/index.html` carga las fotos desde `supabase/seed-profesor/fotos`, que ya no está en el repositorio. En otra copia se ve con imágenes rotas.

**Mitigación:** reemplazar las rutas por imágenes de ejemplo libres de derechos, o por la URL pública de Supabase Storage una vez que exista el bucket de fotos.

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
