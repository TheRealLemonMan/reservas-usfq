# AGENTS.md — Reglas para agentes de código en Reservas USFQ

Este archivo repite, para cualquier agente de IA (Codex, Cursor, Copilot, Claude Code u otros), las mismas reglas de [CLAUDE.md](CLAUDE.md). Si una regla cambia, se actualizan los dos archivos en el mismo commit.

**Proyecto:** MVP de reservas de equipos y espacios de Bodega COCOA (USFQ). **Equipo:** Andrés Merino, Mateo Gordon, Pablo Vargas. **Cliente:** Santiago y Luis Daniel. **Producción:** <https://reservas-usfq.onrender.com/>

## Fuentes de verdad (obligatorias)
Antes de escribir o modificar código, lee y respeta:
1. [`docs/prd/prd.md`](docs/prd/prd.md): alcance del MVP, reglas de negocio 1–27, decisiones del cliente `D1`–`D22` y supuestos `S1`–`S14`.
2. [`DESIGN.md`](DESIGN.md): sistema de diseño, tokens, tipografía Inter, formatos de fecha y hora, tono de voz.
3. [`docs/diseno/brand-board.html`](docs/diseno/brand-board.html): referencia visual.
4. Trazabilidad: [`docs/backlog/historias.md`](docs/backlog/historias.md) (HU-01…HU-16), [`docs/specs/`](docs/specs/) (una spec por módulo), [`docs/registro-visita.md`](docs/registro-visita.md) y [`docs/deuda-tecnica.md`](docs/deuda-tecnica.md). Si cambias un comportamiento, actualiza la historia y la spec que lo describen.

## Arquitectura y persistencia (Supabase + Render)
- **Frontend (`client/`):** React + Vite + TypeScript. Estilos solo con los tokens de `client/src/styles/tokens.css`. **Ningún color hexadecimal, `rgb()` ni `rgba()` fuera de `tokens.css`.** Comprueba con `grep -rE "#[0-9a-fA-F]{3,8}\b|rgba?\(\s*[0-9]" client/src/components`, que no debe devolver nada.
- **Base de datos y Auth (Supabase):** el cliente (`@supabase/supabase-js`, anon key + RLS) consulta el catálogo, crea reservas y lee notificaciones. Sin registro abierto (`D18`): solo el admin crea cuentas.
- **Backend (`server/`):** Node.js + Express en Render, con `SUPABASE_SERVICE_ROLE_KEY`. Crea usuarios desde el panel admin sin cerrar la sesión, envía por correo el comprobante a Seguridad y los avisos a los usuarios, y corre las tareas programadas (aviso a los 15 min y cancelación a los 30 min sin retiro; recordatorio mensual de mantenimiento).
- **Correo (`server/services/`):** SMTP con `nodemailer`, configurado solo con `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS` y `EMAIL_FROM`. Todo correo se envía en segundo plano: si falta alguna variable se omite con un aviso en consola y nunca rompe una reserva ni un registro. Las plantillas escapan los datos del usuario y nunca incluyen contraseñas.
- **Idioma (`D22`):** español por defecto e inglés (`es` / `en`) desde `client/src/i18n/translations.ts`. Nunca textos fijos en componentes ni dentro de imágenes.
- **Responsive (`D22`):** mobile-first desde 360 px, áreas táctiles de 44 × 44 px como mínimo.
- **Marca USFQ:** logotipo con siglas (nunca el escudo clásico). `--estado-error` para errores, nunca el rojo primario. Un solo botón primario por pantalla.

## Reglas de negocio críticas
1. **Catálogo primero, horario en el carrito (`D2`, revisada el 2026-12-02):** catálogo directo → detalle del ítem (unidad o cantidad) → carrito con fecha y hora de retiro, devolución y duración obligatorias → `GET /api/availability` → «Confirmar reserva» → revalidación en `POST /api/reservations/validate`. No vuelvas a poner un formulario de fecha antes del catálogo.
2. **Horario (`D6`):** lunes a viernes, 8:00–17:20, hora de Quito, salvo excepciones configuradas por el admin.
3. **Separación (`D7`):** 30 minutos como mínimo entre dos reservas del mismo ítem o espacio.
4. **Carrito (`D1`, `D11`):** sin límite de ítems; expira 1 hora después si no se envía.
5. **Roles (`D17`, `D18`):** profesor y estudiante comparten perfil, distinguidos por la nota interna «Profesor». Solo los profesores reservan espacios. Los computadores son ítems; los laboratorios, espacios.
6. **Ítems y unidades (`D16`, `S1`):** el stock asigna la unidad solo; en los ítems numerados (Oculus) se elige el dispositivo.
7. **Estados (`D14`, `S4`):**
   - Ítem: `disponible`, `no_disponible` (públicos); `mantenimiento`, `danado`, `extraviado` (solo admin; el estudiante ve «No disponible» y la nota solo en mantenimiento).
   - Reserva: `en_revision`, `aprobada`, `rechazada`, `retirada`, `devuelta`, `cancelada`, `vencida`, `devolucion_tardia`.
8. **Sanciones (`D13`):** devolución tardía o no retiro a los 30 min = bloqueo automático de 2 semanas.

## Forma de trabajo
- Trabaja por épicas (`E1`–`E5` del PRD).
- Toda lista o formulario implementa los 4 estados: cargando (esqueleto), vacío, error y éxito.
- Nada fuera de alcance: sin chatbot, sin pagos reales, sin renovación de reservas.
- Antes de entregar: `cd client && npm run lint` y `npm run build` deben terminar con código 0, y `cd server && npm test` debe pasar.

## Seguridad y datos
- Nunca subas archivos `.env`; usa `client/.env.example` y `server/.env.example`. La service role key vive solo en el servidor.
- El catálogo real de Bodega COCOA (modelos, series, costos, fotos) es confidencial y vive solo en la instancia privada de Supabase. En local usa `supabase/seed.example.sql`. `supabase/seed-profesor/` y `supabase/*.privado.*` están en `.gitignore`.
- No ejecutes DDL sobre la base de producción desde un agente: escribe la migración como archivo en `supabase/` y la aplica una persona del equipo.
