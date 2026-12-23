import { supabase } from './supabase.js';
import type { Reservation, ReservationItemRow } from '../types';

// Nombres de los ítems de una reserva sin depender de las claves foráneas de reservation_items.
//
// Antes se pedían con embeds de PostgREST (`products:product_id(id,name)`, …). Esos embeds solo funcionan si
// existe la clave foránea, y la semilla del catálogo (supabase/seed.example.sql, o el catálogo privado) recrea products, assets, stock_items y
// kits con `drop table … cascade`, lo que borra las claves de reservation_items hacia esas tablas: la consulta
// respondía 400 (PGRST200, «Could not find a relationship»). Ahora se piden los ítems tal cual y los nombres
// con una consulta por tabla (`id in (…)`), que respetan el mismo RLS. El resultado tiene la misma forma que
// daban los embeds, así que el resto de la app no cambia.

type Tabla = 'products' | 'assets' | 'stock_items' | 'kits' | 'spaces';

const RELACIONES: { columna: keyof ReservationItemRow; tabla: Tabla; campos: string }[] = [
  { columna: 'product_id', tabla: 'products', campos: 'id,name' },
  { columna: 'asset_id', tabla: 'assets', campos: 'id,name,serial_number' },
  { columna: 'stock_item_id', tabla: 'stock_items', campos: 'id,name' },
  { columna: 'kit_id', tabla: 'kits', campos: 'id,name' },
  { columna: 'space_id', tabla: 'spaces', campos: 'id,name' },
];

/** Completa `products`, `assets`, `stock_items`, `kits` y `spaces` en cada ítem de las reservas dadas. */
export async function adjuntarNombresItems(reservas: Reservation[]): Promise<Reservation[]> {
  const items = reservas.flatMap((r) => r.reservation_items ?? []);
  if (items.length === 0) return reservas;

  const porTabla = await Promise.all(
    RELACIONES.map(async ({ columna, tabla, campos }) => {
      const ids = [...new Set(items.map((i) => i[columna]).filter((v): v is number => typeof v === 'number'))];
      if (ids.length === 0) return [tabla, new Map<number, unknown>()] as const;
      const { data, error } = await supabase.from(tabla).select(campos).in('id', ids);
      if (error) throw error;
      return [tabla, new Map(((data ?? []) as unknown as { id: number }[]).map((fila) => [fila.id, fila]))] as const;
    }),
  );
  const mapas = Object.fromEntries(porTabla) as Record<Tabla, Map<number, unknown>>;

  return reservas.map((r) => ({
    ...r,
    reservation_items: r.reservation_items?.map((i) => ({
      ...i,
      products: (i.product_id != null ? (mapas.products.get(i.product_id) ?? null) : null) as ReservationItemRow['products'],
      assets: (i.asset_id != null ? (mapas.assets.get(i.asset_id) ?? null) : null) as ReservationItemRow['assets'],
      stock_items: (i.stock_item_id != null ? (mapas.stock_items.get(i.stock_item_id) ?? null) : null) as ReservationItemRow['stock_items'],
      kits: (i.kit_id != null ? (mapas.kits.get(i.kit_id) ?? null) : null) as ReservationItemRow['kits'],
      spaces: (i.space_id != null ? (mapas.spaces.get(i.space_id) ?? null) : null) as ReservationItemRow['spaces'],
    })),
  }));
}
