import { useCallback, useEffect, useMemo, useState, type CSSProperties, type ReactNode } from 'react';
import {
  AlertCircle,
  AlertTriangle,
  Building2,
  Camera,
  Lock,
  Package,
  Search,
  ShoppingCart,
} from 'lucide-react';
import { formatT, translations } from '../i18n/translations';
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
import { CartPanel } from './CartPanel';
import { MyReservationsView } from './MyReservationsView';
import { InventoryStatusPill } from './StatusPill';
import { ItemDetailModal } from './ItemDetailModal';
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
}

const ONE_HOUR_MS = 60 * 60 * 1000;

export function StudentDashboard({
  lang,
  profile,
  isProfessor,
  isBlocked,
  activeTab,
  onChangeTab,
  onRefreshNotifications,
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
  const [catalogError, setCatalogError] = useState('');

  // Filters
  const [catalogSection, setCatalogSection] = useState<'products' | 'kits' | 'spaces'>('products');
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('ALL');

  // Availability snapshot for chosen slot
  const [availability, setAvailability] = useState<AvailabilitySnapshot | null>(null);
  const [loadingAvail, setLoadingAvail] = useState(false);

  // Cart & expiry clock (Rule D11)
  const [cart, setCart] = useState<CartItem[]>([]);
  const [reasonNote, setReasonNote] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState('');
  const [submittedCode, setSubmittedCode] = useState<string | null>(null);
  const [mobileCartOpen, setMobileCartOpen] = useState(false);
  const [nowMs, setNowMs] = useState(() => Date.now());
  const [detail, setDetail] = useState<{ kind: 'product' | 'kit' | 'space'; id: number } | null>(
    null
  );
  const [brokenImages, setBrokenImages] = useState<Record<string, boolean>>({});

  // My reservations
  const [myReservations, setMyReservations] = useState<Reservation[]>([]);
  const [myRatings, setMyRatings] = useState<RatingItem[]>([]);
  const [loadingReservations, setLoadingReservations] = useState(false);
  const [reservationsError, setReservationsError] = useState('');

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

  const loadCatalog = useCallback(async () => {
    setLoadingCatalog(true);
    setCatalogError('');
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
      setCatalogError(err instanceof Error ? err.message : String(err));
    } finally {
      setLoadingCatalog(false);
    }
  }, []);

  const loadMyReservations = useCallback(async () => {
    setLoadingReservations(true);
    setReservationsError('');
    try {
      const [resResult, ratingResult] = await Promise.all([
        supabase
          .from('reservations')
          .select(
            `*, reservation_items(*, products:product_id(id,name), assets:asset_id(id,name,serial_number), stock_items:stock_item_id(id,name), kits:kit_id(id,name), spaces:space_id(id,name))`
          )
          .eq('user_id', profile.id)
          .order('created_at', { ascending: false }),
        api.get('/api/ratings'),
      ]);
      if (resResult.error) throw resResult.error;
      setMyReservations((resResult.data || []) as Reservation[]);
      setMyRatings((ratingResult?.ratings || []) as RatingItem[]);
    } catch (err) {
      setReservationsError(err instanceof Error ? err.message : String(err));
    } finally {
      setLoadingReservations(false);
    }
  }, [profile.id]);

  useEffect(() => {
    loadCatalog();
    loadMyReservations();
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
    if (pMs < Date.now() - 60_000) {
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
  }, [schedule, t]);

  // Fetch availability whenever schedule becomes valid
  useEffect(() => {
    if (!scheduleValidation.valid || !scheduleValidation.pickupIso || !scheduleValidation.returnIso) {
      setAvailability(null);
      setLoadingAvail(false);
      return;
    }
    let cancelled = false;
    setLoadingAvail(true);
    api
      .get(
        `/api/availability?pickup_at=${encodeURIComponent(scheduleValidation.pickupIso)}&return_at=${encodeURIComponent(scheduleValidation.returnIso)}`
      )
      .then((data) => {
        if (!cancelled) setAvailability(data as AvailabilitySnapshot);
      })
      .catch(() => {
        if (!cancelled) setAvailability(null);
      })
      .finally(() => {
        if (!cancelled) setLoadingAvail(false);
      });

    return () => {
      cancelled = true;
    };
  }, [scheduleValidation.valid, scheduleValidation.pickupIso, scheduleValidation.returnIso]);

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

  const filteredProducts = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return products.filter((p) => {
      if (selectedCategory !== 'ALL' && p.category !== selectedCategory) return false;
      if (!q) return true;
      return (
        p.name.toLowerCase().includes(q) ||
        (p.description || '').toLowerCase().includes(q) ||
        (p.category || '').toLowerCase().includes(q)
      );
    });
  }, [products, searchTerm, selectedCategory]);

  const filteredKits = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return kits.filter(
      (k) => !q || k.name.toLowerCase().includes(q) || (k.description || '').toLowerCase().includes(q)
    );
  }, [kits, searchTerm]);

  const filteredSpaces = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return spaces.filter(
      (s) => !q || s.name.toLowerCase().includes(q) || (s.description || '').toLowerCase().includes(q)
    );
  }, [spaces, searchTerm]);

  function addItemToCart(newItem: Omit<CartItem, 'addedAt'>) {
    setSubmittedCode(null);
    setSubmitError('');
    const addedAt = Date.now();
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
    setSubmitError('');
  }

  async function handleSubmitReservation() {
    if (!scheduleValidation.valid || !scheduleValidation.pickupIso || !scheduleValidation.returnIso) {
      return;
    }
    if (cart.length === 0) return;

    setSubmitting(true);
    setSubmitError('');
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
        throw insResErr || new Error('No se pudo crear la reserva.');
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

      // 3. Record bilingual confirmation notification
      await api.post(`/api/reservations/${createdReservation.id}/submitted`, {});

      setSubmittedCode(createdReservation.code);
      setCart([]);
      setReasonNote('');
      await Promise.all([loadMyReservations(), onRefreshNotifications()]);
    } catch (err: unknown) {
      const apiErr = err as { message?: string; messageEn?: string };
      const msg =
        lang === 'en' && apiErr?.messageEn
          ? apiErr.messageEn
          : apiErr?.message || String(err);
      setSubmitError(msg);
    } finally {
      setSubmitting(false);
    }
  }

  function renderCard(card: {
    key: string;
    name: string;
    imageUrl: string | null;
    icon: ReactNode;
    available: boolean;
    locked?: boolean;
    onOpen: () => void;
  }) {
    const imgBroken = !card.imageUrl || brokenImages[card.key];
    return (
      <button
        key={card.key}
        type="button"
        className="item-card"
        aria-label={formatT(t.viewDetails, { name: card.name })}
        onClick={card.onOpen}
      >
        <div className="item-media">
          {imgBroken ? (
            <div className="item-media-fallback">{card.icon}</div>
          ) : (
            <img
              src={card.imageUrl || ''}
              alt=""
              loading="lazy"
              onError={() => setBrokenImages((prev) => ({ ...prev, [card.key]: true }))}
            />
          )}
          {card.locked ? (
            <span className="pill pill-neutro item-insignia">
              <Lock size={12} aria-hidden="true" />
              {t.professorsOnly}
            </span>
          ) : (
            !card.available && (
              <span className="item-insignia">
                <InventoryStatusPill status="no_disponible" lang={lang} isAdmin={false} />
              </span>
            )
          )}
        </div>
        <div className="item-body">
          <h3>{card.name}</h3>
        </div>
      </button>
    );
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
          fallbackIcon={<Camera size={56} aria-hidden="true" />}
          category={product.category || t.tabProducts}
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
            close();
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
          fallbackIcon={<Package size={56} aria-hidden="true" />}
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
            close();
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
        fallbackIcon={<Building2 size={56} aria-hidden="true" />}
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
          close();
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
            {profile.block_reason ? ` (${profile.block_reason})` : ''}
          </div>
        </div>
      )}

      {activeTab === 'reservations' ? (
        <MyReservationsView
          lang={lang}
          reservations={myReservations}
          ratings={myRatings}
          loading={loadingReservations}
          errorMsg={reservationsError}
          onRefresh={loadMyReservations}
        />
      ) : (
        <div className="catalog-layout">
          <div className="stack-lg">
            {/* Catálogo limpio: foto y nombre; el detalle y el horario viven en el modal y el carrito */}
            <section className="stack-md">
              <div className="row-between">
                <div
                  className="seg-tabs"
                  role="tablist"
                  aria-label={t.navCatalog}
                  style={
                    {
                      '--activo': ['products', 'kits', 'spaces'].indexOf(catalogSection),
                    } as CSSProperties
                  }
                >
                  <button
                    type="button"
                    role="tab"
                    aria-selected={catalogSection === 'products'}
                    className={`seg-tab ${catalogSection === 'products' ? 'active' : ''}`}
                    onClick={() => setCatalogSection('products')}
                  >
                    {t.tabProducts} ({products.length})
                  </button>
                  <button
                    type="button"
                    role="tab"
                    aria-selected={catalogSection === 'kits'}
                    className={`seg-tab ${catalogSection === 'kits' ? 'active' : ''}`}
                    onClick={() => setCatalogSection('kits')}
                  >
                    {t.tabKits} ({kits.length})
                  </button>
                  <button
                    type="button"
                    role="tab"
                    aria-selected={catalogSection === 'spaces'}
                    className={`seg-tab ${catalogSection === 'spaces' ? 'active' : ''}`}
                    onClick={() => setCatalogSection('spaces')}
                  >
                    {t.tabSpaces} ({spaces.length})
                  </button>
                </div>

                <div className="row-wrap" style={{ flex: '1 1 280px', justifyContent: 'flex-end' }}>
                  <div style={{ position: 'relative', flex: '1 1 220px', maxWidth: '300px' }}>
                    <Search
                      size={16}
                      aria-hidden="true"
                      style={{
                        position: 'absolute',
                        left: '12px',
                        top: '50%',
                        transform: 'translateY(-50%)',
                        color: 'var(--color-texto-secundario)',
                      }}
                    />
                    <input
                      type="search"
                      className="input"
                      style={{ paddingLeft: '36px' }}
                      aria-label={t.searchPlaceholder}
                      placeholder={t.searchPlaceholder}
                      value={searchTerm}
                      onChange={(e) => setSearchTerm(e.target.value)}
                    />
                  </div>

                  {catalogSection === 'products' && (
                    <select
                      className="select"
                      style={{ width: 'auto', minWidth: '180px' }}
                      aria-label={t.allCategories}
                      value={selectedCategory}
                      onChange={(e) => setSelectedCategory(e.target.value)}
                    >
                      <option value="ALL">{t.allCategories}</option>
                      {categories.map((cat) => (
                        <option key={cat} value={cat}>
                          {cat}
                        </option>
                      ))}
                    </select>
                  )}
                </div>
              </div>

              {catalogError && (
                <div className="banner banner-error" role="alert">
                  <AlertCircle size={18} aria-hidden="true" />
                  <span>{catalogError}</span>
                </div>
              )}

              {loadingCatalog ? (
                <div className="items-grid">
                  {[1, 2, 3, 4, 5, 6].map((idx) => (
                    <div key={idx} className="item-card">
                      <div className="item-media skeleton" />
                      <div className="item-body">
                        <div className="skeleton" style={{ height: '20px', width: '70%' }} />
                      </div>
                    </div>
                  ))}
                </div>
              ) : catalogSection === 'products' ? (
                filteredProducts.length === 0 ? (
                  <div className="card stack-sm">
                    <p className="helper-text">{t.noItemsMatch}</p>
                    <div>
                      <button
                        type="button"
                        className="btn btn-secondary btn-sm"
                        onClick={() => {
                          setSearchTerm('');
                          setSelectedCategory('ALL');
                        }}
                      >
                        {t.clearFilters}
                      </button>
                    </div>
                  </div>
                ) : (
                  <div
                    className={`items-grid ${loadingAvail ? 'cargando' : ''}`}
                    aria-busy={loadingAvail}
                    key={`${catalogSection}-${selectedCategory}`}
                  >
                    {filteredProducts.map((product) =>
                      renderCard({
                        key: `p-${product.id}`,
                        name: product.name,
                        imageUrl: product.image_url,
                        icon: <Camera size={40} aria-hidden="true" />,
                        available: productInfo(product).availableNow > 0,
                        onOpen: () => setDetail({ kind: 'product', id: product.id }),
                      })
                    )}
                  </div>
                )
              ) : catalogSection === 'kits' ? (
                filteredKits.length === 0 ? (
                  <div className="card">
                    <p className="helper-text">{t.noItemsMatch}</p>
                  </div>
                ) : (
                  <div
                    className={`items-grid ${loadingAvail ? 'cargando' : ''}`}
                    aria-busy={loadingAvail}
                    key={`${catalogSection}-${selectedCategory}`}
                  >
                    {filteredKits.map((kit) =>
                      renderCard({
                        key: `k-${kit.id}`,
                        name: kit.name,
                        imageUrl: kit.image_url,
                        icon: <Package size={40} aria-hidden="true" />,
                        available: kitAvailable(kit) > 0,
                        onOpen: () => setDetail({ kind: 'kit', id: kit.id }),
                      })
                    )}
                  </div>
                )
              ) : filteredSpaces.length === 0 ? (
                <div className="card">
                  <p className="helper-text">{t.noItemsMatch}</p>
                </div>
              ) : (
                <div
                  className={`items-grid ${loadingAvail ? 'cargando' : ''}`}
                  aria-busy={loadingAvail}
                  key={`${catalogSection}-${selectedCategory}`}
                >
                  {filteredSpaces.map((space) =>
                    renderCard({
                      key: `s-${space.id}`,
                      name: space.name,
                      imageUrl: space.image_url,
                      icon: <Building2 size={40} aria-hidden="true" />,
                      available: spaceAvailable(space),
                      // D17: los estudiantes ven los espacios, pero solo los profesores los reservan
                      locked: !isProfessor,
                      onOpen: () => setDetail({ kind: 'space', id: space.id }),
                    })
                  )}
                </div>
              )}
            </section>
          </div>

          {/* Desktop sticky cart */}
          <aside className="cart-desktop" aria-label={t.cartTitle}>
            <CartPanel
              lang={lang}
              items={cart}
              pickupIso={scheduleValidation.pickupIso}
              returnIso={scheduleValidation.returnIso}
              schedule={<ScheduleFields lang={lang} idPrefix="carrito" value={schedule} onChange={updateSchedule} />}
              scheduleError={scheduleValidation.error}
              checkingAvailability={loadingAvail}
              conflictKeys={conflictKeys}
              reasonNote={reasonNote}
              onChangeReason={setReasonNote}
              onRemoveItem={removeCartItem}
              onSubmit={handleSubmitReservation}
              submitting={submitting}
              submitError={submitError}
              submittedCode={submittedCode}
              onNewReservation={() => {
                setSubmittedCode(null);
                onChangeTab('reservations');
              }}
              isBlocked={isBlocked}
              nowMs={nowMs}
            />
          </aside>
        </div>
      )}

      {/* Mobile bottom cart bar */}
      {activeTab === 'catalog' && (
        <div className="cart-mobile-bar">
          <div className="row-wrap" style={{ gap: 'var(--espacio-2)' }}>
            <ShoppingCart size={20} aria-hidden="true" />
            <strong>{formatT(t.cartItemsCount, { n: cart.length })}</strong>
          </div>
          <button
            type="button"
            className="btn btn-primary btn-sm"
            onClick={() => setMobileCartOpen(true)}
          >
            {t.cartTitle}
          </button>
        </div>
      )}

      {/* Mobile cart sheet modal */}
      {mobileCartOpen && (
        <CarritoHoja title={t.cartTitle} closeLabel={t.close} onClose={() => setMobileCartOpen(false)}>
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
              submitting={submitting}
              submitError={submitError}
              submittedCode={submittedCode}
              onNewReservation={() => {
                setSubmittedCode(null);
                setMobileCartOpen(false);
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

/** Hoja del carrito en el celular: sube desde abajo y baja al cerrar (Escape, tocar fuera o «Cerrar»). */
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
      className="modal-backdrop"
      role="presentation"
      data-cerrando={cerrando || undefined}
      onClick={(e) => {
        if (e.target === e.currentTarget) cerrar();
      }}
    >
      <div className="modal-panel stack-md" role="dialog" aria-modal="true" aria-label={title}>
        {/* El título visible lo pone el propio carrito; aquí solo queda «Cerrar» */}
        <div className="row-wrap" style={{ justifyContent: 'flex-end', marginBottom: 'calc(-1 * var(--espacio-4))' }}>
          <button type="button" className="btn btn-text btn-sm" onClick={() => cerrar()}>
            {closeLabel}
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}

