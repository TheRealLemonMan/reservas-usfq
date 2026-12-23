# Spec — Catálogo del estudiante (`StudentDashboard` + `ItemDetailModal`)

**Archivos:** `client/src/components/StudentDashboard.tsx`, `ItemDetailModal.tsx`, `lib/itemsReserva.ts`
**Historias:** HU-02, HU-03 · **PRD:** regla 1, D2, D14, D16, D17, S1, S2

## Datos
- El catálogo viene de las vistas `v_catalogo` (productos con unidades y stock) y `v_kits`, más las tablas `assets`, `stock_items` y `spaces`. Se lee con la anon key bajo RLS de solo lectura.
- En producción los datos son el catálogo real de Bodega COCOA, que vive solo en la instancia privada de Supabase. En local se usa `supabase/seed.example.sql`, con datos ficticios.
- `lib/itemsReserva.ts` normaliza las filas a un tipo común `asset | stock | kit | space`.

## Comportamiento
- **Catálogo primero (regla 1, D2):** al entrar no hay formulario de fecha. La rejilla muestra tarjetas con foto (o imagen por defecto) y nombre.
- **Filtros:** pestañas Equipos, Kits y Espacios; tira de categorías dinámicas (traducidas a EN); buscador por nombre con botón para borrar.
- **Espacios (D17):** `locked: !isProfessor`. Sin la nota «Profesor», el espacio se ve bloqueado con `t.professorsOnly`; el servidor también lo rechaza.
- **Perfil bloqueado (D13):** si `blocked_until` del perfil está en el futuro, no se puede reservar y se muestra el motivo.
- **Detalle (`ItemDetailModal`):**
  - Para ítems numerados (D16, S1) se elige la unidad (`.unidad-opcion`); las no disponibles se deshabilitan.
  - Para ítems por stock hay un control de cantidad «+» y «−» entre 1 y el disponible.
  - Los estados `mantenimiento`, `danado` y `extraviado` se muestran como «No disponible»; en mantenimiento aparece también la nota (D14, D15, S2).
  - «Agregar al carrito» cierra con animación de salida (`useCierreAnimado`) y agrega el ítem. También cierra con Escape y tocando fuera.

## Estados
| Estado | Qué ve el usuario |
|---|---|
| Cargando | Esqueleto de tarjetas |
| Vacío | `noItemsMatch`: «No hay equipos disponibles con esos filtros…» |
| Error | Banner de error con reintento |
| Éxito | Rejilla filtrada y contador del carrito actualizado |
