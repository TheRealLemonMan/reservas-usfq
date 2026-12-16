-- =====================================================================
--  Calificaciones de usuarios con trazabilidad de incidencias
--  Ejecutar en Supabase > SQL Editor. Es idempotente: se puede ejecutar
--  varias veces sin error ni duplicados.
--
--  Qué cambia:
--  1. ratings.items_afectados (jsonb): lista de los ítems de la reserva que
--     motivaron una nota menor a 5, como [{ "id": 12, "nombre": "Canon EOS R6" }].
--     El nombre se guarda como copia para que el registro no cambie si el
--     catálogo se recarga.
--  2. ratings.motivo (text): razón rápida de la nota menor a 5.
--     La observación libre sigue en ratings.comment.
--  3. Regla: una nota de 1 a 4 exige ítems afectados y motivo. Se crea
--     NOT VALID para no rechazar las calificaciones antiguas, que no tenían
--     estos campos; aplica a toda fila nueva o editada.
--
--  Las calificaciones del estudiante a la bodega (target_type = 'service')
--  ya no se pueden crear: el servidor las rechaza. Las filas antiguas no se
--  borran; la app ya no las muestra.
-- =====================================================================
begin;

alter table public.ratings add column if not exists items_afectados jsonb;
alter table public.ratings add column if not exists motivo text;

alter table public.ratings drop constraint if exists ratings_motivo_check;
alter table public.ratings
  add constraint ratings_motivo_check
  check (
    motivo is null
    or motivo in ('entrega_tardia', 'equipo_sucio', 'accesorios_incompletos', 'dano_fisico', 'otro')
  );

alter table public.ratings drop constraint if exists ratings_items_afectados_array_check;
alter table public.ratings
  add constraint ratings_items_afectados_array_check
  check (items_afectados is null or jsonb_typeof(items_afectados) = 'array');

alter table public.ratings drop constraint if exists ratings_incidencia_obligatoria_check;
alter table public.ratings
  add constraint ratings_incidencia_obligatoria_check
  check (
    target_type <> 'user'
    or score = 5
    or (
      motivo is not null
      and case
        when jsonb_typeof(items_afectados) = 'array' then jsonb_array_length(items_afectados) > 0
        else false
      end
    )
  ) not valid;

-- El historial por usuario se arma desde las reservas: índice para leerlo rápido.
create index if not exists ratings_reservation_id_idx on public.ratings (reservation_id);

-- PostgREST guarda el esquema en caché: sin esto la API no ve las columnas nuevas.
notify pgrst, 'reload schema';

commit;
