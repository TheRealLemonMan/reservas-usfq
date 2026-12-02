import { useCallback, useEffect, useMemo, useState, type CSSProperties } from 'react';
import {
  AlertCircle,
  AlertTriangle,
  Building2,
  CalendarClock,
  Camera,
  CheckCircle2,
  Lock,
  Package,
  Search,
  ShoppingCart,
  Wrench,
} from 'lucide-react';
import { formatT, translations } from '../i18n/translations';
import { api } from '../lib/api.js';
import {
  formatShortDate,
  getTodayQuitoDateStr,
  isWeekdayDateStr,
  QUITO_TIME_SLOTS,
  toQuitoIso,
} from '../lib/dateFormat';
import { supabase } from '../lib/supabase.js';
import type {
  AssetUnit,
  AvailabilitySnapshot,
  CartItem,
  CatalogKit,
  CatalogProduct,
  DurationType,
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
import { UnitPickerModal } from './UnitPickerModal';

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

  // Date-first state (Rule D2)
  const todayStr = getTodayQuitoDateStr();
  const [pickupDate, setPickupDate] = useState('');
  const [pickupTime, setPickupTime] = useState('09:00');
  const [returnDate, setReturnDate] = useState('');
  const [returnTime, setReturnTime] = useState('12:00');
  const [durationType, setDurationType] = useState<DurationType>('menos_de_un_mes');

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
  const [unitModalProduct, setUnitModalProduct] = useState<CatalogProduct | null>(null);
  const [brokenImages, setBrokenImages] = useState<Record<string, boolean>>({});
  const [stockQuantities, setStockQuantities] = useState<Record<number, number>>({});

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
  }, [pickupDate, pickupTime, returnDate, returnTime, durationType, t]);

  // Fetch availability whenever schedule becomes valid
  useEffect(() => {
    if (!scheduleValidation.valid || !scheduleValidation.pickupIso || !scheduleValidation.returnIso) {
      setAvailability(null);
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
        duration_type: durationType,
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
          duration_type: durationType,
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
            {/* STEP 1: Mandatory Date-First Selector (Rule D2 & D6) */}
            <section className="card stack-md" aria-labelledby="schedule-heading">
              <div className="stack-sm">
                <div className="row-wrap" style={{ gap: 'var(--espacio-2)' }}>
                  <CalendarClock size={22} aria-hidden="true" />
                  <h2 id="schedule-heading">{t.scheduleTitle}</h2>
                </div>
                <p className="helper-text">{t.scheduleHint}</p>
              </div>

              <div className="schedule-grid">
                <div className="field">
                  <label className="field-label" htmlFor="pickup-date">
                    {t.pickupDate}
                  </label>
                  <input
                    id="pickup-date"
                    type="date"
                    min={todayStr}
                    className={`input ${pickupDate && !isWeekdayDateStr(pickupDate) ? 'input-error' : ''}`}
                    value={pickupDate}
                    onChange={(e) => {
                      const val = e.target.value;
                      setPickupDate(val);
                      if (!returnDate || returnDate < val) setReturnDate(val);
                    }}
                  />
                </div>

                <div className="field">
                  <label className="field-label" htmlFor="pickup-time">
                    {t.pickupTime}
                  </label>
                  <select
                    id="pickup-time"
                    className="select"
                    value={pickupTime}
                    onChange={(e) => setPickupTime(e.target.value)}
                  >
                    {QUITO_TIME_SLOTS.map((slot) => (
                      <option key={slot} value={slot}>
                        {slot}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="field">
                  <label className="field-label" htmlFor="return-date">
                    {t.returnDate}
                  </label>
                  <input
                    id="return-date"
                    type="date"
                    min={pickupDate || todayStr}
                    className={`input ${returnDate && !isWeekdayDateStr(returnDate) ? 'input-error' : ''}`}
                    value={returnDate}
                    onChange={(e) => setReturnDate(e.target.value)}
                  />
                </div>

                <div className="field">
                  <label className="field-label" htmlFor="return-time">
                    {t.returnTime}
                  </label>
                  <select
                    id="return-time"
                    className="select"
                    value={returnTime}
                    onChange={(e) => setReturnTime(e.target.value)}
                  >
                    {QUITO_TIME_SLOTS.map((slot) => (
                      <option key={slot} value={slot}>
                        {slot}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="field">
                  <label className="field-label" htmlFor="duration-type">
                    {t.durationLabel}
                  </label>
                  <select
                    id="duration-type"
                    className="select"
                    value={durationType}
                    onChange={(e) => setDurationType(e.target.value as DurationType)}
                  >
                    <option value="menos_de_un_mes">{t.durationLessMonth}</option>
                    <option value="durante_el_semestre">{t.durationSemester}</option>
                  </select>
                </div>
              </div>

              {scheduleValidation.error && (
                <div className="banner banner-error" role="alert">
                  <AlertCircle size={18} aria-hidden="true" />
                  <span>{scheduleValidation.error}</span>
                </div>
              )}

              {!scheduleValidation.error && !scheduleValidation.valid && (
                <div className="banner banner-aviso" role="status">
                  <CalendarClock size={18} aria-hidden="true" />
                  <span>{t.schedulePickFirst}</span>
                </div>
              )}

              {scheduleValidation.valid && (
                <div className="banner banner-ok" role="status">
                  <CheckCircle2 size={18} aria-hidden="true" />
                  <span>
                    {t.scheduleReady}
                    {loadingAvail && <span className="sr-only"> ({t.loading})</span>}
                  </span>
                </div>
              )}
            </section>

            {/* STEP 2: Catalog Section */}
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
                        <div className="skeleton" style={{ height: '24px', width: '75%' }} />
                        <div className="skeleton" style={{ height: '16px', width: '100%' }} />
                        <div className="skeleton" style={{ height: '44px', width: '100%' }} />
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
                    {filteredProducts.map((product) => {
                      const productAssets = assets.filter((a) => a.product_id === product.id);
                      const productStock = stockItems.filter((s) => s.product_id === product.id);
                      const isSerialized = productAssets.length > 0;

                      let totalUnits = 0;
                      let availableNow = 0;
                      let maintenanceNoteToShow: string | null = null;

                      if (isSerialized) {
                        totalUnits = productAssets.length;
                        const freeAssets = productAssets.filter(
                          (a) =>
                            a.status === 'disponible' &&
                            !unavailableAssetIds.has(a.id) &&
                            !inCartAssetIds.has(a.id)
                        );
                        availableNow = freeAssets.length;
                        const maintUnit = productAssets.find(
                          (a) => a.status === 'mantenimiento' && a.maintenance_note
                        );
                        if (availableNow === 0 && maintUnit?.maintenance_note) {
                          maintenanceNoteToShow = maintUnit.maintenance_note;
                        }
                      } else if (productStock.length > 0) {
                        const stockRow = productStock[0];
                        totalUnits = stockRow.quantity;
                        const reservedQty =
                          availability?.reservedStockById[String(stockRow.id)] || 0;
                        const inCartQty = cart
                          .filter((c) => c.stock_item_id === stockRow.id)
                          .reduce((sum, c) => sum + c.quantity, 0);
                        availableNow = Math.max(0, stockRow.quantity - reservedQty - inCartQty);
                      }

                      const imgBroken = !product.image_url || brokenImages[`p-${product.id}`];
                      const chosenQty = Math.min(
                        Math.max(1, stockQuantities[product.id] || 1),
                        Math.max(1, availableNow)
                      );

                      return (
                        <article key={product.id} className="item-card">
                          <div className="item-media">
                            {imgBroken ? (
                              <div className="item-media-fallback">
                                <Camera size={40} aria-hidden="true" />
                                <span className="helper-text">{product.category || t.tabProducts}</span>
                              </div>
                            ) : (
                              <img
                                src={product.image_url || ''}
                                alt={product.name}
                                loading="lazy"
                                onError={() =>
                                  setBrokenImages((prev) => ({ ...prev, [`p-${product.id}`]: true }))
                                }
                              />
                            )}
                          </div>

                          <div className="item-body">
                            <div className="row-between">
                              <span className="helper-text">{product.category}</span>
                              <InventoryStatusPill
                                status={availableNow > 0 ? 'disponible' : 'no_disponible'}
                                lang={lang}
                                isAdmin={false}
                              />
                            </div>

                            <h3>{product.name}</h3>

                            {product.description && (
                              <p className="item-desc">{product.description}</p>
                            )}

                            <p className="helper-text">
                              {formatT(t.availableOf, { n: availableNow, m: totalUnits })}
                            </p>

                            {maintenanceNoteToShow && (
                              <div className="banner banner-aviso" style={{ padding: 'var(--espacio-2)' }}>
                                <Wrench size={14} aria-hidden="true" style={{ flexShrink: 0 }} />
                                <span className="helper-text" style={{ color: 'var(--estado-aviso)' }}>
                                  {t.maintenancePrefix} {maintenanceNoteToShow}
                                </span>
                              </div>
                            )}

                            <div className="item-footer">
                              {!isSerialized && productStock.length > 0 && availableNow > 0 && (
                                <div className="row-wrap">
                                  <label
                                    htmlFor={`qty-${product.id}`}
                                    className="helper-text"
                                  >
                                    {t.quantityLabel}:
                                  </label>
                                  <input
                                    id={`qty-${product.id}`}
                                    type="number"
                                    min={1}
                                    max={availableNow}
                                    value={chosenQty}
                                    onChange={(e) =>
                                      setStockQuantities((prev) => ({
                                        ...prev,
                                        [product.id]: Number(e.target.value),
                                      }))
                                    }
                                    className="input"
                                    style={{ width: '88px' }}
                                  />
                                </div>
                              )}

                              <button
                                type="button"
                                className="btn btn-secondary"
                                disabled={!scheduleValidation.valid || availableNow === 0 || isBlocked}
                                onClick={() => {
                                  if (isSerialized) {
                                    setUnitModalProduct(product);
                                  } else if (productStock.length > 0) {
                                    const stockRow = productStock[0];
                                    addItemToCart({
                                      cartKey: `stock-${stockRow.id}`,
                                      item_type: 'stock',
                                      product_id: product.id,
                                      stock_item_id: stockRow.id,
                                      name: product.name,
                                      quantity: chosenQty,
                                    });
                                  }
                                }}
                              >
                                {t.addToReservation}
                              </button>
                            </div>
                          </div>
                        </article>
                      );
                    })}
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
                    {filteredKits.map((kit) => {
                      const totalCap = Number(kit.available_count ?? 1);
                      const reservedKits = availability?.reservedKitsById[String(kit.id)] || 0;
                      const inCartKits = cart
                        .filter((c) => c.kit_id === kit.id)
                        .reduce((s, c) => s + c.quantity, 0);
                      const availableNow = Math.max(0, totalCap - reservedKits - inCartKits);
                      const imgBroken = !kit.image_url || brokenImages[`k-${kit.id}`];

                      return (
                        <article key={kit.id} className="item-card">
                          <div className="item-media">
                            {imgBroken ? (
                              <div className="item-media-fallback">
                                <Package size={40} aria-hidden="true" />
                                <span className="helper-text">{t.tabKits}</span>
                              </div>
                            ) : (
                              <img
                                src={kit.image_url || ''}
                                alt={kit.name}
                                loading="lazy"
                                onError={() =>
                                  setBrokenImages((prev) => ({ ...prev, [`k-${kit.id}`]: true }))
                                }
                              />
                            )}
                          </div>

                          <div className="item-body">
                            <div className="row-between">
                              <span className="helper-text">{t.tabKits}</span>
                              <InventoryStatusPill
                                status={availableNow > 0 ? 'disponible' : 'no_disponible'}
                                lang={lang}
                                isAdmin={false}
                              />
                            </div>
                            <h3>{kit.name}</h3>
                            {kit.items && kit.items.length > 0 && (
                              <div className="helper-text">
                                <strong>{t.kitIncludes}</strong>{' '}
                                {kit.items.map((ki) => `${ki.quantity}× ${ki.product}`).join(', ')}
                              </div>
                            )}
                            <p className="helper-text">
                              {formatT(t.availableOf, { n: availableNow, m: totalCap })}
                            </p>

                            <div className="item-footer">
                              <button
                                type="button"
                                className="btn btn-secondary"
                                disabled={!scheduleValidation.valid || availableNow === 0 || isBlocked}
                                onClick={() =>
                                  addItemToCart({
                                    cartKey: `kit-${kit.id}`,
                                    item_type: 'kit',
                                    kit_id: kit.id,
                                    name: kit.name,
                                    quantity: 1,
                                  })
                                }
                              >
                                {t.addToReservation}
                              </button>
                            </div>
                          </div>
                        </article>
                      );
                    })}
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
                  {filteredSpaces.map((space) => {
                    const isSlotBusy = unavailableSpaceIds.has(space.id);
                    const isInCart = cart.some((c) => c.space_id === space.id);
                    const isAvailable = space.status === 'disponible' && !isSlotBusy && !isInCart;
                    const imgBroken = !space.image_url || brokenImages[`s-${space.id}`];

                    return (
                      <article key={space.id} className="item-card">
                        <div className="item-media">
                          {imgBroken ? (
                            <div className="item-media-fallback">
                              <Building2 size={40} aria-hidden="true" />
                              <span className="helper-text">{t.tabSpaces}</span>
                            </div>
                          ) : (
                            <img
                              src={space.image_url || ''}
                              alt={space.name}
                              loading="lazy"
                              onError={() =>
                                setBrokenImages((prev) => ({ ...prev, [`s-${space.id}`]: true }))
                              }
                            />
                          )}
                        </div>

                        <div className="item-body">
                          <div className="row-between">
                            <span className="helper-text">{t.tabSpaces}</span>
                            <InventoryStatusPill
                              status={isAvailable ? 'disponible' : 'no_disponible'}
                              lang={lang}
                              isAdmin={false}
                            />
                          </div>

                          <h3>{space.name}</h3>
                          {space.description && <p className="item-desc">{space.description}</p>}

                          {space.status === 'mantenimiento' && space.maintenance_note && (
                            <div className="banner banner-aviso" style={{ padding: 'var(--espacio-2)' }}>
                              <Wrench size={14} aria-hidden="true" style={{ flexShrink: 0 }} />
                              <span className="helper-text" style={{ color: 'var(--estado-aviso)' }}>
                                {t.maintenancePrefix} {space.maintenance_note}
                              </span>
                            </div>
                          )}

                          <div className="item-footer">
                            {/* Rule D17: Only professors can reserve spaces; button hidden for students */}
                            {!isProfessor ? (
                              <span className="pill pill-neutro">
                                <Lock size={14} aria-hidden="true" />
                                {t.professorsOnly}
                              </span>
                            ) : (
                              <button
                                type="button"
                                className="btn btn-secondary"
                                disabled={!scheduleValidation.valid || !isAvailable || isBlocked}
                                onClick={() =>
                                  addItemToCart({
                                    cartKey: `space-${space.id}`,
                                    item_type: 'space',
                                    space_id: space.id,
                                    name: space.name,
                                    quantity: 1,
                                  })
                                }
                              >
                                {t.addToReservation}
                              </button>
                            )}
                          </div>
                        </div>
                      </article>
                    );
                  })}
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
        <div className="modal-backdrop" role="presentation">
          <div className="modal-panel stack-md" role="dialog" aria-modal="true">
            <div className="row-between">
              <h3>{t.cartTitle}</h3>
              <button
                type="button"
                className="btn btn-text btn-sm"
                onClick={() => setMobileCartOpen(false)}
              >
                {t.close}
              </button>
            </div>
            <CartPanel
              lang={lang}
              items={cart}
              pickupIso={scheduleValidation.pickupIso}
              returnIso={scheduleValidation.returnIso}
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
          </div>
        </div>
      )}

      {/* Unit Picker Modal (Rule D16) */}
      {unitModalProduct && (
        <UnitPickerModal
          lang={lang}
          product={unitModalProduct}
          units={assets.filter((a) => a.product_id === unitModalProduct.id)}
          unavailableAssetIds={unavailableAssetIds}
          inCartAssetIds={inCartAssetIds}
          onClose={() => setUnitModalProduct(null)}
          onSelectUnit={(unit) => {
            addItemToCart({
              cartKey: `asset-${unit.id}`,
              item_type: 'asset',
              product_id: unit.product_id,
              asset_id: unit.id,
              name: unit.name,
              subtitle: unit.serial_number ? `S/N: ${unit.serial_number}` : undefined,
              quantity: 1,
            });
            setUnitModalProduct(null);
          }}
        />
      )}
    </div>
  );
}

