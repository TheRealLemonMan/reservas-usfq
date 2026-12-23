# Contexto y Reglas del Proyecto: Reservas USFQ

Eres el ingeniero principal de frontend y full-stack construyendo el MVP de **Reservas USFQ**, una plataforma web de reservas de equipos y espacios para una facultad de la USFQ (integrantes: Andrés Merino, Mateo Gordon, Pablo Vargas; cliente: Santiago y Luis Daniel).

> Las mismas reglas, para otros agentes de código, están en [AGENTS.md](AGENTS.md). Si cambias una, actualiza los dos archivos.

## Fuentes de verdad (OBLIGATORIAS)
Antes de escribir o modificar código, lee y respeta estrictamente:
1. `docs/prd/prd.md`: Alcance del MVP (19 puntos), Reglas de negocio (1 a 27), Decisiones del cliente (`D1`–`D22`) y Supuestos (`S1`–`S14`).
2. `DESIGN.md`: Sistema de diseño, tokens CSS, tipografía Inter, formatos de fecha/hora y tono de voz.
3. `docs/diseno/brand-board.html`: Referencia visual de componentes, pastillas de estado y vistas móviles.

## Reglas de Arquitectura y Persistencia (Supabase + Render)
- **Frontend (`client/`):** React + Vite + TypeScript. Estilizado exclusivamente con los tokens de `client/src/styles/tokens.css`. No inventes colores hexadecimales fuera de `tokens.css`.
- **Base de datos y Auth (`Supabase`):** El cliente (`@supabase/supabase-js`) consulta el catálogo, crea reservas y lee notificaciones. El registro abierto está desactivado (`D18`): solo el administrador crea cuentas.
- **Backend (`server/`):** Node.js + Express desplegado en Render. Ejecuta operaciones con `SUPABASE_SERVICE_ROLE_KEY` (crear usuarios desde el panel admin sin cerrar sesión, enviar comprobantes por correo a Seguridad y ejecutar cron jobs de aviso a los 15 min y cancelación automática a los 30 min sin retiro).
- **Idioma (D22):** Soporte bilingüe Español (por defecto) e Inglés (`es` / `en`) mediante archivo de traducciones (`i18n`), nunca textos quemados en componentes ni dentro de imágenes.
- **Responsive (D22):** Diseño Mobile-First (desde 360 px de ancho) con áreas táctiles mínimas de 44×44 px.
- **Marca USFQ:** Usa el logotipo con siglas USFQ (nunca el escudo clásico). Usa `--estado-error` (`#B3261E`) para errores, nunca el rojo primario (`#E11B22`). Máximo un botón primario por pantalla.

## Reglas de Negocio Críticas (NO omitir)
1. **Catálogo primero, horario en el carrito (D2, revisada 2026-12-02):** El usuario entra directo al catálogo (tarjetas con foto y nombre), abre el modal de detalle del ítem para elegir unidad o cantidad y agregarlo al carrito, y elige **obligatoriamente** fecha/hora de retiro, fecha/hora de devolución y duración **dentro del carrito**. Con el horario válido se consulta la disponibilidad (`GET /api/availability`), se marcan los ítems en conflicto y solo entonces se habilita «Confirmar reserva»; el servidor vuelve a validar (`POST /api/reservations/validate`). No vuelvas a poner un formulario de fecha antes del catálogo.
2. **Horario estricto (D6):** Lunes a viernes de 8:00 a 17:20 (hora de Quito), salvo excepciones configuradas por el admin en equipos específicos.
3. **Separación (D7):** Mínimo 30 minutos de colchón entre dos reservas del mismo ítem o espacio.
4. **Carrito sin límite y con expiración (D1, D11):** Sin límite de ítems; cada ítem expira 1 hora después de agregarse si no se envía la solicitud.
5. **Roles y permisos (D17, D18):** Profesores y estudiantes comparten perfil, distinguidos por una nota interna del admin (`Profesor`). **Solo los profesores pueden reservar espacios** (aulas, estudios, laboratorios). Los computadores son ítems; los laboratorios son espacios.
6. **Ítems vs Unidades (D16, S1):** Ítems con stock asignan unidad automática; ítems numerados (ej. Oculus) permiten elegir el número de dispositivo.
7. **Estados (D14, S4):**
   - Ítem: `disponible`, `no_disponible` (públicos); `mantenimiento`, `danado`, `extraviado` (solo visibles para admin; al estudiante se le muestran como no disponibles, mostrando la nota solo si está en mantenimiento).
   - Reserva: `en_revision`, `aprobada`, `rechazada`, `retirada`, `devuelta`, `cancelada`, `vencida`, `devolucion_tardia`.
8. **Sanciones (D13):** Devolución tardía o no retiro a los 30 min = bloqueo automático de 2 semanas para nuevas reservas.

## Forma de trabajo
- Trabaja por épicas iterativas (`E1` a `E5` del PRD).
- Cada componente de lista o formulario debe implementar los 4 estados: `cargando` (skeleton), `vacío`, `error` y `éxito`.
- No inventes funcionalidades fuera de alcance (sin chatbot, sin pagos reales, sin renovación de reservas).