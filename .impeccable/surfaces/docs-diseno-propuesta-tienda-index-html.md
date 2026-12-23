---
version: 1
slug: "docs-diseno-propuesta-tienda-index-html"
primary_target: "docs/diseno/propuesta-tienda/index.html"
related_targets: []
---

# Propuesta "Tienda": prototipo navegable

Scope: prototipo HTML estático de todas las pantallas (login, tienda con fecha primero, detalle, carrito, Mis reservas, panel admin) para presentar al cliente antes de migrar `client/`. Modo: Operate (app). Desktop 1440 y móvil 390.
Audiencia: estudiantes/profesores en el celular entre clases; admin en el mostrador. Job: reservar varios equipos en un horario y seguir el estado; el admin aprueba rápido.
Constraints: tokens de DESIGN.md (rojo USFQ único acento, errores con --estado-error, foco azul 3 px), Inter, WCAG 2.2 AA, 44 px táctil, máximo un botón primario por pantalla, datos del catálogo privado de la bodega (no versionado; para local, supabase/seed.example.sql), español.
Unresolved: logotipo oficial con siglas (placeholder), EN no implementado en el prototipo.

## Direction contract

THESIS: Reservar se compra como en la tienda Apple: el horario se configura como un modelo, el equipo se elige en mosaicos fotográficos y el pedido se sigue como un envío. Rechaza el panel de formularios con barra roja y tarjetas grises iguales.
OWN-WORLD: Paleta exacta del brand board (docs/diseno/brand-board.html): barra superior en Rojo USFQ con texto blanco, fondo Gris claro, superficies Blanco de radio grande con sombra suave de Negro USFQ, texto Negro USFQ y Gris tinta, enlaces en Rojo enlace, Rojo oscuro en hover, foco Azul foco, colores de estado del brand board. Inter con titulares en dos tonos (Negro + Gris tinta), fotos de producto sobre blanco como protagonistas; estados con pastilla, icono y texto.
STORY: El estudiante entiende que primero elige cuándo, ve solo lo disponible en ese horario, arma el carrito sin miedo a perderlo y sabe en todo momento en qué paso está su reserva. El admin aprueba o corrige una solicitud en un clic.
FIRST VIEWPORT: Barra roja USFQ (logo, Tienda, Mis reservas, carrito). Titular "Reservas." grande con subtítulo gris a la izquierda. Debajo, el configurador "¿Cuándo lo necesitas?": mosaicos de días hábiles, horas de retiro y devolución en pastillas y un resumen pegajoso; el catálogo aparece solo al confirmar el horario. Acción primaria: "Ver equipo disponible".
FORM: seed: none (pinned) — "una propuesta donde se asemeje a las recientes interfases de las tiendas apple" + "Rojo USFQ como único acento" + "asegúrate que la paleta de colores sea las que propone el brand board" + alcance confirmado "Flujo del estudiante: Fecha → catálogo → detalle/unidad → carrito" (más Mis reservas, Login y barra superior, Panel de administración). Signature move: el horario como configurador de producto y la reserva como seguimiento de pedido (línea de pasos En revisión → Aprobada → Retirada → Devuelta).
FINISH: unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance
