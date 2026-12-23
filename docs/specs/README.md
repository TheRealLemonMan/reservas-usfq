# Especificaciones técnicas por módulo

Una spec breve por módulo, alineada con el código desplegado. Cada una indica qué hace, qué archivos lo implementan, sus datos de entrada y salida, sus estados (cargando, vacío, error, éxito) y las historias de usuario que cubre ([backlog](../backlog/historias.md)).

| Spec | Módulo | Componentes principales | Historias |
|---|---|---|---|
| [login.md](login.md) | Inicio de sesión | `LoginView` | HU-01 |
| [catalogo.md](catalogo.md) | Catálogo del estudiante | `StudentDashboard`, `ItemDetailModal` | HU-02, HU-03 |
| [carrito.md](carrito.md) | Carrito y solicitud | `CartPanel`, `ScheduleFields` | HU-04, HU-05 |
| [mis-reservas.md](mis-reservas.md) | Mis reservas y notificaciones | `MyReservationsView`, `TopBar` | HU-06, HU-07 |
| [panel-admin.md](panel-admin.md) | Panel de administración | `AdminDashboard`, `RatingModal`, `HistorialCalificaciones`, `EstrellasSemaforo` | HU-08 a HU-14 |
| [sistema-diseno.md](sistema-diseno.md) | Liquid Glass, tokens, idioma y rendimiento | `tokens.css`, `app.css`, `liquid-glass/`, `calidad.ts`, `translations.ts` | HU-15, HU-16 |
| [api-supabase.md](api-supabase.md) | API Express y Supabase | `server/index.js`, `supabase/*.sql`, `lib/api.js` | Todas |

Reglas comunes, tomadas de [CLAUDE.md](../../CLAUDE.md) y [AGENTS.md](../../AGENTS.md): todos los textos salen de `client/src/i18n/translations.ts`, todos los colores de `client/src/styles/tokens.css`, el diseño parte de 360 px y cada control mide al menos 44 × 44 px.
