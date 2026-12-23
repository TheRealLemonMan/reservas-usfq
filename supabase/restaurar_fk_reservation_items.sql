-- =====================================================================
--  Restaurar las claves foráneas de public.reservation_items
--  Ejecutar en Supabase > SQL Editor DESPUÉS de cada ejecución de
--  la semilla del catálogo (seed.example.sql o el catálogo privado).
--
--  Por qué: la semilla del catálogo recrea products, assets, stock_items y kits con
--  `drop table … cascade`, y ese cascade borra también las claves de
--  reservation_items hacia esas tablas (spaces no se recrea, por eso su clave
--  sobrevive). Sin las claves, los embeds de PostgREST como
--  `reservation_items(products:product_id(id,name))` responden 400 (PGRST200).
--  La app ya no depende de esos embeds (client/src/lib/itemsReserva.ts y
--  adjuntarNombresItems en server/index.js), pero las claves siguen siendo la
--  integridad referencial del esquema (supabase/schema.sql): al borrar un
--  producto, sus ítems de reserva quedan en null en vez de apuntar a la nada.
--
--  Es idempotente: se puede ejecutar varias veces.
--  NOT VALID: la clave se aplica a las filas nuevas sin revisar las antiguas,
--  así no falla si una recarga del catálogo dejó ids que ya no existen.
--  Para revisarlas y validar, ver el paso opcional al final.
-- =====================================================================
begin;

alter table public.reservation_items drop constraint if exists reservation_items_product_id_fkey;
alter table public.reservation_items
  add constraint reservation_items_product_id_fkey
  foreign key (product_id) references public.products(id) on delete set null not valid;

alter table public.reservation_items drop constraint if exists reservation_items_asset_id_fkey;
alter table public.reservation_items
  add constraint reservation_items_asset_id_fkey
  foreign key (asset_id) references public.assets(id) on delete set null not valid;

alter table public.reservation_items drop constraint if exists reservation_items_stock_item_id_fkey;
alter table public.reservation_items
  add constraint reservation_items_stock_item_id_fkey
  foreign key (stock_item_id) references public.stock_items(id) on delete set null not valid;

alter table public.reservation_items drop constraint if exists reservation_items_kit_id_fkey;
alter table public.reservation_items
  add constraint reservation_items_kit_id_fkey
  foreign key (kit_id) references public.kits(id) on delete set null not valid;

commit;

-- PostgREST vuelve a leer las relaciones
notify pgrst, 'reload schema';

-- ---------------------------------------------------------------------
--  Paso opcional: ítems que apuntan a ids que ya no existen
--  (si las cuatro consultas devuelven 0 filas, se puede validar)
-- ---------------------------------------------------------------------
-- select id, product_id    from public.reservation_items ri where product_id    is not null and not exists (select 1 from public.products    p where p.id = ri.product_id);
-- select id, asset_id      from public.reservation_items ri where asset_id      is not null and not exists (select 1 from public.assets      a where a.id = ri.asset_id);
-- select id, stock_item_id from public.reservation_items ri where stock_item_id is not null and not exists (select 1 from public.stock_items s where s.id = ri.stock_item_id);
-- select id, kit_id        from public.reservation_items ri where kit_id        is not null and not exists (select 1 from public.kits        k where k.id = ri.kit_id);
--
-- alter table public.reservation_items validate constraint reservation_items_product_id_fkey;
-- alter table public.reservation_items validate constraint reservation_items_asset_id_fkey;
-- alter table public.reservation_items validate constraint reservation_items_stock_item_id_fkey;
-- alter table public.reservation_items validate constraint reservation_items_kit_id_fkey;
