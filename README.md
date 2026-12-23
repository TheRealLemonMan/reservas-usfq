# Reservas USFQ

**Estado:** Final / Producción · **App en vivo:** <https://reservas-usfq.onrender.com/> · **API:** <https://reservas-usfq-api.onrender.com/api/health> (estado del servicio y del correo)

Plataforma web para reservar los equipos y espacios de Bodega COCOA (Colegio de Comunicación y Artes Contemporáneas, USFQ):
- Estudiantes y profesores arman un carrito, eligen horario y envían la solicitud.
- El admin la aprueba, registra el retiro y la devolución, califica al usuario y controla el inventario.

**Equipo:** Andrés Merino, Mateo Gordon, Pablo Vargas · **Cliente:** Santiago (administrador de Bodega COCOA) y Luis Daniel

## Arquitectura

```
Navegador ── React 19 + Vite + TypeScript (client/) ── Render (sitio estático)
   │            Liquid Glass (WebGL2) + tokens.css, ES/EN, calidad adaptativa
   │
   ├── Supabase JS (anon key + RLS) ──► Supabase: Auth, Postgres, vistas del catálogo
   │
   └── REST + JWT ──► Express (server/) ── Render (servicio web)
                        service role, validaciones, tarea programada cada minuto
```

| Capa | Tecnología | Responsabilidad |
|---|---|---|
| Frontend | React 19, Vite 8, TypeScript, CSS con tokens (Tailwind v4 solo para la librería de vidrio) | Catálogo, carrito, mis reservas, panel admin |
| Efectos | Liquid Glass (WebGL2), ShaderGradient (three.js), `lib/calidad.ts` | Vidrio líquido y fondo animado con 3 niveles de calidad automáticos |
| API | Node.js + Express + `node-cron` + `nodemailer` | Disponibilidad, revalidación, decisiones del admin, usuarios, calificaciones, avisos de 15 y 30 min, bloqueos, correos por SMTP |
| Datos y Auth | Supabase (Postgres + RLS + Auth) | Catálogo, reservas, notificaciones, perfiles |
| Hosting | Render | Frontend `reservas-usfq.onrender.com` y API `reservas-usfq-api.onrender.com` |

## Documentación

| Documento | Contenido |
|---|---|
| [PRD](docs/prd/prd.md) | Alcance, reglas de negocio 1–27, decisiones del cliente D1–D22, supuestos y épicas |
| [Registro de la visita](docs/registro-visita.md) | Visita del 2 de diciembre de 2026: estado de cada pedido del cliente |
| [Backlog](docs/backlog/historias.md) | Historias HU-01…HU-16 con criterios Dado / Cuando / Entonces |
| [Specs](docs/specs/) | Una especificación técnica por módulo |
| [DESIGN.md](DESIGN.md) | Sistema de diseño: tokens, tipografía, movimiento, Liquid Glass |
| [AGENTS.md](AGENTS.md) · [CLAUDE.md](CLAUDE.md) | Reglas para agentes de código (iguales en los dos) |
| [Deuda técnica](docs/deuda-tecnica.md) | Pendientes con prioridad y mitigación |
| [Brand board](docs/diseno/brand-board.html) | Referencia visual de la marca |

## Instalación local

Requisitos: Node.js 20.19 o 22.12 o superior y un proyecto de Supabase propio (el gratuito alcanza).

1. **Base de datos.** En el editor SQL de tu proyecto de Supabase, ejecuta en este orden:
   1. `supabase/seed.example.sql`: catálogo de ejemplo con datos ficticios.
   2. `supabase/schema.sql`: perfiles, espacios, reservas, notificaciones, calificaciones, RLS.
   3. `supabase/migracion_calificaciones_incidencias.sql`.
2. **Variables de entorno.** Copia los ejemplos y completa los valores de tu proyecto (Project Settings → API):
   ```bash
   cp client/.env.example client/.env
   cp server/.env.example server/.env
   ```
   - `client/.env`: `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`, `VITE_API_URL=http://localhost:3001`
   - `server/.env`: `PORT=3001`, `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `CLIENT_URL=http://localhost:5173`. Las variables `SMTP_*` son opcionales: sin ellas no se envían correos y todo lo demás funciona (ver [Correo electrónico](#correo-electrónico)).
3. **API:**
   ```bash
   cd server && npm install && npm run dev
   ```
4. **Frontend** (en otra terminal):
   ```bash
   cd client && npm install && npm run dev
   ```
   Abre <http://localhost:5173>.
5. **Primer admin.** Crea un usuario en Supabase → Authentication (con correo `@usfq.edu.ec`) y agrega su fila de perfil en el editor SQL:
   ```sql
   insert into public.profiles (id, email, full_name, role)
   select id, email, 'Admin de prueba', 'admin' from auth.users where email = 'tu-correo@usfq.edu.ec';
   ```
   Desde ahí, el admin crea las demás cuentas en el panel (no hay registro abierto, D18).

Verificación antes de entregar:
```bash
cd client && npm run lint && npm run build   # 0 errores; genera client/dist/
cd server && npm test                         # 19 pruebas del correo, en seco (sin red ni correos reales)
```

## Correo electrónico

La API envía correos por SMTP (`server/services/email.js`): bienvenida al crear la cuenta, solicitud recibida, aprobada, rechazada, devuelta, calificación, avisos automáticos (15 min, vencida, bloqueo, equipo dañado), comprobante a Seguridad y recordatorio mensual de mantenimiento a los admins. Si falta alguna variable `SMTP_*`, el envío se omite con un aviso en el log y la app sigue funcionando con la campanita.

### 1. Variables en Render (servicio de la API `reservas-usfq-api` → Environment)

> El plan gratuito de Render bloquea los puertos SMTP 25, 465 y 587. Usa el puerto **2525** (Brevo, SendGrid, Mailgun) o **2465** (Resend).

Ejemplo con Brevo (plan gratuito con envío diario limitado; permite verificar un remitente sin tener dominio propio):

| Variable | Valor |
|---|---|
| `SMTP_HOST` | `smtp-relay.brevo.com` |
| `SMTP_PORT` | `2525` |
| `SMTP_USER` | El «SMTP login» que muestra Brevo en *SMTP & API* |
| `SMTP_PASS` | Una clave SMTP generada en *SMTP & API → SMTP keys* |
| `EMAIL_FROM` | `Reservas USFQ <correo-verificado@…>` (un remitente verificado en Brevo) |
| `APP_URL` | `https://reservas-usfq.onrender.com/` (opcional: enlace del botón de los correos) |

Después de guardar, Render reinicia la API. Comprueba que `https://reservas-usfq-api.onrender.com/api/health` responda `"email": true`.

### 2. Restablecer contraseña (Supabase Auth)

El correo de «¿Olvidaste tu contraseña?» lo envía Supabase, no la API. Su servicio de correo por defecto tiene un límite de envíos muy bajo y es solo para pruebas. Para usar el mismo proveedor:

1. Supabase → **Authentication → Emails → SMTP Settings** → activa **Enable custom SMTP**.
2. Completa Host, Port, Username y Password con los mismos valores. Ahí no aplica el bloqueo de Render, así que puedes usar el puerto 587.
3. Sender email = el remitente verificado; Sender name = `Reservas USFQ`.
4. En **Authentication → URL Configuration**, deja `https://reservas-usfq.onrender.com` como Site URL, para que el enlace del correo vuelva a la app.

Las cuentas las crea el admin desde el panel, ya confirmadas, así que Supabase no manda correo de verificación. La bienvenida la envía la API.

## Datos confidenciales

El catálogo real de Bodega COCOA (modelos, números de serie, costos y fotos) vive **solo en la instancia privada de Supabase** de producción y no está en este repositorio:
- `supabase/seed.example.sql` contiene únicamente datos ficticios.
- `supabase/seed-profesor/` y `supabase/*.privado.*` están en `.gitignore`.
- Nunca subas archivos `.env`.

La carga del catálogo completo está registrada en [deuda técnica DT-02](docs/deuda-tecnica.md#dt-02--carga-completa-del-catálogo-real-y-alta-de-productos).
