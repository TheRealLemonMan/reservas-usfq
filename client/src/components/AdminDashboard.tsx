import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react';
import {
  AlertCircle,
  Check,
  CheckCircle2,
  Download,
  Inbox,
  PackageCheck,
  Plus,
  Search,
  Shield,
  Star,
  Trash2,
  UserPlus,
  X,
} from 'lucide-react';
import {
  MOTIVO_BLOQUEO_MANUAL,
  formatT,
  mensajeError,
  translations,
  type ClaveTexto,
} from '../i18n/translations';
import { api } from '../lib/api.js';
import { formatRangeDisplay, formatShortDate } from '../lib/dateFormat';
import { supabase } from '../lib/supabase.js';
import type {
  AssetUnit,
  InventoryStatus,
  Language,
  Profile,
  RatingItem,
  Reservation,
  SecurityContact,
  SpaceItem,
} from '../types';
import { BotonVidrio } from './BotonVidrio';
import { BloqueVidrio, FILAS_POR_BLOQUE } from './BloqueVidrio';
import { BotonCopiar } from './CopyButton';
import { Dialogo } from './Dialogo';
import { BotonMantener } from './HoldButton';
import { EstrellasSemaforo, PildoraCalificacion } from './EstrellasSemaforo';
import { HistorialCalificaciones } from './HistorialCalificaciones';
import { RatingModal } from './RatingModal';
import { InventoryStatusPill, ReservationStatusPill } from './StatusPill';

export type AdminTab = 'inbox' | 'deliveries' | 'inventory' | 'users' | 'reports';

/** Fecha ISO dentro de `dias` días (bloqueo manual de 14 días, D13). Solo se llama al confirmar. */
function fechaEnDias(dias: number) {
  return new Date(Date.now() + dias * 24 * 60 * 60 * 1000).toISOString();
}

interface AdminDashboardProps {
  lang: Language;
  activeTab: AdminTab;
}

const INVENTORY_STATUS_OPTIONS: InventoryStatus[] = [
  'disponible',
  'no_disponible',
  'mantenimiento',
  'danado',
  'extraviado',
];

function getItemDisplayName(
  ri: NonNullable<Reservation['reservation_items']>[number],
  lang: Language
): string {
  return (
    ri.assets?.name ||
    ri.products?.name ||
    ri.stock_items?.name ||
    ri.kits?.name ||
    ri.spaces?.name ||
    translations[lang].itemTypes[ri.item_type]
  );
}

export function AdminDashboard({ lang, activeTab }: AdminDashboardProps) {
  const t = translations[lang];

  const [reservations, setReservations] = useState<Reservation[]>([]);
  const [assets, setAssets] = useState<AssetUnit[]>([]);
  const [spaces, setSpaces] = useState<SpaceItem[]>([]);
  const [users, setUsers] = useState<Profile[]>([]);
  const [ratings, setRatings] = useState<RatingItem[]>([]);
  const [contacts, setContacts] = useState<SecurityContact[]>([]);

  const [loading, setLoading] = useState(true);
  // Avisos sin traducir: se traducen al mostrarlos, así siguen el cambio de idioma
  const [errorMsg, setErrorMsg] = useState<{ err: unknown; respaldo: ClaveTexto } | null>(null);
  const [successMsg, setSuccessMsg] = useState<{ clave: ClaveTexto; vars?: Record<string, number> } | null>(
    null
  );
  const [busyId, setBusyId] = useState<string | null>(null);

  // Inbox edit-cart & reject modal state
  const [editingResId, setEditingResId] = useState<string | null>(null);
  // reservation_item id -> cantidad aprobada; ausente = ítem quitado del carrito
  const [editedQty, setEditedQty] = useState<Record<number, number>>({});
  const [rejectModalRes, setRejectModalRes] = useState<Reservation | null>(null);
  const [rejectReason, setRejectReason] = useState('');

  // Deliveries confirm-cancel & rating modal
  const [cancelConfirmRes, setCancelConfirmRes] = useState<Reservation | null>(null);
  const [ratingTarget, setRatingTarget] = useState<Reservation | null>(null);

  // Inventory editing drafts
  const [invSearch, setInvSearch] = useState('');
  const [assetDrafts, setAssetDrafts] = useState<
    Record<number, { status: InventoryStatus; maintenance_note: string }>
  >({});
  const [spaceDrafts, setSpaceDrafts] = useState<
    Record<number, { status: InventoryStatus; maintenance_note: string }>
  >({});

  // Create user form
  const [newEmail, setNewEmail] = useState('');
  const [newFullName, setNewFullName] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [newRole, setNewRole] = useState<'usuario' | 'admin'>('usuario');
  const [newIsProfessor, setNewIsProfessor] = useState(false);
  const [creatingUser, setCreatingUser] = useState(false);
  const [blockConfirmUser, setBlockConfirmUser] = useState<Profile | null>(null);

  // Security contacts form
  const [contactName, setContactName] = useState('');
  const [contactEmail, setContactEmail] = useState('');

  // Registro de calificaciones del usuario cuyo semáforo se tocó
  const [historialUsuario, setHistorialUsuario] = useState<{ id: string; nombre: string } | null>(null);

  const reservasPorId = useMemo(
    () => new Map(reservations.map((r) => [r.id, r])),
    [reservations]
  );

  /** Calificaciones recibidas por usuario: la calificación apunta a la reserva y la reserva al usuario. */
  const calificacionesPorUsuario = useMemo(() => {
    const mapa = new Map<string, RatingItem[]>();
    for (const c of ratings) {
      if (c.target_type !== 'user') continue;
      const userId = reservasPorId.get(c.reservation_id)?.user_id;
      if (!userId) continue;
      const lista = mapa.get(userId);
      if (lista) lista.push(c);
      else mapa.set(userId, [c]);
    }
    return mapa;
  }, [ratings, reservasPorId]);

  function abrirHistorial(id: string, nombre: string) {
    setHistorialUsuario({ id, nombre });
  }

  // `inicial`: la primera carga ya arranca con loading = true, así que no se toca el estado antes de pedir datos
  const loadAll = useCallback(async ({ inicial = false }: { inicial?: boolean } = {}) => {
    if (!inicial) {
      setLoading(true);
      setErrorMsg(null);
    }
    try {
      const [resData, usersData, ratingsData, contactsData, assetsRes, spacesRes] =
        await Promise.all([
          api.get('/api/admin/reservations'),
          api.get('/api/admin/users'),
          api.get('/api/ratings'),
          api.get('/api/admin/security-contacts'),
          supabase.from('assets').select('*').order('id'),
          supabase.from('spaces').select('*').order('id'),
        ]);

      if (assetsRes.error) throw assetsRes.error;
      if (spacesRes.error) throw spacesRes.error;

      const loadedAssets = (assetsRes.data || []) as AssetUnit[];
      const loadedSpaces = (spacesRes.data || []) as SpaceItem[];

      setReservations((resData?.reservations || []) as Reservation[]);
      setUsers((usersData?.users || []) as Profile[]);
      setRatings((ratingsData?.ratings || []) as RatingItem[]);
      setContacts((contactsData?.contacts || []) as SecurityContact[]);
      setAssets(loadedAssets);
      setSpaces(loadedSpaces);

      const aDrafts: Record<number, { status: InventoryStatus; maintenance_note: string }> = {};
      for (const a of loadedAssets) {
        aDrafts[a.id] = { status: a.status, maintenance_note: a.maintenance_note || '' };
      }
      setAssetDrafts(aDrafts);

      const sDrafts: Record<number, { status: InventoryStatus; maintenance_note: string }> = {};
      for (const s of loadedSpaces) {
        sDrafts[s.id] = { status: s.status, maintenance_note: s.maintenance_note || '' };
      }
      setSpaceDrafts(sDrafts);
    } catch (err) {
      setErrorMsg({ err, respaldo: 'errorLoadAdmin' });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    // Los cargadores son async: se inician desde una promesa para que ningún setState corra dentro del cuerpo
    // del efecto (react-hooks/set-state-in-effect).
    void Promise.resolve().then(() => loadAll({ inicial: true }));
  }, [loadAll]);

  const pendingReservations = useMemo(
    () => reservations.filter((r) => r.status === 'en_revision'),
    [reservations]
  );

  const deliveryReservations = useMemo(
    () =>
      reservations.filter((r) =>
        ['aprobada', 'retirada', 'devolucion_tardia', 'devuelta'].includes(r.status)
      ),
    [reservations]
  );

  const filteredAssets = useMemo(() => {
    const q = invSearch.trim().toLowerCase();
    if (!q) return assets;
    return assets.filter(
      (a) =>
        a.name.toLowerCase().includes(q) ||
        (a.serial_number || '').toLowerCase().includes(q) ||
        a.status.toLowerCase().includes(q)
    );
  }, [assets, invSearch]);

  const bloquesDeEquipos = useMemo(() => {
    const bloques: (typeof filteredAssets)[] = [];
    for (let i = 0; i < filteredAssets.length; i += FILAS_POR_BLOQUE) bloques.push(filteredAssets.slice(i, i + FILAS_POR_BLOQUE));
    return bloques;
  }, [filteredAssets]);

  // Actions: Inbox decision
  async function handleApprove(res: Reservation) {
    setBusyId(res.id);
    setErrorMsg(null);
    setSuccessMsg(null);
    try {
      const body: Record<string, unknown> = { decision: 'aprobada' };
      if (editingResId === res.id) {
        body.items = (res.reservation_items || [])
          .filter((ri) => ri.id in editedQty)
          .map((ri) => ({
            item_type: ri.item_type,
            product_id: ri.product_id,
            asset_id: ri.asset_id,
            stock_item_id: ri.stock_item_id,
            kit_id: ri.kit_id,
            space_id: ri.space_id,
            quantity: editedQty[ri.id],
          }));
      }

      const result = await api.patch(`/api/admin/reservations/${res.id}/decision`, body);
      setEditingResId(null);
      const count = Array.isArray(result?.security_contacts)
        ? result.security_contacts.length
        : 0;
      setSuccessMsg({ clave: 'approvedSuccessBanner', vars: { n: count } });
      await loadAll();
    } catch (err) {
      setErrorMsg({ err, respaldo: 'errorSaveChanges' });
    } finally {
      setBusyId(null);
    }
  }

  /** Mantener para rechazar: devuelve si salió bien; el diálogo sale cuando ya se vio «✓ Rechazado» */
  async function rechazar(cerrar: (despues?: () => void) => void) {
    if (!rejectModalRes) return false;
    setBusyId(rejectModalRes.id);
    setErrorMsg(null);
    setSuccessMsg(null);
    try {
      await api.patch(`/api/admin/reservations/${rejectModalRes.id}/decision`, {
        decision: 'rechazada',
        note: rejectReason.trim(),
      });
      // El diálogo sale con su animación y luego se limpia el motivo
      window.setTimeout(() => cerrar(() => setRejectReason('')), 700);
      await loadAll();
      return true;
    } catch (err) {
      setErrorMsg({ err, respaldo: 'errorSaveChanges' });
      return false;
    } finally {
      setBusyId(null);
    }
  }

  // Actions: Status updates
  async function handleStatusChange(
    res: Reservation,
    status: 'retirada' | 'devuelta' | 'cancelada',
    cerrar?: (despues?: () => void) => void
  ) {
    setBusyId(res.id);
    setErrorMsg(null);
    setSuccessMsg(null);
    try {
      await api.patch(`/api/admin/reservations/${res.id}/status`, { status });
      if (cerrar) cerrar();
      else setCancelConfirmRes(null);
      await loadAll();
      if (status === 'devuelta') {
        setRatingTarget(res);
      }
      return true;
    } catch (err) {
      setErrorMsg({ err, respaldo: 'errorSaveChanges' });
      return false;
    } finally {
      setBusyId(null);
    }
  }

  // Actions: Inventory save
  async function saveAsset(assetId: number) {
    const draft = assetDrafts[assetId];
    if (!draft) return;
    setBusyId(`asset-${assetId}`);
    setErrorMsg(null);
    setSuccessMsg(null);
    try {
      await api.patch(`/api/admin/assets/${assetId}`, {
        status: draft.status,
        maintenance_note: draft.maintenance_note.trim() || null,
      });
      setSuccessMsg({ clave: 'savedOk' });
      await loadAll();
    } catch (err) {
      setErrorMsg({ err, respaldo: 'errorSaveChanges' });
    } finally {
      setBusyId(null);
    }
  }

  async function saveSpace(spaceId: number) {
    const draft = spaceDrafts[spaceId];
    if (!draft) return;
    setBusyId(`space-${spaceId}`);
    setErrorMsg(null);
    setSuccessMsg(null);
    try {
      await api.patch(`/api/admin/spaces/${spaceId}`, {
        status: draft.status,
        maintenance_note: draft.maintenance_note.trim() || null,
      });
      setSuccessMsg({ clave: 'savedOk' });
      await loadAll();
    } catch (err) {
      setErrorMsg({ err, respaldo: 'errorSaveChanges' });
    } finally {
      setBusyId(null);
    }
  }

  // Actions: Users
  async function handleCreateUser(e: FormEvent) {
    e.preventDefault();
    setCreatingUser(true);
    setErrorMsg(null);
    setSuccessMsg(null);
    try {
      await api.post('/api/admin/users', {
        email: newEmail.trim().toLowerCase(),
        full_name: newFullName.trim(),
        password: newPassword,
        role: newRole,
        admin_notes: newIsProfessor ? ['Profesor'] : [],
      });
      setNewEmail('');
      setNewFullName('');
      setNewPassword('');
      setNewRole('usuario');
      setNewIsProfessor(false);
      setSuccessMsg({ clave: 'userCreatedOk' });
      await loadAll();
    } catch (err) {
      setErrorMsg({ err, respaldo: 'errorSaveChanges' });
    } finally {
      setCreatingUser(false);
    }
  }

  async function toggleProfessorNote(u: Profile) {
    setBusyId(u.id);
    setErrorMsg(null);
    setSuccessMsg(null);
    try {
      const currentNotes = Array.isArray(u.admin_notes) ? u.admin_notes : [];
      const hasProf = currentNotes.some((n) => n.toLowerCase().includes('profesor'));
      const nextNotes = hasProf
        ? currentNotes.filter((n) => !n.toLowerCase().includes('profesor'))
        : [...currentNotes, 'Profesor'];
      await api.patch(`/api/admin/users/${u.id}`, { admin_notes: nextNotes });
      setSuccessMsg({ clave: 'savedOk' });
      await loadAll();
    } catch (err) {
      setErrorMsg({ err, respaldo: 'errorSaveChanges' });
    } finally {
      setBusyId(null);
    }
  }

  async function toggleRole(u: Profile) {
    setBusyId(u.id);
    setErrorMsg(null);
    setSuccessMsg(null);
    try {
      const nextRole = u.role === 'admin' ? 'usuario' : 'admin';
      await api.patch(`/api/admin/users/${u.id}`, { role: nextRole });
      setSuccessMsg({ clave: 'savedOk' });
      await loadAll();
    } catch (err) {
      setErrorMsg({ err, respaldo: 'errorSaveChanges' });
    } finally {
      setBusyId(null);
    }
  }

  async function toggleUserBlock(u: Profile, block: boolean, cerrar?: (despues?: () => void) => void) {
    setBusyId(u.id);
    setErrorMsg(null);
    setSuccessMsg(null);
    try {
      const blockedUntil = block
        ? fechaEnDias(14)
        : null;
      await api.patch(`/api/admin/users/${u.id}`, {
        blocked_until: blockedUntil,
        block_reason: block ? MOTIVO_BLOQUEO_MANUAL : null,
      });
      if (cerrar) cerrar();
      else setBlockConfirmUser(null);
      setSuccessMsg({ clave: 'savedOk' });
      await loadAll();
    } catch (err) {
      setErrorMsg({ err, respaldo: 'errorSaveChanges' });
    } finally {
      setBusyId(null);
    }
  }

  // Actions: Security Contacts
  async function handleAddContact(e: FormEvent) {
    e.preventDefault();
    setErrorMsg(null);
    try {
      await api.post('/api/admin/security-contacts', {
        name: contactName.trim(),
        email: contactEmail.trim(),
      });
      setContactName('');
      setContactEmail('');
      await loadAll();
    } catch (err) {
      setErrorMsg({ err, respaldo: 'errorSaveChanges' });
    }
  }

  async function handleDeleteContact(id: number) {
    setErrorMsg(null);
    try {
      await api.delete(`/api/admin/security-contacts/${id}`);
      // «✓ Quitado» se ve un momento antes de que la fila desaparezca
      window.setTimeout(() => void loadAll(), 700);
      return true;
    } catch (err) {
      setErrorMsg({ err, respaldo: 'errorSaveChanges' });
      return false;
    }
  }

  // Excel Reports (Rule D20, P4)
  // xlsx (~430 kB) se descarga solo al pulsar un botón de exportar: no viaja en la carga del panel
  const cargarXlsx = () => import('xlsx');

  async function exportReceipt(res: Reservation) {
    const XLSX = await cargarXlsx();
    // Columnas, hojas y nombres de archivo en el idioma activo
    const rows = (res.reservation_items || []).map((ri) => ({
      [t.xlsxCode]: res.code,
      [t.xlsxUser]: res.profiles?.full_name || res.user_id,
      [t.xlsxEmail]: res.profiles?.email || '',
      [t.xlsxItem]: getItemDisplayName(ri, lang),
      [t.xlsxType]: t.itemTypes[ri.item_type],
      [t.xlsxQuantity]: ri.quantity,
      [t.xlsxSchedule]: formatRangeDisplay(res.pickup_at, res.return_at, lang),
      [t.xlsxDuration]: t.durationTypes[res.duration_type],
      [t.xlsxStatus]: t.reservationStatuses[res.status],
      [t.xlsxReason]: res.reason_note || '',
    }));
    const sheet = XLSX.utils.json_to_sheet(rows.length > 0 ? rows : [{ [t.xlsxCode]: res.code }]);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, sheet, t.xlsxSheetReceipt);
    XLSX.writeFile(wb, formatT(t.xlsxFileReceipt, { code: res.code }));
  }

  async function exportMostRented() {
    const XLSX = await cargarXlsx();
    const counts = new Map<string, { nombre: string; tipo: string; reservas: number; cantidad: number }>();
    for (const r of reservations) {
      if (r.status === 'rechazada' || r.status === 'cancelada') continue;
      for (const ri of r.reservation_items || []) {
        const name = getItemDisplayName(ri, lang);
        const key = `${ri.item_type}:${name}`;
        const existing = counts.get(key) || {
          nombre: name,
          tipo: t.itemTypes[ri.item_type],
          reservas: 0,
          cantidad: 0,
        };
        existing.reservas += 1;
        existing.cantidad += ri.quantity || 1;
        counts.set(key, existing);
      }
    }
    const sorted = Array.from(counts.values())
      .sort((a, b) => b.cantidad - a.cantidad)
      .map((c) => ({
        [t.xlsxItem]: c.nombre,
        [t.xlsxType]: c.tipo,
        [t.xlsxReservations]: c.reservas,
        [t.xlsxTotalQuantity]: c.cantidad,
      }));
    const sheet = XLSX.utils.json_to_sheet(
      sorted.length > 0
        ? sorted
        : [{ [t.xlsxItem]: t.xlsxNoData, [t.xlsxType]: '-', [t.xlsxReservations]: 0, [t.xlsxTotalQuantity]: 0 }]
    );
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, sheet, t.xlsxSheetMostRented);
    XLSX.writeFile(wb, t.xlsxFileMostRented);
  }

  async function exportByUser() {
    const XLSX = await cargarXlsx();
    const rows = reservations.map((r) => ({
      [t.xlsxStudent]: r.profiles?.full_name || r.user_id,
      [t.xlsxEmail]: r.profiles?.email || '',
      [t.xlsxCode]: r.code,
      [t.xlsxItems]: (r.reservation_items || [])
        .map((ri) => `${getItemDisplayName(ri, lang)} (x${ri.quantity})`)
        .join(', '),
      [t.xlsxPickup]: r.pickup_at,
      [t.xlsxReturn]: r.return_at,
      [t.xlsxDuration]: t.durationTypes[r.duration_type],
      [t.xlsxStatus]: t.reservationStatuses[r.status],
      [t.xlsxReason]: r.reason_note || '',
    }));
    const sheet = XLSX.utils.json_to_sheet(
      rows.length > 0 ? rows : [{ [t.xlsxStudent]: t.xlsxNoReservations }]
    );
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, sheet, t.xlsxSheetByUser);
    XLSX.writeFile(wb, t.xlsxFileByUser);
  }

  if (loading) {
    return (
      <div className="page-wrap stack-md">
        <div className="card skeleton" style={{ height: '140px' }} />
        <div className="card skeleton" style={{ height: '200px' }} />
      </div>
    );
  }

  return (
    <div className="page-wrap stack-lg">
      {/* Encabezado editorial en dos tonos, como la tienda; a la derecha, lo que espera revisión */}
      <header className="tienda-hero">
        <h1 className="tienda-hero-titulo">
          <span>{t.adminHeroTitle}</span> <span className="titular-gris">{t.adminHeroSubtitle}</span>
        </h1>
        <div className="tienda-hero-asistencia">
          <span className="tienda-hero-etiqueta">
            <Inbox size={16} aria-hidden="true" />
            {t.adminPendingLabel}
          </span>
          <strong className="num tienda-hero-cifra">{loading ? '–' : pendingReservations.length}</strong>
          <span className="helper-text tienda-hero-estado">
            {loading
              ? ''
              : pendingReservations.length === 0
                ? t.pendingEmpty
                : pendingReservations.length === 1
                  ? t.adminPendingOne
                  : formatT(t.adminPendingMany, { n: pendingReservations.length })}
          </span>
        </div>
      </header>

      {errorMsg && (
        <div className="banner banner-error" role="alert">
          <AlertCircle size={18} aria-hidden="true" style={{ flexShrink: 0 }} />
          <span>{mensajeError(errorMsg.err, lang, errorMsg.respaldo)}</span>
        </div>
      )}

      {successMsg && (
        <div className="banner banner-ok" role="status">
          <CheckCircle2 size={18} aria-hidden="true" style={{ flexShrink: 0 }} />
          <span>{formatT(t[successMsg.clave], successMsg.vars ?? {})}</span>
        </div>
      )}

      {/* TAB 1: INBOX */}
      {activeTab === 'inbox' && (
        <section className="stack-md">
          <h2 className="sobre-fondo">{t.pendingTitle}</h2>
          {pendingReservations.length === 0 ? (
            <div className="card">
              <p className="helper-text">{t.pendingEmpty}</p>
            </div>
          ) : (
            <div className="stack-md">
              {pendingReservations.map((res) => {
                const isEditing = editingResId === res.id;
                const items = res.reservation_items || [];
                const activeItems = isEditing
                  ? items.filter((ri) => ri.id in editedQty)
                  : items;
                const canEdit = items.length > 1 || items.some((ri) => ri.quantity > 1);

                return (
                  <article key={res.id} className="card stack-sm">
                    <div className="row-between">
                      <div className="row-wrap">
                        <strong className="num">{res.code}</strong>
                        <ReservationStatusPill status={res.status} lang={lang} />
                        <span>{res.profiles?.full_name}</span>
                        <PildoraCalificacion
                          lang={lang}
                          calificaciones={calificacionesPorUsuario.get(res.user_id) || []}
                          onAbrir={() => abrirHistorial(res.user_id, res.profiles?.full_name || '')}
                        />
                        {res.profiles?.email && (
                          <BotonCopiar
                            value={res.profiles.email}
                            label={formatT(t.copyLabel, { value: res.profiles.email })}
                            copiedLabel={t.copied}
                            failedLabel={t.copyFailed}
                          />
                        )}
                      </div>
                      <span className="helper-text num">
                        {formatRangeDisplay(res.pickup_at, res.return_at, lang)}
                      </span>
                    </div>

                    {res.reason_note && (
                      <p className="helper-text">
                        {t.reasonPrefix} {res.reason_note}
                      </p>
                    )}

                    <div className="stack-sm">
                      {activeItems.map((ri) => (
                        <div key={ri.id} className="row-between">
                          {isEditing && ri.quantity > 1 ? (
                            <span className="row-wrap">
                              <label htmlFor={`edit-qty-${ri.id}`}>
                                • {getItemDisplayName(ri, lang)} ({t.quantityLabel}):
                              </label>
                              <input
                                id={`edit-qty-${ri.id}`}
                                type="number"
                                min={1}
                                max={ri.quantity}
                                value={editedQty[ri.id]}
                                onChange={(e) => {
                                  // Solo se puede reducir lo que pidió el estudiante, nunca aumentar
                                  const n = Math.round(Number(e.target.value));
                                  const qty = Math.min(ri.quantity, Math.max(1, n || 1));
                                  setEditedQty((prev) => ({ ...prev, [ri.id]: qty }));
                                }}
                                className="input"
                                style={{ width: '88px' }}
                              />
                              <span className="helper-text">/ {ri.quantity}</span>
                            </span>
                          ) : (
                            <span>
                              • {getItemDisplayName(ri, lang)} × {ri.quantity}
                            </span>
                          )}
                          {isEditing && activeItems.length > 1 && (
                            <BotonVidrio
                              tamano="compacto"
                              onClick={() =>
                                setEditedQty((prev) => {
                                  const next = { ...prev };
                                  delete next[ri.id];
                                  return next;
                                })
                              }
                            >
                              <Trash2 size={14} aria-hidden="true" />
                              {t.cartRemove}
                            </BotonVidrio>
                          )}
                        </div>
                      ))}
                    </div>

                    <div className="row-wrap" style={{ gap: 'var(--espacio-3)' }}>
                      <BotonVidrio
                        variante="primario"
                        tamano="compacto"
                        icono={<Check size={16} aria-hidden="true" />}
                        disabled={busyId === res.id}
                        onClick={() => handleApprove(res)}
                      >
                        {busyId === res.id ? t.sending : t.approveBtn}
                      </BotonVidrio>

                      <BotonVidrio
                        tamano="compacto"
                        icono={<X size={16} aria-hidden="true" />}
                        disabled={busyId === res.id}
                        onClick={() => {
                          setRejectModalRes(res);
                          setRejectReason('');
                        }}
                      >
                        {t.rejectBtn}
                      </BotonVidrio>

                      {canEdit && (
                        <BotonVidrio
                          tamano="compacto"
                          onClick={() => {
                            if (isEditing) {
                              setEditingResId(null);
                            } else {
                              setEditingResId(res.id);
                              setEditedQty(
                                Object.fromEntries(items.map((ri) => [ri.id, ri.quantity]))
                              );
                            }
                          }}
                        >
                          {isEditing ? t.cancel : t.editCartToggle}
                        </BotonVidrio>
                      )}
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>
      )}

      {/* TAB 2: DELIVERIES */}
      {activeTab === 'deliveries' && (
        <section className="stack-md">
          <h2 className="sobre-fondo">{t.deliveriesTitle}</h2>
          {deliveryReservations.length === 0 ? (
            <div className="card">
              <p className="helper-text">{t.deliveriesEmpty}</p>
            </div>
          ) : (
            <div className="stack-md">
              {deliveryReservations.map((res) => {
                const adminRating = ratings.find(
                  (rt) => rt.reservation_id === res.id && rt.target_type === 'user'
                );

                return (
                  <article key={res.id} className="card stack-sm">
                    <div className="row-between">
                      <div className="row-wrap">
                        <strong className="num">{res.code}</strong>
                        <ReservationStatusPill status={res.status} lang={lang} />
                        <span>{res.profiles?.full_name}</span>
                        <PildoraCalificacion
                          lang={lang}
                          calificaciones={calificacionesPorUsuario.get(res.user_id) || []}
                          onAbrir={() => abrirHistorial(res.user_id, res.profiles?.full_name || '')}
                        />
                        {res.profiles?.email && (
                          <BotonCopiar
                            value={res.profiles.email}
                            label={formatT(t.copyLabel, { value: res.profiles.email })}
                            copiedLabel={t.copied}
                            failedLabel={t.copyFailed}
                          />
                        )}
                      </div>
                      <span className="helper-text num">
                        {formatRangeDisplay(res.pickup_at, res.return_at, lang)}
                      </span>
                    </div>

                    <p className="helper-text">
                      {(res.reservation_items || [])
                        .map((ri) => `${getItemDisplayName(ri, lang)} ×${ri.quantity}`)
                        .join(' · ')}
                    </p>

                    <div className="row-wrap" style={{ gap: 'var(--espacio-3)' }}>
                      {res.status === 'aprobada' && (
                        <>
                          <BotonVidrio
                            variante="primario"
                            tamano="compacto"
                            icono={<PackageCheck size={16} aria-hidden="true" />}
                            disabled={busyId === res.id}
                            onClick={() => handleStatusChange(res, 'retirada')}
                          >
                            {t.markPickedUp}
                          </BotonVidrio>
                          <BotonVidrio
                            variante="peligro"
                            tamano="compacto"
                            disabled={busyId === res.id}
                            onClick={() => setCancelConfirmRes(res)}
                          >
                            {t.cancelByAdmin}
                          </BotonVidrio>
                        </>
                      )}

                      {(res.status === 'retirada' || res.status === 'devolucion_tardia') && (
                        <BotonVidrio
                          variante="primario"
                          tamano="compacto"
                          icono={<Check size={16} aria-hidden="true" />}
                          disabled={busyId === res.id}
                          onClick={() => handleStatusChange(res, 'devuelta')}
                        >
                          {t.markReturned}
                        </BotonVidrio>
                      )}

                      {res.status === 'devuelta' && !adminRating && (
                        <BotonVidrio
                          tamano="compacto"
                          icono={<Star size={16} aria-hidden="true" />}
                          onClick={() => setRatingTarget(res)}
                        >
                          {t.ratingModalUserTitle}
                        </BotonVidrio>
                      )}

                      {adminRating && (
                        <span className="calificado">
                          <span className="helper-text">{t.ratedBadge}</span>
                          <EstrellasSemaforo
                            puntaje={adminRating.score}
                            etiqueta={formatT(t.ratingStarsAria, { score: adminRating.score })}
                          />
                        </span>
                      )}
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>
      )}

      {/* TAB 3: INVENTORY */}
      {activeTab === 'inventory' && (
        <section className="stack-lg">
          <div className="row-between">
            <h2 className="sobre-fondo">{t.inventoryTitle}</h2>
            <div style={{ position: 'relative', minWidth: '260px' }}>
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
                placeholder={t.searchPlaceholder}
                value={invSearch}
                onChange={(e) => setInvSearch(e.target.value)}
              />
            </div>
          </div>

          <div className="stack-md">
            <h3 className="sobre-fondo">{t.inventorySpacesTitle}</h3>
            {spaces.map((space) => {
              const draft = spaceDrafts[space.id] || {
                status: space.status,
                maintenance_note: space.maintenance_note || '',
              };
              return (
                <div key={space.id} className="card-compact stack-sm">
                  <div className="row-between">
                    <strong>{space.name}</strong>
                    <InventoryStatusPill status={space.status} lang={lang} isAdmin />
                  </div>
                  <div className="row-wrap">
                    <div className="field" style={{ minWidth: '200px' }}>
                      <label className="field-label" htmlFor={`space-status-${space.id}`}>
                        {t.statusLabel}
                      </label>
                      <select
                        id={`space-status-${space.id}`}
                        className="select"
                        value={draft.status}
                        onChange={(e) =>
                          setSpaceDrafts((prev) => ({
                            ...prev,
                            [space.id]: {
                              ...draft,
                              status: e.target.value as InventoryStatus,
                            },
                          }))
                        }
                      >
                        {INVENTORY_STATUS_OPTIONS.map((st) => (
                          <option key={st} value={st}>
                            {t.inventoryStatuses[st]}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div className="field" style={{ flex: '1 1 240px' }}>
                      <label className="field-label" htmlFor={`space-note-${space.id}`}>
                        {t.maintenanceNoteLabel}
                      </label>
                      <input
                        id={`space-note-${space.id}`}
                        type="text"
                        className="input"
                        value={draft.maintenance_note}
                        onChange={(e) =>
                          setSpaceDrafts((prev) => ({
                            ...prev,
                            [space.id]: { ...draft, maintenance_note: e.target.value },
                          }))
                        }
                      />
                    </div>
                    <BotonVidrio
                      tamano="compacto"
                      style={{ alignSelf: 'flex-end' }}
                      disabled={busyId === `space-${space.id}`}
                      onClick={() => saveSpace(space.id)}
                    >
                      {t.saveChanges}
                    </BotonVidrio>
                  </div>
                </div>
              );
            })}
          </div>

          <div className="stack-md">
            <h3 className="sobre-fondo">
              {t.inventoryAssetsTitle} ({filteredAssets.length})
            </h3>
            {/* ~970 equipos: bloques de FILAS_POR_BLOQUE filas que no se pintan fuera de pantalla (BloqueVidrio) */}
            {bloquesDeEquipos.map((bloque) => (
              <BloqueVidrio key={bloque[0].id} className="stack-md">
                {bloque.map((asset) => {
                  const draft = assetDrafts[asset.id] || {
                    status: asset.status,
                    maintenance_note: asset.maintenance_note || '',
                  };
                  return (
                    <div key={asset.id} className="card-compact stack-sm">
                      <div className="row-between">
                        <div>
                          <strong>{asset.name}</strong>
                          {asset.serial_number && (
                            <span className="helper-text"> · S/N: {asset.serial_number}</span>
                          )}
                        </div>
                        <InventoryStatusPill status={asset.status} lang={lang} isAdmin />
                      </div>
                      <div className="row-wrap">
                        <div className="field" style={{ minWidth: '180px' }}>
                          <label className="field-label" htmlFor={`asset-status-${asset.id}`}>
                            {t.statusLabel}
                          </label>
                          <select
                            id={`asset-status-${asset.id}`}
                            className="select"
                            value={draft.status}
                            onChange={(e) =>
                              setAssetDrafts((prev) => ({
                                ...prev,
                                [asset.id]: {
                                  ...draft,
                                  status: e.target.value as InventoryStatus,
                                },
                              }))
                            }
                          >
                            {INVENTORY_STATUS_OPTIONS.map((st) => (
                              <option key={st} value={st}>
                                {t.inventoryStatuses[st]}
                              </option>
                            ))}
                          </select>
                        </div>
                        <div className="field" style={{ flex: '1 1 240px' }}>
                          <label className="field-label" htmlFor={`asset-note-${asset.id}`}>
                            {t.maintenanceNoteLabel}
                          </label>
                          <input
                            id={`asset-note-${asset.id}`}
                            type="text"
                            className="input"
                            value={draft.maintenance_note}
                            onChange={(e) =>
                              setAssetDrafts((prev) => ({
                                ...prev,
                                [asset.id]: { ...draft, maintenance_note: e.target.value },
                              }))
                            }
                          />
                        </div>
                        <BotonVidrio
                          tamano="compacto"
                          style={{ alignSelf: 'flex-end' }}
                          disabled={busyId === `asset-${asset.id}`}
                          onClick={() => saveAsset(asset.id)}
                        >
                          {t.saveChanges}
                        </BotonVidrio>
                      </div>
                    </div>
                  );
                })}
              </BloqueVidrio>
            ))}
          </div>
        </section>
      )}

      {/* TAB 4: USERS */}
      {activeTab === 'users' && (
        <section className="stack-lg">
          <h2 className="sobre-fondo">{t.usersTitle}</h2>

          <form onSubmit={handleCreateUser} className="card stack-md">
            <div className="row-wrap" style={{ gap: 'var(--espacio-2)' }}>
              <UserPlus size={20} aria-hidden="true" />
              <h3>{t.createUserTitle}</h3>
            </div>

            <div className="schedule-grid" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))' }}>
              <div className="field">
                <label className="field-label" htmlFor="new-user-name">
                  {t.fullNameLabel}
                </label>
                <input
                  id="new-user-name"
                  type="text"
                  className="input"
                  value={newFullName}
                  onChange={(e) => setNewFullName(e.target.value)}
                  required
                />
              </div>
              <div className="field">
                <label className="field-label" htmlFor="new-user-email">
                  {t.emailLabel}
                </label>
                <input
                  id="new-user-email"
                  type="email"
                  className="input"
                  placeholder={t.emailPlaceholder}
                  value={newEmail}
                  onChange={(e) => setNewEmail(e.target.value)}
                  required
                />
              </div>
              <div className="field">
                <label className="field-label" htmlFor="new-user-pass">
                  {t.passwordLabel}
                </label>
                <input
                  id="new-user-pass"
                  type="password"
                  className="input"
                  minLength={6}
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  required
                />
              </div>
              <div className="field">
                <label className="field-label" htmlFor="new-user-role">
                  {t.roleLabel}
                </label>
                <select
                  id="new-user-role"
                  className="select"
                  value={newRole}
                  onChange={(e) => setNewRole(e.target.value as 'usuario' | 'admin')}
                >
                  <option value="usuario">{t.roleStudent}</option>
                  <option value="admin">{t.roleAdmin}</option>
                </select>
              </div>
            </div>

            <label className="row-wrap" style={{ cursor: 'pointer' }}>
              <input
                type="checkbox"
                checked={newIsProfessor}
                onChange={(e) => setNewIsProfessor(e.target.checked)}
                style={{ width: '20px', height: '20px' }}
              />
              <span>{t.isProfessorCheck}</span>
            </label>

            <div>
              <BotonVidrio variante="primario" type="submit" disabled={creatingUser}>
                {creatingUser ? t.sending : t.createUserBtn}
              </BotonVidrio>
            </div>
          </form>

          <p className="helper-text sobre-fondo-secundario">{t.activeAdminsHint}</p>

          <div className="card">
            <div className="admin-table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>{t.colName}</th>
                    <th>{t.colEmail}</th>
                    <th>{t.colRole}</th>
                    <th>{t.colRating}</th>
                    <th>{t.colNotes}</th>
                    <th>{t.colActions}</th>
                  </tr>
                </thead>
                <tbody>
                  {users.map((u) => {
                    const hasProf = Boolean(
                      u.isProfessor ||
                        u.admin_notes?.some((n) => n.toLowerCase().includes('profesor'))
                    );
                    const blocked = Boolean(
                      u.isBlocked ||
                        (u.blocked_until && new Date(u.blocked_until) > new Date())
                    );

                    return (
                      <tr key={u.id}>
                        <td>{u.full_name}</td>
                        <td>{u.email}</td>
                        <td>
                          <span className={`pill ${u.role === 'admin' ? 'pill-info' : 'pill-neutro'}`}>
                            {u.role === 'admin' ? t.roleAdmin : t.roleUser}
                          </span>
                        </td>
                        <td>
                          <PildoraCalificacion
                            lang={lang}
                            calificaciones={calificacionesPorUsuario.get(u.id) || []}
                            onAbrir={() => abrirHistorial(u.id, u.full_name)}
                          />
                        </td>
                        <td>
                          <div className="row-wrap">
                            {hasProf && <span className="pill pill-ok">{t.roleProfessor}</span>}
                            {blocked && u.blocked_until && (
                              <span className="pill pill-error">
                                {formatT(t.blockedUntilTag, { date: formatShortDate(u.blocked_until, lang) })}
                              </span>
                            )}
                          </div>
                        </td>
                        <td>
                          <div className="row-wrap">
                            <BotonVidrio
                              tamano="compacto"
                              disabled={busyId === u.id}
                              onClick={() => toggleProfessorNote(u)}
                            >
                              {hasProf ? t.removeProfessorBtn : t.addProfessorBtn}
                            </BotonVidrio>
                            <BotonVidrio
                              tamano="compacto"
                              disabled={busyId === u.id}
                              onClick={() => toggleRole(u)}
                            >
                              {u.role === 'admin' ? t.makeUserBtn : t.makeAdminBtn}
                            </BotonVidrio>
                            {blocked ? (
                              <BotonVidrio
                                tamano="compacto"
                                disabled={busyId === u.id}
                                onClick={() => toggleUserBlock(u, false)}
                              >
                                {t.unblockUser}
                              </BotonVidrio>
                            ) : (
                              <BotonVidrio
                                variante="peligro"
                                tamano="compacto"
                                disabled={busyId === u.id}
                                onClick={() => setBlockConfirmUser(u)}
                              >
                                {t.block14Days}
                              </BotonVidrio>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            <div className="admin-cards-wrap">
              {users.map((u) => {
                const hasProf = Boolean(
                  u.isProfessor ||
                    u.admin_notes?.some((n) => n.toLowerCase().includes('profesor'))
                );
                const blocked = Boolean(
                  u.isBlocked ||
                    (u.blocked_until && new Date(u.blocked_until) > new Date())
                );
                return (
                  <div key={u.id} className="cart-item-row">
                    <strong>{u.full_name}</strong>
                    <span className="helper-text">{u.email}</span>
                    <div className="row-wrap">
                      <span className="pill pill-neutro">{u.role === 'admin' ? t.roleAdmin : t.roleUser}</span>
                      {hasProf && <span className="pill pill-ok">{t.roleProfessor}</span>}
                      {blocked && <span className="pill pill-error">{t.blockedTag}</span>}
                    </div>
                    <PildoraCalificacion
                      lang={lang}
                      calificaciones={calificacionesPorUsuario.get(u.id) || []}
                      onAbrir={() => abrirHistorial(u.id, u.full_name)}
                    />
                    <div className="row-wrap">
                      <BotonVidrio
                        tamano="compacto"
                        onClick={() => toggleProfessorNote(u)}
                      >
                        {t.toggleProfessor}
                      </BotonVidrio>
                      {blocked ? (
                        <BotonVidrio
                          tamano="compacto"
                          onClick={() => toggleUserBlock(u, false)}
                        >
                          {t.unblockUser}
                        </BotonVidrio>
                      ) : (
                        <BotonVidrio
                          variante="peligro"
                          tamano="compacto"
                          onClick={() => setBlockConfirmUser(u)}
                        >
                          {t.block14Days}
                        </BotonVidrio>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </section>
      )}

      {/* TAB 5: REPORTS & SECURITY CONTACTS */}
      {activeTab === 'reports' && (
        <section className="stack-lg">
          <h2 className="sobre-fondo">{t.reportsTitle}</h2>

          <div className="card stack-md">
            <div className="row-wrap">
              <BotonVidrio variante="primario" icono={<Download size={18} aria-hidden="true" />} onClick={exportMostRented}>
                {t.exportMostRentedBtn}
              </BotonVidrio>
              <BotonVidrio icono={<Download size={18} aria-hidden="true" />} onClick={exportByUser}>
                {t.exportByUserBtn}
              </BotonVidrio>
            </div>

            <div className="stack-sm">
              {reservations.slice(0, 15).map((r) => (
                <div key={r.id} className="row-between cart-item-row">
                  <div className="row-wrap">
                    <strong className="num">{r.code}</strong>
                    <ReservationStatusPill status={r.status} lang={lang} />
                    <span className="helper-text">{r.profiles?.full_name}</span>
                  </div>
                  <BotonVidrio
                    tamano="compacto"
                    icono={<Download size={14} aria-hidden="true" />}
                    onClick={() => exportReceipt(r)}
                  >
                    {t.exportReceiptBtn}
                  </BotonVidrio>
                </div>
              ))}
            </div>
          </div>

          <div className="card stack-md">
            <div className="row-wrap" style={{ gap: 'var(--espacio-2)' }}>
              <Shield size={20} aria-hidden="true" />
              <h3>{t.securityContactsTitle}</h3>
            </div>

            <form onSubmit={handleAddContact} className="row-wrap">
              <div className="field" style={{ flex: '1 1 200px' }}>
                <label className="field-label" htmlFor="sec-name">
                  {t.contactNameLabel}
                </label>
                <input
                  id="sec-name"
                  type="text"
                  className="input"
                  value={contactName}
                  onChange={(e) => setContactName(e.target.value)}
                  required
                />
              </div>
              <div className="field" style={{ flex: '1 1 220px' }}>
                <label className="field-label" htmlFor="sec-email">
                  {t.contactEmailLabel}
                </label>
                <input
                  id="sec-email"
                  type="email"
                  className="input"
                  value={contactEmail}
                  onChange={(e) => setContactEmail(e.target.value)}
                  required
                />
              </div>
              <BotonVidrio
                icono={<Plus size={16} aria-hidden="true" />}
                type="submit"
                style={{ alignSelf: 'flex-end' }}
              >
                {t.addContactBtn}
              </BotonVidrio>
            </form>

            <div className="stack-sm">
              {contacts.map((c) => (
                <div key={c.id} className="row-between cart-item-row">
                  <span>
                    <strong>{c.name}</strong> · {c.email}
                  </span>
                  <BotonMantener
                    label={t.holdToRemove}
                    doneLabel={t.holdRemoved}
                    sendingLabel={t.sending}
                    hint={`${c.name}. ${t.holdHint}`}
                    confirmMessage={formatT(t.holdConfirmRemove, { name: c.name })}
                    size="sm"
                    onConfirm={() => handleDeleteContact(c.id)}
                  />
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Diálogos: entrada con el velo, salida de 160 ms, Escape y tocar fuera (Dialogo + useCierreAnimado) */}
      {rejectModalRes && (
        <Dialogo
          key={rejectModalRes.id}
          titulo={`${t.rejectBtn} · ${rejectModalRes.code}`}
          onClose={() => {
            setRejectModalRes(null);
            setRejectReason('');
          }}
        >
          {(cerrar) => (
            <form onSubmit={(e: FormEvent) => e.preventDefault()} className="stack-md">
              <div className="field">
                <label className="field-label" htmlFor="reject-reason">
                  {t.rejectReasonLabel}
                </label>
                <textarea
                  id="reject-reason"
                  className="textarea"
                  value={rejectReason}
                  onChange={(e) => setRejectReason(e.target.value)}
                />
              </div>
              <div className="row-between">
                <BotonVidrio onClick={() => cerrar()}>
                  {t.back}
                </BotonVidrio>
                <BotonMantener
                  label={t.holdToReject}
                  doneLabel={t.holdRejected}
                  sendingLabel={t.sending}
                  hint={t.holdHint}
                  confirmMessage={formatT(t.holdConfirmReject, { code: rejectModalRes.code })}
                  onConfirm={() => rechazar(cerrar)}
                />
              </div>
            </form>
          )}
        </Dialogo>
      )}

      {cancelConfirmRes && (
        <Dialogo key={cancelConfirmRes.id} titulo={t.cancelConfirmTitle} onClose={() => setCancelConfirmRes(null)}>
          {(cerrar) => (
            <>
              <p className="helper-text">
                {cancelConfirmRes.code} — {t.cancelConfirmBody}
              </p>
              <div className="row-between">
                <BotonVidrio onClick={() => cerrar()}>
                  {t.back}
                </BotonVidrio>
                <BotonMantener
                  label={t.holdToCancel}
                  doneLabel={t.holdCancelled}
                  sendingLabel={t.sending}
                  hint={t.holdHint}
                  confirmMessage={`${cancelConfirmRes.code} — ${t.cancelConfirmTitle} ${t.cancelConfirmBody}`}
                  onConfirm={() =>
                    // El diálogo sale cuando ya se vio «✓ Cancelado»
                    handleStatusChange(cancelConfirmRes, 'cancelada', (despues) =>
                      window.setTimeout(() => cerrar(despues), 700)
                    )
                  }
                />
              </div>
            </>
          )}
        </Dialogo>
      )}

      {blockConfirmUser && (
        <Dialogo key={blockConfirmUser.id} titulo={t.block14Days} onClose={() => setBlockConfirmUser(null)}>
          {(cerrar) => (
            <>
              <p className="helper-text">
                {blockConfirmUser.full_name} ({blockConfirmUser.email})
              </p>
              <div className="row-between">
                <BotonVidrio onClick={() => cerrar()}>
                  {t.back}
                </BotonVidrio>
                <BotonVidrio
                  variante="peligro"
                  disabled={busyId === blockConfirmUser.id}
                  onClick={() => toggleUserBlock(blockConfirmUser, true, cerrar)}
                >
                  {t.confirm}
                </BotonVidrio>
              </div>
            </>
          )}
        </Dialogo>
      )}

      {/* Admin Rate User Modal */}
      {ratingTarget && (
        <RatingModal
          lang={lang}
          reservation={ratingTarget}
          nombreItem={(ri) => getItemDisplayName(ri, lang)}
          onClose={() => setRatingTarget(null)}
          onSubmitted={async () => {
            setRatingTarget(null);
            await loadAll();
          }}
        />
      )}

      {historialUsuario && (
        <HistorialCalificaciones
          lang={lang}
          nombre={historialUsuario.nombre}
          calificaciones={calificacionesPorUsuario.get(historialUsuario.id) || []}
          reservasPorId={reservasPorId}
          onClose={() => setHistorialUsuario(null)}
        />
      )}
    </div>
  );
}

