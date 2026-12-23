# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

- **Estudiante:** reserva equipos desde el celular, entre clases y con poco tiempo. Elige fecha y horario, arma un carrito con varios equipos, envía la solicitud, sigue su estado, cancela y ve su historial. Su perfil lo crea el administrador; no hay registro abierto.
- **Profesor:** el mismo perfil que el estudiante, distinguido por una nota interna del administrador (`Profesor`). Además puede reservar espacios: el estudio de TV Miguel de Santiago, laboratorios y aulas.
- **Administrador (Santiago y Luis Daniel; mínimo dos perfiles activos):** trabaja en una computadora, en el mostrador y con fila de gente. Aprueba o rechaza solicitudes completas, corrige carritos, registra retiros y devoluciones, gestiona inventario y usuarios y saca reportes.
- **Seguridad (sin cuenta):** recibe por correo el comprobante de cada reserva aprobada.

## Product Purpose

Plataforma web de reservas de equipos (cámaras de cine, periodismo y comunicación) y espacios de una facultad de la USFQ. Reemplaza un sistema que borra el carrito al agregar más de un producto, no restablece contraseñas, no envía confirmaciones y deja que las reservas se sobrelapen. Hoy Santiago atiende a mano hasta 10 reservas por hora.

El éxito se mide así: el estudiante reserva varios equipos o un espacio por su cuenta, en pocos pasos y sin sobrelapes, y el administrador controla todo desde un solo panel, con notificaciones que llegan y un comprobante por cada reserva.

Destino: es la entrega del proyecto del semestre y además se espera que el cliente lo use de verdad en la facultad. La robustez importa, no solo la demostración.

## Positioning

No es una agenda genérica. Lo que un Google Forms, un Calendly o el sistema actual no pueden copiar:

- **Reglas de la facultad incorporadas:**
  - retiro y devolución de lunes a viernes, de 8:00 a 17:20 (hora de Quito);
  - 30 minutos de colchón entre reservas del mismo ítem;
  - solo los profesores reservan espacios;
  - aviso a los 15 minutos y cancelación automática a los 30 sin retiro;
  - bloqueo automático de 2 semanas por devolución tardía o incumplimiento.
- **Carrito multi-equipo:** varios equipos en una sola solicitud, sin límite de ítems.
- **Un solo panel de administración:** aprobar, rechazar, corregir carritos (quitar ítems o reducir cantidades), entregas, inventario, usuarios y reportes en Excel.
- **Comprobante a Seguridad:** cada aprobación genera un comprobante con identificador único, que se envía al estudiante y a los contactos de seguridad.

## Operating Context

- **Flujo del estudiante (fecha primero):** elige fecha y hora de retiro y devolución → ve solo lo disponible en ese rango → arma el carrito (cada ítem expira 1 hora después de agregarse) → declara la duración («menos de un mes» o «durante el semestre») con una nota opcional → envía la solicitud y ve «Tu orden está siendo procesada, espera la aprobación».
- **Ciclo de una reserva:** En revisión → Aprobada o Rechazada; luego Retirada → Devuelta, o Cancelada, Vencida (sin retiro a los 30 minutos) o Devolución tardía.
- **Mostrador:** el administrador registra el retiro y la devolución en persona y luego califica al usuario. El estudiante califica el servicio. Cada parte ve la calificación que recibió.
- **Notificaciones:** dentro de la aplicación y por correo (solicitud recibida, aprobada, rechazada, aviso de retiro, cancelación, recordatorio de devolución, equipo dañado).
- **Fuentes de verdad del equipo:**
  - `docs/prd/prd.md`: alcance, reglas de negocio 1–27, decisiones D1–D22 y supuestos S1–S14.
  - `DESIGN.md` y `docs/diseno/brand-board.html`: sistema visual.

## Capabilities and Constraints

- **Stack:** React + Vite + TypeScript (`client/`); Node + Express en Render (`server/`, con la service role key para crear usuarios, enviar correos y ejecutar los cron); Supabase para Postgres, Auth y RLS.
- **Ítems y unidades:** los ítems con stock asignan una unidad libre automáticamente. En los ítems numerados (por ejemplo Oculus), el estudiante elige el número de dispositivo.
- **Estados de un ítem:**
  - Públicos: `disponible` y `no_disponible`.
  - Solo para el administrador: `mantenimiento`, `danado` y `extraviado`. Al estudiante se le muestran como no disponibles, con la nota visible solo si el ítem está en mantenimiento.
- **Otras reglas:** sin renovación de reservas (para extender se crea otra), sin límite de reservas por usuario, y cancelación por el estudiante hasta 1 hora antes del inicio.
- **Idioma:** bilingüe español (por defecto) e inglés. Todos los textos vienen del archivo de traducciones y nunca van dentro de imágenes.
- **Fuera de alcance:** chatbot de ayuda, pagos reales y renovación de reservas.
- **Sin decidir:** hay preguntas abiertas `P#` en el PRD (sección 7), por ejemplo el detalle de la notificación de equipo dañado (P6).

## Brand Commitments

- **Marca USFQ:** rojo `#E11B22` y negro `#231F20` del manual de identidad USFQ 2024. En la interfaz va solo el logotipo con siglas, nunca el escudo clásico (el escudo es para documentos oficiales).
- **Nombre de trabajo:** «Reservas USFQ». Es provisional y el equipo puede cambiarlo.
- **Palabras clave:** claro · rápido · confiable. Reservar debe sentirse como pedir algo en una tienda en línea: claro, rápido y sin sorpresas.
- **Tono de voz:** directo, amable y concreto. Se habla de «tú», se dice qué pasó y qué sigue, sin jerga técnica y sin culpar al usuario (ver `DESIGN.md` › Tono de voz).

## Evidence on Hand

- **Catálogo:** el de Bodega COCOA (modelos, series, costos y fotos) es confidencial y vive solo en la instancia privada de Supabase; no se versiona. Para desarrollo local, `supabase/seed.example.sql` (anonimizado, misma estructura).
- **Espacios semilla:** `supabase/schema.sql` (estudio de TV Miguel de Santiago y laboratorio de edición).
- **Brand board:** `docs/diseno/brand-board.html`.
- **No existen y no deben inventarse:** testimonios, métricas de uso real, cifras de adopción, ni el logotipo USFQ con siglas en el repositorio (hay que pedirlo al cliente; `client/public/` solo tiene `favicon.svg` e `icons.svg`).

## Product Principles

1. **La fecha primero:** nadie ve el catálogo sin haber dicho cuándo lo necesita, así lo que ve está realmente disponible.
2. **Las reglas las aplica el sistema, no Santiago:** horario, colchón, permisos de profesor y sanciones se validan en el servidor. El admin decide; no vigila.
3. **Menos pasos:** si algo puede asumirse (fecha ya elegida, nota opcional, unidad automática), no se pregunta.
4. **Cada estado dice qué pasó y qué sigue,** con texto e icono, en los dos idiomas.
5. **Robusto para uso real:** es una entrega de curso, pero la va a usar la facultad. Los datos y las reglas no pueden depender de que el cliente se porte bien.

## Accessibility & Inclusion

- **Estándar:** WCAG 2.2 AA.
- **Reglas ya fijadas en `DESIGN.md`:**
  - Contraste de 4,5:1 en texto y 3:1 en bordes de campos y componentes.
  - Uso completo con teclado, con foco visible de 3 px y orden de tabulación igual al orden visual.
  - Los estados nunca dependen solo del color: llevan icono y texto.
  - Errores anunciados con `role="alert"`.
  - Áreas táctiles de 44 × 44 px como mínimo.
  - Funciona al 200 % de zoom y desde 360 px de ancho.
  - Atributo `lang` según el idioma elegido, y se respeta `prefers-reduced-motion`.
