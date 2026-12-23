import {
  useCallback,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type ReactNode,
} from 'react';
import {
  AlertCircle,
  AlertTriangle,
  Aperture,
  ArrowRight,
  AudioLines,
  BatteryCharging,
  Boxes,
  Building2,
  Cable,
  Camera,
  ChevronLeft,
  ChevronRight,
  Clapperboard,
  Clock,
  Cpu,
  DoorOpen,
  Drone,
  Focus,
  Gamepad2,
  Glasses,
  Laptop,
  Layers,
  LayoutGrid,
  Lightbulb,
  Lock,
  Mic,
  Monitor,
  Package,
  Projector,
  Search,
  Shapes,
  ShoppingCart,
  SlidersVertical,
  Smartphone,
  Sparkles,
  Tag,
  Video,
  X,
  createLucideIcon,
  type LucideIcon,
} from 'lucide-react';
import {
  ErrorTraducible,
  formatT,
  mensajeError,
  traducirCategoria,
  traducirMotivoBloqueo,
  translations,
} from '../i18n/translations';
import { api } from '../lib/api.js';
import { formatShortDate, isWeekdayDateStr, toQuitoIso } from '../lib/dateFormat';
import { supabase } from '../lib/supabase.js';
import { useCierreAnimado } from '../lib/useCierreAnimado';
import type {
  AssetUnit,
  AvailabilitySnapshot,
  CartItem,
  CatalogKit,
  CatalogProduct,
  Language,
  NotificationItem,
  Profile,
  RatingItem,
  Reservation,
  SpaceItem,
  StockItem,
} from '../types';
import { BotonVidrio } from './BotonVidrio';
import { CartPanel } from './CartPanel';
import { MyReservationsView } from './MyReservationsView';
import { InventoryStatusPill } from './StatusPill';
import { ItemDetailModal } from './ItemDetailModal';
import { TarjetaVidrio } from './TarjetaVidrio';
import { adjuntarNombresItems } from '../lib/itemsReserva';
import { GlassInput } from './liquid-glass/glass-input';
import { BUSCADOR_ANCHO, BUSCADOR_TEXTO } from '../lib/clasesVidrio';
import { ScheduleFields, type ScheduleValue } from './ScheduleFields';

interface StudentDashboardProps {
  lang: Language;
  profile: Profile;
  isProfessor: boolean;
  isBlocked: boolean;
  activeTab: 'catalog' | 'reservations';
  onChangeTab: (tab: 'catalog' | 'reservations') => void;
  notifications: NotificationItem[];
  onRefreshNotifications: () => Promise<void>;
  /** El carrito se abre desde la bolsa de la barra superior (App) o desde la barra inferior del celular */
  cartOpen: boolean;
  onCartOpenChange: (open: boolean) => void;
  onCartCountChange: (count: number) => void;
}

const ONE_HOUR_MS = 60 * 60 * 1000;

/** 'ALL' muestra las estanterías; cualquier otro filtro (o una búsqueda) muestra la rejilla. */
type Filtro = 'ALL' | 'available' | 'kits' | 'spaces' | `cat:${string}`;

/** Lo que necesita una tarjeta de la tienda, venga de un equipo, un kit o un espacio. */
interface Tarjeta {
  key: string;
  name: string;
  eyebrow: string;
  imageUrl: string | null;
  icon: ReactNode;
  available: boolean;
  locked?: boolean;
  onOpen: () => void;
}

const ESTADOS_ACTIVOS = new Set(['en_revision', 'aprobada', 'retirada']);

/** Nombre de categoría sin tildes y en minúsculas, para agrupar y elegir icono. */
function normalizar(nombre: string | null) {
  return (nombre || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
}

/** Trazo de todos los iconos de la tira y de las tarjetas sin foto (lucide: lienzo de 24 × 24) */
const TRAZO_ICONO = 1.75;

/** Trípode: lucide no lo trae; mismo lienzo de 24 × 24 y trazo redondeado que el resto */
const Tripode = createLucideIcon('tripode', [
  ['rect', { x: '8', y: '2.5', width: '8', height: '4.5', rx: '1', key: 'cabeza' }],
  ['path', { d: 'M12 7v5', key: 'columna' }],
  ['path', { d: 'M12 12 5 21.5', key: 'pata-izq' }],
  ['path', { d: 'M12 12 19 21.5', key: 'pata-der' }],
  ['path', { d: 'M12 12v9.5', key: 'pata-centro' }],
]);

/** Reservados para los chips fijos: ninguna categoría de la base de datos puede usarlos. */
const ICONO_TODOS = LayoutGrid;
const ICONO_KITS = Package;
const ICONO_ESPACIOS = Building2;

/**
 * Candidatos semánticos por nombre de categoría (las categorías vienen de la base de datos, no están fijas).
 * El orden importa: lo específico va antes que lo general («Accesorios de cámara» antes de «Cámaras»,
 * «Medios interactivos» antes de «Interactividad»). Cada categoría toma el primer candidato libre.
 */
const REGLAS_ICONO: { patron: RegExp; iconos: LucideIcon[] }[] = [
  { patron: /accesorio.*camara|camara.*accesorio|bateria|tarjeta|memoria/, iconos: [BatteryCharging, Focus] },
  { patron: /accesorio.*video|video|filmac/, iconos: [Video, Projector] },
  { patron: /camara/, iconos: [Camera] },
  { patron: /foto/, iconos: [Aperture] },
  { patron: /optica|lente|objetivo/, iconos: [Focus, Aperture] },
  { patron: /grabador|mezcla|consola/, iconos: [SlidersVertical] },
  { patron: /micro/, iconos: [Mic] },
  { patron: /audio|sonido/, iconos: [AudioLines, Mic] },
  { patron: /tripode/, iconos: [Tripode] },
  { patron: /grip|soporte|estabiliz/, iconos: [Clapperboard, Tripode] },
  { patron: /medios.*interact|sensor|control/, iconos: [Gamepad2, Cpu, Sparkles] },
  { patron: /interact|vr|xr|realidad|virtual/, iconos: [Glasses, Gamepad2] },
  { patron: /luz|luces|ilumin/, iconos: [Lightbulb] },
  { patron: /mojo|mobile|movil|celular|smartphone/, iconos: [Smartphone] },
  { patron: /dron/, iconos: [Drone] },
  { patron: /computador|laptop|portatil/, iconos: [Laptop] },
  { patron: /monitor|pantalla|proyector/, iconos: [Monitor, Projector] },
  { patron: /cable|conector/, iconos: [Cable] },
  { patron: /espacio|estudio|aula|laborat/, iconos: [DoorOpen] },
];

/** Si una categoría no coincide con ninguna regla (o sus candidatos ya están usados), toma uno de estos. */
const ICONOS_RESERVA: LucideIcon[] = [Shapes, Layers, Boxes, Tag, Sparkles, Cpu, Projector, Focus, DoorOpen, Cable];

/**
 * Asigna un icono distinto a cada categoría, sin repetir ninguno (tampoco los de Todos, Kits y Espacios).
 * Se recorre en el orden de la tira para que el resultado sea estable.
 */
function asignarIconos(categorias: string[]): Map<string, LucideIcon> {
  const usados = new Set<LucideIcon>([ICONO_TODOS, ICONO_KITS, ICONO_ESPACIOS]);
  const mapa = new Map<string, LucideIcon>();
  for (const cat of categorias) {
    const n = normalizar(cat);
    const candidatos = REGLAS_ICONO.filter((r) => r.patron.test(n)).flatMap((r) => r.iconos);
    let icono = [...candidatos, ...ICONOS_RESERVA].find((i) => !usados.has(i));
    // Más categorías que iconos disponibles: se repite el último de reserva antes que no mostrar nada
    if (!icono) icono = ICONOS_RESERVA[ICONOS_RESERVA.length - 1];
    usados.add(icono);
    mapa.set(cat, icono);
  }
  return mapa;
}

function dibujarIcono(Icono: LucideIcon, size: number) {
  return <Icono size={size} strokeWidth={TRAZO_ICONO} aria-hidden="true" />;
}

// Hora actual para los manejadores de eventos (agregar al carrito): nunca se llama durante el render.
function marcaDeTiempo() {
  return Date.now();
}

export function StudentDashboard({
  lang,
  profile,
  isProfessor,
  isBlocked,
  activeTab,
  onChangeTab,
  onRefreshNotifications,
  cartOpen,
  onCartOpenChange,
  onCartCountChange,
}: StudentDashboardProps) {
  const t = translations[lang];

  // Horario de la reserva: se elige dentro del carrito, no antes del catálogo
  const [schedule, setSchedule] = useState<ScheduleValue>({
    pickupDate: '',
    pickupTime: '09:00',
    returnDate: '',
    returnTime: '12:00',
    durationType: 'menos_de_un_mes',
  });
  const updateSchedule = (patch: Partial<ScheduleValue>) =>
    setSchedule((prev) => ({ ...prev, ...patch }));

  // Catalog data
  const [products, setProducts] = useState<CatalogProduct[]>([]);
  const [assets, setAssets] = useState<AssetUnit[]>([]);
  const [stockItems, setStockItems] = useState<StockItem[]>([]);
  const [kits, setKits] = useState<CatalogKit[]>([]);
  const [spaces, setSpaces] = useState<SpaceItem[]>([]);
  const [loadingCatalog, setLoadingCatalog] = useState(true);
  // Errores sin traducir: se traducen al mostrarlos (mensajeError) para seguir el cambio de idioma
  const [catalogError, setCatalogError] = useState<unknown>(null);

  // Filtro del catálogo (tira de categorías y enlaces rápidos) y búsqueda
  const [filtro, setFiltro] = useState<Filtro>('ALL');
  const [searchTerm, setSearchTerm] = useState('');

  // Disponibilidad del horario elegido, guardada junto con el horario que la pidió: si el horario cambia, el dato
  // viejo deja de valer solo (se deriva al renderizar, sin limpiar estado dentro de un efecto)
  const [disponibilidad, setDisponibilidad] = useState<{
    clave: string;
    datos: AvailabilitySnapshot | null;
  } | null>(null);

  // Cart & expiry clock (Rule D11)
  const [cart, setCart] = useState<CartItem[]>([]);
  const [reasonNote, setReasonNote] = useState('');
  const [submitError, setSubmitError] = useState<unknown>(null);
  const [submittedCode, setSubmittedCode] = useState<string | null>(null);
  const [nowMs, setNowMs] = useState(() => Date.now());
  const [detail, setDetail] = useState<{ kind: 'product' | 'kit' | 'space'; id: number } | null>(
    null
  );
  const [brokenImages, setBrokenImages] = useState<Record<string, boolean>>({});

  // My reservations
  const [myReservations, setMyReservations] = useState<Reservation[]>([]);
  const [myRatings, setMyRatings] = useState<RatingItem[]>([]);
  const [loadingReservations, setLoadingReservations] = useState(true);
  const [reservationsError, setReservationsError] = useState<unknown>(null);

  // La bolsa de la barra superior muestra cuántos ítems hay; al salir (cerrar sesión) vuelve a cero
  useEffect(() => {
    onCartCountChange(cart.length);
  }, [cart.length, onCartCountChange]);

  useEffect(
    () => () => {
      onCartCountChange(0);
      onCartOpenChange(false);
    },
    [onCartCountChange, onCartOpenChange]
  );

  // Tick every second when cart has items to enforce 1-hour expiry (D11)
  useEffect(() => {
    if (cart.length === 0) return;
    const timer = window.setInterval(() => {
      const current = Date.now();
      setNowMs(current);
      setCart((prev) => prev.filter((item) => current - item.addedAt < ONE_HOUR_MS));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [cart.length]);

  // Solo se llama al montar: loadingCatalog ya empieza en true y catalogError en null
  const loadCatalog = useCallback(async () => {
    try {
      const [prodRes, assetRes, stockRes, kitRes, spaceRes] = await Promise.all([
        supabase.from('v_catalogo').select('*').order('name'),
        supabase.from('assets').select('*').order('id'),
        supabase.from('stock_items').select('*').order('id'),
        supabase.from('v_kits').select('*').order('name'),
        supabase.from('spaces').select('*').order('id'),
      ]);

      if (prodRes.error) throw prodRes.error;
      if (assetRes.error) throw assetRes.error;
      if (stockRes.error) throw stockRes.error;
      if (kitRes.error) throw kitRes.error;
      if (spaceRes.error) throw spaceRes.error;

      setProducts((prodRes.data || []) as CatalogProduct[]);
      setAssets((assetRes.data || []) as AssetUnit[]);
      setStockItems((stockRes.data || []) as StockItem[]);
      setKits((kitRes.data || []) as CatalogKit[]);
      setSpaces((spaceRes.data || []) as SpaceItem[]);
    } catch (err) {
      setCatalogError(err);
    } finally {
      setLoadingCatalog(false);
    }
  }, []);

  /** `silencioso`: refresca tras una acción sin volver a los esqueletos (la lista ya está a la vista) */
  const loadMyReservations = useCallback(async (silencioso = false) => {
    if (!silencioso) setLoadingReservations(true);
    try {
      const [resResult, ratingResult] = await Promise.all([
        supabase
          .from('reservations')
          // Los nombres de los ítems se completan aparte (lib/itemsReserva.ts): los embeds por clave foránea
          // fallaban con 400 cuando el seed del catálogo borraba esas claves
          .select('*, reservation_items(*)')
          .eq('user_id', profile.id)
          .order('created_at', { ascending: false }),
        api.get('/api/ratings'),
      ]);
      if (resResult.error) throw resResult.error;
      setMyReservations(await adjuntarNombresItems((resResult.data || []) as Reservation[]));
      setMyRatings((ratingResult?.ratings || []) as RatingItem[]);
      setReservationsError(null);
    } catch (err) {
      setReservationsError(err);
    } finally {
      setLoadingReservations(false);
    }
  }, [profile.id]);

  useEffect(() => {
    // Los cargadores son async: se inician desde una promesa para que ningún setState corra dentro del cuerpo
    // del efecto (react-hooks/set-state-in-effect).
    // loadMyReservations va en modo silencioso porque loadingReservations ya empieza en true.
    void Promise.resolve().then(() => Promise.all([loadCatalog(), loadMyReservations(true)]));
  }, [loadCatalog, loadMyReservations]);

  // Schedule validation
  const scheduleValidation = useMemo(() => {
    const { pickupDate, pickupTime, returnDate, returnTime, durationType } = schedule;
    if (!pickupDate || !returnDate || !pickupTime || !returnTime) {
      return { valid: false, pickupIso: null, returnIso: null, error: '' };
    }
    if (!isWeekdayDateStr(pickupDate) || !isWeekdayDateStr(returnDate)) {
      return { valid: false, pickupIso: null, returnIso: null, error: t.scheduleInvalidWeekend };
    }
    const pickupIso = toQuitoIso(pickupDate, pickupTime);
    const returnIso = toQuitoIso(returnDate, returnTime);
    if (!pickupIso || !returnIso) {
      return { valid: false, pickupIso: null, returnIso: null, error: t.scheduleInvalidWeekend };
    }
    const pMs = new Date(pickupIso).getTime();
    const rMs = new Date(returnIso).getTime();
    if (pMs < nowMs - 60_000) {
      return { valid: false, pickupIso: null, returnIso: null, error: t.scheduleInvalidPast };
    }
    if (rMs <= pMs) {
      return { valid: false, pickupIso: null, returnIso: null, error: t.scheduleInvalidOrder };
    }
    const diffDays = (rMs - pMs) / (24 * 60 * 60 * 1000);
    if (durationType === 'menos_de_un_mes' && diffDays > 31) {
      return { valid: false, pickupIso: null, returnIso: null, error: t.scheduleInvalidMonth };
    }
    return { valid: true, pickupIso, returnIso, error: '' };
  }, [schedule, t, nowMs]);

  // Consulta la disponibilidad cada vez que el horario pasa a ser válido
  const claveDisponibilidad =
    scheduleValidation.valid && scheduleValidation.pickupIso && scheduleValidation.returnIso
      ? `${scheduleValidation.pickupIso}|${scheduleValidation.returnIso}`
      : null;
  const availability =
    claveDisponibilidad && disponibilidad?.clave === claveDisponibilidad ? disponibilidad.datos : null;
  const loadingAvail = claveDisponibilidad !== null && disponibilidad?.clave !== claveDisponibilidad;

  useEffect(() => {
    if (!claveDisponibilidad) return;
    const [pickupIso, returnIso] = claveDisponibilidad.split('|');
    let cancelled = false;
    api
      .get(
        `/api/availability?pickup_at=${encodeURIComponent(pickupIso)}&return_at=${encodeURIComponent(returnIso)}`
      )
      .then((data) => {
        if (!cancelled) setDisponibilidad({ clave: claveDisponibilidad, datos: data as AvailabilitySnapshot });
      })
      .catch(() => {
        if (!cancelled) setDisponibilidad({ clave: claveDisponibilidad, datos: null });
      });

    return () => {
      cancelled = true;
    };
  }, [claveDisponibilidad]);

  const unavailableAssetIds = useMemo(
    () => new Set(availability?.unavailableAssetIds || []),
    [availability]
  );
  const unavailableSpaceIds = useMemo(
    () => new Set(availability?.unavailableSpaceIds || []),
    [availability]
  );
  const inCartAssetIds = useMemo(
    () => new Set(cart.filter((c) => c.asset_id).map((c) => Number(c.asset_id))),
    [cart]
  );

  // Ítems del carrito que chocan con reservas existentes en el horario elegido
  const conflictKeys = useMemo(() => {
    const keys = new Set<string>();
    if (!availability) return keys;
    for (const item of cart) {
      if (item.asset_id && unavailableAssetIds.has(Number(item.asset_id))) keys.add(item.cartKey);
      if (item.space_id && unavailableSpaceIds.has(Number(item.space_id))) keys.add(item.cartKey);
      if (item.stock_item_id) {
        const row = stockItems.find((s) => s.id === item.stock_item_id);
        const reserved = availability.reservedStockById[String(item.stock_item_id)] || 0;
        if (row && reserved + item.quantity > row.quantity) keys.add(item.cartKey);
      }
      if (item.kit_id) {
        const kit = kits.find((k) => k.id === item.kit_id);
        const reserved = availability.reservedKitsById[String(item.kit_id)] || 0;
        if (kit && reserved + item.quantity > Number(kit.available_count ?? 1)) keys.add(item.cartKey);
      }
    }
    return keys;
  }, [availability, cart, unavailableAssetIds, unavailableSpaceIds, stockItems, kits]);

  // Disponibilidad de un equipo: general sin horario; en el horario del carrito si ya hay uno
  function productInfo(product: CatalogProduct) {
    const productAssets = assets.filter((a) => a.product_id === product.id);
    const stockRow = stockItems.find((s) => s.product_id === product.id) || null;
    const isSerialized = productAssets.length > 0;
    let totalUnits = 0;
    let availableNow = 0;
    let maintenanceNote: string | null = null;
    if (isSerialized) {
      totalUnits = productAssets.length;
      availableNow = productAssets.filter(
        (a) => a.status === 'disponible' && !unavailableAssetIds.has(a.id) && !inCartAssetIds.has(a.id)
      ).length;
      const maintUnit = productAssets.find((a) => a.status === 'mantenimiento' && a.maintenance_note);
      if (availableNow === 0 && maintUnit?.maintenance_note) maintenanceNote = maintUnit.maintenance_note;
    } else if (stockRow) {
      totalUnits = stockRow.quantity;
      const reservedQty = availability?.reservedStockById[String(stockRow.id)] || 0;
      const inCartQty = cart
        .filter((c) => c.stock_item_id === stockRow.id)
        .reduce((sum, c) => sum + c.quantity, 0);
      availableNow = Math.max(0, stockRow.quantity - reservedQty - inCartQty);
    }
    return { productAssets, stockRow, isSerialized, totalUnits, availableNow, maintenanceNote };
  }

  function kitAvailable(kit: CatalogKit) {
    const reserved = availability?.reservedKitsById[String(kit.id)] || 0;
    const inCart = cart.filter((c) => c.kit_id === kit.id).reduce((s, c) => s + c.quantity, 0);
    return Math.max(0, Number(kit.available_count ?? 1) - reserved - inCart);
  }

  function spaceAvailable(space: SpaceItem) {
    return (
      space.status === 'disponible' &&
      !unavailableSpaceIds.has(space.id) &&
      !cart.some((c) => c.space_id === space.id)
    );
  }

  const categories = useMemo(() => {
    const set = new Set<string>();
    for (const p of products) {
      if (p.category) set.add(p.category);
    }
    return Array.from(set).sort();
  }, [products]);

  // Un icono distinto por categoría; el mismo en la tira, en las tarjetas sin foto y en el detalle
  const iconosCategoria = useMemo(() => asignarIconos(categories), [categories]);
  const iconoCategoria = (cat: string | null, size: number) =>
    dibujarIcono((cat && iconosCategoria.get(cat)) || Shapes, size);

  const query = searchTerm.trim().toLowerCase();
  const coincide = (...campos: (string | null | undefined)[]) =>
    !query || campos.some((c) => (c || '').toLowerCase().includes(query));
  // La categoría se busca por su nombre original y por el que se ve en el idioma activo
  const coincideProducto = (p: CatalogProduct) =>
    coincide(p.name, p.description, p.category, traducirCategoria(p.category, lang));

  function addItemToCart(newItem: Omit<CartItem, 'addedAt'>) {
    setSubmittedCode(null);
    setSubmitError(null);
    const addedAt = marcaDeTiempo();
    setNowMs(addedAt);
    setCart((prev) => {
      const idx = prev.findIndex((c) => c.cartKey === newItem.cartKey);
      if (idx >= 0) {
        // For stock/kit, update quantity or keep
        if (newItem.item_type === 'stock' || newItem.item_type === 'kit') {
          const updated = [...prev];
          updated[idx] = {
            ...updated[idx],
            quantity: updated[idx].quantity + newItem.quantity,
            addedAt,
          };
          return updated;
        }
        return prev;
      }
      return [...prev, { ...newItem, addedAt }];
    });
  }

  function removeCartItem(cartKey: string) {
    setCart((prev) => prev.filter((item) => item.cartKey !== cartKey));
    setSubmitError(null);
  }

  /** Envía la reserva; `true` si se creó. El deslizador de vidrio espera esta promesa. */
  async function handleSubmitReservation(): Promise<boolean> {
    if (!scheduleValidation.valid || !scheduleValidation.pickupIso || !scheduleValidation.returnIso) {
      return false;
    }
    if (cart.length === 0) return false;

    setSubmitError(null);
    setCart((prev) => prev.map((c) => ({ ...c, conflictError: undefined })));

    try {
      const payloadItems = cart.map((item) => ({
        item_type: item.item_type,
        product_id: item.product_id ?? null,
        asset_id: item.asset_id ?? null,
        stock_item_id: item.stock_item_id ?? null,
        kit_id: item.kit_id ?? null,
        space_id: item.space_id ?? null,
        quantity: item.quantity,
      }));

      // 1. Pre-validate against Express backend (Rules D3-D9, D13, D17)
      const validationRes = await api.post('/api/reservations/validate', {
        pickup_at: scheduleValidation.pickupIso,
        return_at: scheduleValidation.returnIso,
        duration_type: schedule.durationType,
        items: payloadItems,
      });

      const assignedItems = validationRes.assigned_items || payloadItems;

      // 2. Insert into public.reservations & public.reservation_items via Supabase RLS
      const { data: createdReservation, error: insResErr } = await supabase
        .from('reservations')
        .insert({
          user_id: profile.id,
          pickup_at: scheduleValidation.pickupIso,
          return_at: scheduleValidation.returnIso,
          duration_type: schedule.durationType,
          reason_note: reasonNote.trim() || null,
          status: 'en_revision',
        })
        .select('*')
        .single();

      if (insResErr || !createdReservation) {
        throw insResErr || new ErrorTraducible('errorCreateReservation');
      }

      const itemRows = assignedItems.map((it: Record<string, unknown>) => ({
        reservation_id: createdReservation.id,
        item_type: it.item_type,
        product_id: it.product_id || null,
        asset_id: it.asset_id || null,
        stock_item_id: it.stock_item_id || null,
        kit_id: it.kit_id || null,
        space_id: it.space_id || null,
        quantity: it.quantity || 1,
      }));

      const { error: insItemsErr } = await supabase
        .from('reservation_items')
        .insert(itemRows);

      if (insItemsErr) throw insItemsErr;

      // 3. Notificación bilingüe y correo de «Solicitud recibida» en el idioma activo
      await api.post(`/api/reservations/${createdReservation.id}/submitted`, { idioma: lang });

      setSubmittedCode(createdReservation.code);
      setCart([]);
      setReasonNote('');
      await Promise.all([loadMyReservations(), onRefreshNotifications()]);
      return true;
    } catch (err: unknown) {
      setSubmitError(err);
      return false;
    }
  }

  // Tarjeta de la tienda: categoría y nombre arriba, la foto limpia abajo; abre el detalle (D2)
  function renderTarjeta(card: Tarjeta, index?: number) {
    const imgBroken = !card.imageUrl || brokenImages[card.key];
    // Liquid Glass vivo (TarjetaVidrio): solo las tarjetas a la vista se dibujan (IntersectionObserver del
    // motor); su canto dobla y amplía las partículas que pasan por detrás. El botón de dentro ocupa toda la tarjeta.
    return (
      <TarjetaVidrio
        key={card.key}
        style={index !== undefined ? ({ '--n': Math.min(index, 11) } as CSSProperties) : undefined}
      >
        <button
          type="button"
          className="tarjeta-tienda"
          aria-label={formatT(t.viewDetails, { name: card.name })}
          onClick={card.onOpen}
        >
          <span className="tarjeta-tienda-texto">
            <span className="tarjeta-tienda-categoria">{card.eyebrow}</span>
            <span className="tarjeta-tienda-nombre">{card.name}</span>
            {card.locked ? (
              <span className="pill pill-neutro">
                <Lock size={14} aria-hidden="true" />
                {t.professorsOnly}
              </span>
            ) : (
              !card.available && <InventoryStatusPill status="no_disponible" lang={lang} isAdmin={false} />
            )}
          </span>
          <span className="tarjeta-tienda-foto">
            {imgBroken ? (
              <span className="tarjeta-tienda-respaldo">{card.icon}</span>
            ) : (
              <img
                src={card.imageUrl || ''}
                alt=""
                loading="lazy"
                onError={() => setBrokenImages((prev) => ({ ...prev, [card.key]: true }))}
              />
            )}
          </span>
        </button>
      </TarjetaVidrio>
    );
  }

  // ---- Datos de la tienda: tarjetas, estanterías, rejilla y tira de categorías ----
  const disponiblesPorProducto = new Map(products.map((p) => [p.id, productInfo(p).availableNow]));

  const tarjetaProducto = (product: CatalogProduct): Tarjeta => ({
    key: `p-${product.id}`,
    name: product.name,
    eyebrow: traducirCategoria(product.category, lang) || t.tabProducts,
    imageUrl: product.image_url,
    icon: iconoCategoria(product.category, 56),
    available: (disponiblesPorProducto.get(product.id) || 0) > 0,
    onOpen: () => setDetail({ kind: 'product', id: product.id }),
  });

  const tarjetaKit = (kit: CatalogKit): Tarjeta => ({
    key: `k-${kit.id}`,
    name: kit.name,
    eyebrow: t.tabKits,
    imageUrl: kit.image_url,
    icon: dibujarIcono(ICONO_KITS, 56),
    available: kitAvailable(kit) > 0,
    onOpen: () => setDetail({ kind: 'kit', id: kit.id }),
  });

  const tarjetaEspacio = (space: SpaceItem): Tarjeta => ({
    key: `s-${space.id}`,
    name: space.name,
    eyebrow: t.tabSpaces,
    imageUrl: space.image_url,
    icon: dibujarIcono(ICONO_ESPACIOS, 56),
    available: spaceAvailable(space),
    // D17: los estudiantes ven los espacios, pero solo los profesores los reservan
    locked: !isProfessor,
    onOpen: () => setDetail({ kind: 'space', id: space.id }),
  });

  const estaDisponible = (p: CatalogProduct) => (disponiblesPorProducto.get(p.id) || 0) > 0;
  const conHorario = scheduleValidation.valid;
  const vistaEstanterias = filtro === 'ALL' && !query;

  const estanterias = [
    {
      id: 'available',
      titulo: conHorario ? t.shelfFreeTitle : t.shelfAvailableTitle,
      subtitulo: conHorario ? t.shelfFreeSub : t.shelfAvailableSub,
      tarjetas: products.filter(estaDisponible).slice(0, 12).map(tarjetaProducto),
    },
    // Estanterías curadas: agrupan categorías reales por nombre; cada categoría suelta sigue en la tira y el buscador
    ...[
      { id: 'curada:camaras', titulo: t.shelfCamerasTitle, patron: /camara/ },
      { id: 'curada:optica-grip', titulo: t.shelfOpticsGripTitle, patron: /optica|grip|tripode/ },
    ].map((grupo) => {
      const items = products.filter((p) => grupo.patron.test(normalizar(p.category)));
      return {
        id: grupo.id,
        titulo: grupo.titulo,
        subtitulo: items.length === 1 ? t.shelfCountOne : formatT(t.shelfCountMany, { n: items.length }),
        tarjetas: items.map(tarjetaProducto),
      };
    }),
    { id: 'kits', titulo: `${t.tabKits}.`, subtitulo: t.shelfKitsSub, tarjetas: kits.map(tarjetaKit) },
    {
      id: 'spaces',
      titulo: `${t.tabSpaces}.`,
      subtitulo: t.shelfSpacesSub,
      tarjetas: spaces.map(tarjetaEspacio),
    },
  ].filter((e) => e.tarjetas.length > 0);

  const productosBuscados = products.filter(coincideProducto);
  let tituloRejilla: string = t.searchResultsTitle;
  let rejilla: Tarjeta[];
  if (filtro === 'kits') {
    tituloRejilla = `${t.tabKits}.`;
    rejilla = kits.filter((k) => coincide(k.name, k.description)).map(tarjetaKit);
  } else if (filtro === 'spaces') {
    tituloRejilla = `${t.tabSpaces}.`;
    rejilla = spaces.filter((s) => coincide(s.name, s.description)).map(tarjetaEspacio);
  } else if (filtro === 'available') {
    tituloRejilla = conHorario ? t.shelfFreeTitle : t.shelfAvailableTitle;
    rejilla = productosBuscados.filter(estaDisponible).map(tarjetaProducto);
  } else if (filtro.startsWith('cat:')) {
    const cat = filtro.slice(4);
    tituloRejilla = `${traducirCategoria(cat, lang)}.`;
    rejilla = productosBuscados.filter((p) => p.category === cat).map(tarjetaProducto);
  } else {
    rejilla = [
      ...productosBuscados.map(tarjetaProducto),
      ...kits.filter((k) => coincide(k.name, k.description)).map(tarjetaKit),
      ...spaces.filter((s) => coincide(s.name, s.description)).map(tarjetaEspacio),
    ];
  }

  const chips: { id: Filtro; label: string; icon: ReactNode }[] = [
    { id: 'ALL', label: t.categoryAll, icon: dibujarIcono(ICONO_TODOS, 30) },
    // El id conserva el nombre de la base (clave del filtro); solo la etiqueta se traduce
    ...categories.map((cat) => ({
      id: `cat:${cat}` as Filtro,
      label: traducirCategoria(cat, lang),
      icon: iconoCategoria(cat, 30),
    })),
    ...(kits.length > 0
      ? [{ id: 'kits' as Filtro, label: t.tabKits, icon: dibujarIcono(ICONO_KITS, 30) }]
      : []),
    ...(spaces.length > 0
      ? [{ id: 'spaces' as Filtro, label: t.tabSpaces, icon: dibujarIcono(ICONO_ESPACIOS, 30) }]
      : []),
  ];


  const reservasActivas = myReservations.filter((r) => ESTADOS_ACTIVOS.has(r.status)).length;
  const textoActivas =
    reservasActivas === 0
      ? t.heroActiveNone
      : reservasActivas === 1
        ? t.heroActiveOne
        : formatT(t.heroActiveMany, { n: reservasActivas });

  function limpiarFiltros() {
    setFiltro('ALL');
    setSearchTerm('');
  }

  function renderDetail() {
    if (!detail) return null;
    const close = () => setDetail(null);
    const lockedBlocked = isBlocked ? t.blockedBannerTitle : null;

    if (detail.kind === 'product') {
      const product = products.find((p) => p.id === detail.id);
      if (!product) return null;
      const info = productInfo(product);
      return (
        <ItemDetailModal
          key={`p-${product.id}`}
          lang={lang}
          title={product.name}
          imageUrl={brokenImages[`p-${product.id}`] ? null : product.image_url}
          fallbackIcon={iconoCategoria(product.category, 56)}
          category={traducirCategoria(product.category, lang) || t.tabProducts}
          description={product.description}
          maintenanceNote={info.maintenanceNote}
          availableNow={info.availableNow}
          total={info.totalUnits}
          units={info.isSerialized ? info.productAssets : undefined}
          unavailableAssetIds={unavailableAssetIds}
          inCartAssetIds={inCartAssetIds}
          maxQuantity={info.isSerialized ? undefined : info.availableNow}
          lockedReason={lockedBlocked}
          onClose={close}
          onAdd={({ unit, quantity }) => {
            if (unit) {
              addItemToCart({
                cartKey: `asset-${unit.id}`,
                item_type: 'asset',
                product_id: unit.product_id,
                asset_id: unit.id,
                name: unit.name,
                subtitle: unit.serial_number ? `S/N: ${unit.serial_number}` : undefined,
                quantity: 1,
              });
            } else if (info.stockRow) {
              addItemToCart({
                cartKey: `stock-${info.stockRow.id}`,
                item_type: 'stock',
                product_id: product.id,
                stock_item_id: info.stockRow.id,
                name: product.name,
                quantity,
              });
            }
          }}
        />
      );
    }

    if (detail.kind === 'kit') {
      const kit = kits.find((k) => k.id === detail.id);
      if (!kit) return null;
      return (
        <ItemDetailModal
          key={`k-${kit.id}`}
          lang={lang}
          title={kit.name}
          imageUrl={brokenImages[`k-${kit.id}`] ? null : kit.image_url}
          fallbackIcon={dibujarIcono(ICONO_KITS, 56)}
          category={t.tabKits}
          description={kit.description}
          extra={
            kit.items && kit.items.length > 0 ? (
              <p className="helper-text">
                <strong>{t.kitIncludes}</strong>{' '}
                {kit.items.map((ki) => `${ki.quantity}× ${ki.product}`).join(', ')}
              </p>
            ) : null
          }
          availableNow={kitAvailable(kit)}
          total={Number(kit.available_count ?? 1)}
          lockedReason={lockedBlocked}
          onClose={close}
          onAdd={() => {
            addItemToCart({
              cartKey: `kit-${kit.id}`,
              item_type: 'kit',
              kit_id: kit.id,
              name: kit.name,
              quantity: 1,
            });
          }}
        />
      );
    }

    const space = spaces.find((sp) => sp.id === detail.id);
    if (!space) return null;
    const free = spaceAvailable(space);
    return (
      <ItemDetailModal
        key={`s-${space.id}`}
        lang={lang}
        title={space.name}
        imageUrl={brokenImages[`s-${space.id}`] ? null : space.image_url}
        fallbackIcon={dibujarIcono(ICONO_ESPACIOS, 56)}
        category={t.tabSpaces}
        description={space.description}
        maintenanceNote={space.status === 'mantenimiento' ? space.maintenance_note : null}
        availableNow={free ? 1 : 0}
        total={1}
        lockedReason={!isProfessor ? t.professorsOnly : lockedBlocked}
        onClose={close}
        onAdd={() => {
          addItemToCart({
            cartKey: `space-${space.id}`,
            item_type: 'space',
            space_id: space.id,
            name: space.name,
            quantity: 1,
          });
        }}
      />
    );
  }

  return (
    <div className="page-wrap stack-lg">
      {isBlocked && profile.blocked_until && (
        <div className="banner banner-error" role="alert">
          <AlertTriangle size={22} aria-hidden="true" style={{ flexShrink: 0 }} />
          <div>
            <strong>{t.blockedBannerTitle}.</strong> {t.blockedBannerBody}{' '}
            <strong>{formatShortDate(profile.blocked_until, lang)}</strong>.
            {profile.block_reason ? ` (${traducirMotivoBloqueo(profile.block_reason, lang)})` : ''}
          </div>
        </div>
      )}

      {activeTab === 'reservations' ? (
        <MyReservationsView
          lang={lang}
          reservations={myReservations}
          ratings={myRatings}
          loading={loadingReservations}
          errorMsg={mensajeError(reservationsError, lang, 'errorLoadReservations')}
          onRefresh={() => loadMyReservations(true)}
        />
      ) : (
        <>
          {/* Encabezado editorial: titular en dos tonos y, a la derecha, horario de atención y reservas */}
          <header className="tienda-hero">
            <h1 className="tienda-hero-titulo">
              <span>{t.heroTitle}</span> <span className="titular-gris">{t.heroSubtitle}</span>
            </h1>
            <div className="tienda-hero-asistencia">
              <span className="tienda-hero-etiqueta">
                <Clock size={16} aria-hidden="true" />
                {t.heroHoursLabel}
              </span>
              <strong className="num">{t.heroHours}</strong>
              <span className="helper-text tienda-hero-estado">{loadingReservations ? '' : textoActivas}</span>
              <BotonVidrio
                tamano="compacto"
                icono={<ArrowRight size={16} aria-hidden="true" />}
                iconoAlFinal
                onClick={() => onChangeTab('reservations')}
              >
                {t.navMyReservations}
              </BotonVidrio>
            </div>
          </header>

          {/* Catálogo limpio: foto y nombre; el detalle y el horario viven en el modal y el carrito (D2) */}
          <section className="tienda-catalogo stack-lg" aria-label={t.navCatalog}>
            <div className="stack-md">
              <nav className="tira-categorias" aria-label={t.categoriesLabel}>
                {chips.map((chip) => (
                  <button
                    key={chip.id}
                    type="button"
                    className="categoria-chip"
                    aria-pressed={filtro === chip.id}
                    onClick={() => setFiltro(chip.id)}
                  >
                    <span className="categoria-chip-caja">{chip.icon}</span>
                    <span className="categoria-chip-texto">{chip.label}</span>
                  </button>
                ))}
              </nav>

              {/* Buscador de vidrio (GlassInput). La «×» vive dentro del campo (ranura end) y solo aparece con texto;
                  borra solo el texto y la categoría elegida se mantiene. El conteo vive en el titular de la rejilla. */}
              <GlassInput
                size="lg"
                tint={0.88}
                type="search"
                className={`buscador-vidrio ${BUSCADOR_ANCHO}`}
                inputClassName={BUSCADOR_TEXTO}
                start={<Search aria-hidden="true" />}
                aria-label={t.searchPlaceholder}
                placeholder={t.searchPlaceholder}
                clearable={false}
                end={
                  searchTerm.trim().length > 0 ? (
                    <button
                      type="button"
                      className="buscador-limpiar"
                      aria-label={t.searchClear}
                      onClick={(evento) => {
                        setSearchTerm('');
                        evento.currentTarget.closest('.buscador-vidrio')?.querySelector('input')?.focus();
                      }}
                    >
                      <X aria-hidden="true" />
                    </button>
                  ) : undefined
                }
                value={searchTerm}
                onValueChange={(valor) => setSearchTerm(valor)}
              />
            </div>

            {Boolean(catalogError) && (
              <div className="banner banner-error" role="alert">
                <AlertCircle size={18} aria-hidden="true" />
                <span>{mensajeError(catalogError, lang, 'errorLoadCatalog')}</span>
              </div>
            )}

            {loadingCatalog ? (
              <div className="estante" aria-hidden="true">
                <div className="skeleton tienda-esqueleto-titulo" />
                <div className="estante-pista">
                  {[1, 2, 3, 4].map((idx) => (
                    <div key={idx} className="tarjeta-tienda tarjeta-esqueleto">
                      <span className="tarjeta-tienda-texto">
                        <span className="skeleton" style={{ height: '14px', width: '40%' }} />
                        <span className="skeleton" style={{ height: '24px', width: '80%' }} />
                      </span>
                      <span className="tarjeta-tienda-foto">
                        <span className="skeleton" style={{ height: '100%', width: '100%' }} />
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            ) : (
              <div
                key={`${filtro}-${vistaEstanterias ? 'estantes' : 'rejilla'}`}
                className={`tienda-vista ${loadingAvail ? 'cargando' : ''}`}
                aria-busy={loadingAvail}
              >
                {vistaEstanterias ? (
                  estanterias.length === 0 ? (
                    <div className="card">
                      <p className="helper-text">{t.noItemsMatch}</p>
                    </div>
                  ) : (
                    <div className="stack-lg">
                      {estanterias.map((estante) => (
                        <Estante
                          key={estante.id}
                          titulo={estante.titulo}
                          subtitulo={estante.subtitulo}
                          prevLabel={t.shelfPrev}
                          nextLabel={t.shelfNext}
                        >
                          {estante.tarjetas.map((card) => renderTarjeta(card))}
                        </Estante>
                      ))}
                    </div>
                  )
                ) : (
                  <section className="stack-md" aria-label={tituloRejilla}>
                    <h2 className="titular-dos-tonos">
                      <span>{tituloRejilla}</span>{' '}
                      <span className="titular-gris num">
                        {rejilla.length === 1 ? t.resultsOne : formatT(t.resultsMany, { n: rejilla.length })}
                      </span>
                    </h2>
                    {rejilla.length === 0 ? (
                      <div className="card stack-sm">
                        <p className="helper-text">{t.noItemsMatch}</p>
                        <div>
                          <BotonVidrio tamano="compacto" onClick={limpiarFiltros}>
                            {t.clearFilters}
                          </BotonVidrio>
                        </div>
                      </div>
                    ) : (
                      <div className="tienda-rejilla">
                        {rejilla.map((card, index) => renderTarjeta(card, index))}
                      </div>
                    )}
                  </section>
                )}
              </div>
            )}
          </section>
        </>
      )}

      {/* Mobile bottom cart bar */}
      {activeTab === 'catalog' && (
        <div className="cart-mobile-bar">
          <div className="row-wrap" style={{ gap: 'var(--espacio-2)' }}>
            <ShoppingCart size={20} aria-hidden="true" />
            {/* Solo el conteo: el botón de al lado ya dice «Tu reserva» (antes se partía en dos líneas en EN) */}
            <strong>{cart.length === 1 ? t.cartBarOne : formatT(t.cartBarMany, { n: cart.length })}</strong>
          </div>
          <BotonVidrio
            variante="primario"
            tamano="compacto"
            data-carrito-destino
            onClick={() => onCartOpenChange(true)}
          >
            {t.cartTitle}
          </BotonVidrio>
        </div>
      )}

      {/* Carrito aparte: panel que se desliza desde la derecha (hoja inferior en el celular) */}
      {cartOpen && (
        <CarritoHoja title={t.cartTitle} closeLabel={t.close} onClose={() => onCartOpenChange(false)}>
            <CartPanel
              lang={lang}
              items={cart}
              pickupIso={scheduleValidation.pickupIso}
              returnIso={scheduleValidation.returnIso}
              schedule={<ScheduleFields lang={lang} idPrefix="hoja" value={schedule} onChange={updateSchedule} />}
              scheduleError={scheduleValidation.error}
              checkingAvailability={loadingAvail}
              conflictKeys={conflictKeys}
              reasonNote={reasonNote}
              onChangeReason={setReasonNote}
              onRemoveItem={removeCartItem}
              onSubmit={handleSubmitReservation}
              submitError={mensajeError(submitError, lang, 'errorCreateReservation')}
              submittedCode={submittedCode}
              onNewReservation={() => {
                setSubmittedCode(null);
                onCartOpenChange(false);
                onChangeTab('reservations');
              }}
              isBlocked={isBlocked}
              nowMs={nowMs}
            />
        </CarritoHoja>
      )}

      {renderDetail()}
    </div>
  );
}

/**
 * Carrito aparte: en escritorio, panel blanco que entra desde la derecha (280 ms, --curva-panel) y sale en 160 ms;
 * en el celular, hoja inferior. Se cierra con Escape, tocando fuera o con «Cerrar».
 */
function CarritoHoja({
  title,
  closeLabel,
  onClose,
  children,
}: {
  title: string;
  closeLabel: string;
  onClose: () => void;
  children: ReactNode;
}) {
  const { cerrando, cerrar } = useCierreAnimado(onClose);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') cerrar();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [cerrar]);

  return (
    <div
      className="modal-backdrop carrito-velo"
      role="presentation"
      data-cerrando={cerrando || undefined}
      onClick={(e) => {
        if (e.target === e.currentTarget) cerrar();
      }}
    >
      <div className="modal-panel carrito-panel stack-md" role="dialog" aria-modal="true" aria-label={title}>
        {/* El título visible lo pone el propio carrito; aquí solo queda «Cerrar», en su propia fila */}
        <div className="row-wrap carrito-cerrar-fila">
          <BotonVidrio tamano="compacto" icono={<X size={16} aria-hidden="true" />} onClick={() => cerrar()}>
            {closeLabel}
          </BotonVidrio>
        </div>
        {children}
      </div>
    </div>
  );
}

/**
 * Estantería horizontal: título en dos tonos y un carril con scroll-snap.
 * Las flechas aparecen con ratón (hover o foco) y se ocultan en los extremos; en el celular se desliza con el dedo.
 */
function Estante({
  titulo,
  subtitulo,
  prevLabel,
  nextLabel,
  children,
}: {
  titulo: string;
  subtitulo: string;
  prevLabel: string;
  nextLabel: string;
  children: ReactNode;
}) {
  const tituloId = useId();
  const pistaRef = useRef<HTMLDivElement>(null);
  const [bordes, setBordes] = useState({ inicio: true, fin: true });

  const medir = useCallback(() => {
    const el = pistaRef.current;
    if (!el) return;
    const inicio = el.scrollLeft <= 4;
    const fin = el.scrollLeft + el.clientWidth >= el.scrollWidth - 4;
    setBordes((prev) => (prev.inicio === inicio && prev.fin === fin ? prev : { inicio, fin }));
  }, []);

  // El observador mide al montar y cada vez que cambia el ancho (sin setState síncrono en el efecto)
  useEffect(() => {
    const el = pistaRef.current;
    if (!el) return;
    const observador = new ResizeObserver(medir);
    observador.observe(el);
    return () => observador.disconnect();
  }, [medir]);

  const desplazar = (direccion: 1 | -1) => {
    const el = pistaRef.current;
    if (!el) return;
    const reducido = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    el.scrollBy({ left: direccion * el.clientWidth * 0.85, behavior: reducido ? 'auto' : 'smooth' });
  };

  return (
    <section className="estante" aria-labelledby={tituloId}>
      <h2 id={tituloId} className="titular-dos-tonos">
        <span>{titulo}</span> <span className="titular-gris">{subtitulo}</span>
      </h2>
      <div className="estante-marco">
        <div ref={pistaRef} className="estante-pista" onScroll={medir}>
          {children}
        </div>
        <BotonVidrio
          soloIcono
          className="estante-flecha estante-flecha-prev"
          icono={<ChevronLeft size={22} aria-hidden="true" />}
          aria-label={prevLabel}
          disabled={bordes.inicio}
          onClick={() => desplazar(-1)}
        />
        <BotonVidrio
          soloIcono
          className="estante-flecha estante-flecha-next"
          icono={<ChevronRight size={22} aria-hidden="true" />}
          aria-label={nextLabel}
          disabled={bordes.fin}
          onClick={() => desplazar(1)}
        />
      </div>
    </section>
  );
}
