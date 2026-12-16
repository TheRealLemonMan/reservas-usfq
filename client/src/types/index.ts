export type Language = 'es' | 'en';

export type InventoryStatus =
  | 'disponible'
  | 'no_disponible'
  | 'mantenimiento'
  | 'danado'
  | 'extraviado';

export type ReservationStatus =
  | 'en_revision'
  | 'aprobada'
  | 'rechazada'
  | 'retirada'
  | 'devuelta'
  | 'cancelada'
  | 'vencida'
  | 'devolucion_tardia';

export type DurationType = 'menos_de_un_mes' | 'durante_el_semestre';

export type ItemType = 'asset' | 'stock' | 'kit' | 'space';

export interface Profile {
  id: string;
  email: string;
  full_name: string;
  role: 'usuario' | 'admin';
  admin_notes: string[];
  blocked_until: string | null;
  block_reason: string | null;
  is_active: boolean;
  created_at: string;
  isProfessor?: boolean;
  isBlocked?: boolean;
}

export interface MeResponse {
  profile: Profile;
  isProfessor: boolean;
  isBlocked: boolean;
}

export interface CatalogProduct {
  id: number;
  name: string;
  slug: string;
  description: string | null;
  category: string | null;
  vendor: string | null;
  model_number: string | null;
  serialized_units: number;
  stock_units: number;
  image_url: string | null;
}

export interface AssetUnit {
  id: number;
  legacy_id: number | null;
  product_id: number;
  name: string;
  serial_number: string | null;
  model_number: string | null;
  notes: string | null;
  status: InventoryStatus;
  maintenance_note: string | null;
  published_on_web: boolean;
}

export interface StockItem {
  id: number;
  product_id: number;
  name: string;
  quantity: number;
  notes: string | null;
}

export interface KitSubItem {
  product_id: number;
  product: string;
  asset_id: number | null;
  quantity: number;
}

export interface CatalogKit {
  id: number;
  name: string;
  slug: string;
  description: string | null;
  image_url: string | null;
  available_count: number | null;
  items: KitSubItem[];
}

export interface SpaceItem {
  id: number;
  name: string;
  slug: string;
  description: string | null;
  image_url: string | null;
  status: InventoryStatus;
  maintenance_note: string | null;
  custom_schedule: Record<string, unknown> | null;
}

export interface AvailabilitySnapshot {
  unavailableAssetIds: number[];
  unavailableSpaceIds: number[];
  reservedStockById: Record<string, number>;
  reservedKitsById: Record<string, number>;
}

export interface CartItem {
  cartKey: string;
  item_type: ItemType;
  product_id?: number;
  asset_id?: number;
  stock_item_id?: number;
  kit_id?: number;
  space_id?: number;
  name: string;
  subtitle?: string;
  quantity: number;
  addedAt: number; // epoch ms for 1-hour expiry (D11)
  conflictError?: string;
}

export interface ReservationItemRow {
  id: number;
  reservation_id: string;
  item_type: ItemType;
  product_id: number | null;
  asset_id: number | null;
  stock_item_id: number | null;
  kit_id: number | null;
  space_id: number | null;
  quantity: number;
  products?: { id: number; name: string } | null;
  assets?: { id: number; name: string; serial_number: string | null } | null;
  stock_items?: { id: number; name: string } | null;
  kits?: { id: number; name: string } | null;
  spaces?: { id: number; name: string } | null;
}

export interface Reservation {
  id: string;
  code: string;
  user_id: string;
  pickup_at: string;
  return_at: string;
  duration_type: DurationType;
  reason_note: string | null;
  status: ReservationStatus;
  pickup_warned_at: string | null;
  approved_by: string | null;
  created_at: string;
  updated_at: string;
  profiles?: Pick<Profile, 'id' | 'full_name' | 'email' | 'admin_notes' | 'blocked_until'>;
  reservation_items?: ReservationItemRow[];
}

export interface NotificationItem {
  id: number;
  user_id: string;
  reservation_id: string | null;
  type: string;
  title_es: string;
  body_es: string;
  title_en: string;
  body_en: string;
  is_read: boolean;
  email_sent: boolean;
  created_at: string;
}

export interface RatingItem {
  id: number;
  reservation_id: string;
  rater_id: string;
  target_type: 'service' | 'user';
  score: number;
  /** Observación del administrador. */
  comment: string | null;
  /** Solo en notas de 1 a 4; ausentes si la migración de incidencias aún no está aplicada. */
  items_afectados?: { id: number; nombre: string }[] | null;
  motivo?: MotivoCalificacion | null;
  created_at: string;
}

export type MotivoCalificacion =
  | 'entrega_tardia'
  | 'equipo_sucio'
  | 'accesorios_incompletos'
  | 'dano_fisico'
  | 'otro';

export interface SecurityContact {
  id: number;
  name: string;
  email: string;
  is_active: boolean;
}

