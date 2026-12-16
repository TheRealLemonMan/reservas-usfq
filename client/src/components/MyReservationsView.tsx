import { useState } from 'react';
import { AlertCircle, Star } from 'lucide-react';
import { formatT, mensajeError, translations } from '../i18n/translations';
import { api } from '../lib/api.js';
import { formatRangeDisplay } from '../lib/dateFormat';
import type { Language, RatingItem, Reservation, ReservationStatus } from '../types';
import { BotonVidrio } from './BotonVidrio';
import { BotonCopiar } from './CopyButton';
import { BotonMantener } from './HoldButton';
import { RatingModal } from './RatingModal';
import { ReceivedRating } from './ReceivedRating';
import { ReservationStatusPill } from './StatusPill';

interface MyReservationsViewProps {
  lang: Language;
  reservations: Reservation[];
  ratings: RatingItem[];
  loading: boolean;
  errorMsg: string;
  onRefresh: () => Promise<void>;
}

const ONE_HOUR_MS = 60 * 60 * 1000;
/** Cuánto se ve «✓ Cancelado» antes de que la tarjeta pase a «Cancelada» */
const VER_CONFIRMACION_MS = 350;

export function MyReservationsView({
  lang,
  reservations,
  ratings,
  loading,
  errorMsg,
  onRefresh,
}: MyReservationsViewProps) {
  const t = translations[lang];
  // Sin traducir: se traduce al mostrarlo, así sigue el cambio de idioma
  const [actionError, setActionError] = useState<unknown>(null);
  // Estado confirmado por el servidor que la lista aún no trae: la tarjeta cambia sin esperar la recarga
  const [estadosLocales, setEstadosLocales] = useState<Record<string, ReservationStatus>>({});
  const [ratingTarget, setRatingTarget] = useState<Reservation | null>(null);

  /** Mantener para cancelar: el gesto mismo es la confirmación (sin diálogo). Devuelve si salió bien. */
  async function cancelar(res: Reservation) {
    setActionError(null);
    try {
      await api.patch(`/api/reservations/${res.id}/cancel`, {});
      // 200 OK: «✓ Cancelado» un instante y la tarjeta pasa a «Cancelada»; la lista se refresca por detrás
      window.setTimeout(() => {
        setEstadosLocales((prev) => ({ ...prev, [res.id]: 'cancelada' }));
        void onRefresh();
      }, VER_CONFIRMACION_MS);
      return true;
    } catch (err) {
      setActionError(err);
      return false;
    }
  }

  if (loading) {
    return (
      <div className="stack-md">
        <h2 className="sobre-fondo">{t.myReservationsTitle}</h2>
        <div className="card skeleton" style={{ height: '120px' }} />
        <div className="card skeleton" style={{ height: '120px' }} />
      </div>
    );
  }

  return (
    <div className="stack-md">
      <h2 className="sobre-fondo">{t.myReservationsTitle}</h2>

      {(errorMsg || Boolean(actionError)) && (
        <div className="banner banner-error" role="alert">
          <AlertCircle size={18} aria-hidden="true" />
          <span>{errorMsg || mensajeError(actionError, lang)}</span>
        </div>
      )}

      {reservations.length === 0 ? (
        <div className="card">
          <p className="helper-text">{t.myReservationsEmpty}</p>
        </div>
      ) : (
        <div className="stack-md">
          {reservations.map((res) => {
            const status = estadosLocales[res.id] ?? res.status;
            const canStatusCancel = status === 'en_revision' || status === 'aprobada';
            const msUntilPickup = new Date(res.pickup_at).getTime() - Date.now();
            const canCancelByTime = msUntilPickup >= ONE_HOUR_MS;
            const myRating = ratings.find(
              (r) => r.reservation_id === res.id && r.target_type === 'service'
            );
            const receivedRating = ratings.find(
              (r) => r.reservation_id === res.id && r.target_type === 'user'
            );
            const canRate =
              (res.status === 'devuelta' || res.status === 'devolucion_tardia') &&
              !myRating;

            return (
              <article key={res.id} className="card stack-sm">
                <div className="row-between">
                  <div className="row-wrap">
                    <BotonCopiar
                      value={res.code}
                      label={formatT(t.copyLabel, { value: res.code })}
                      copiedLabel={t.copied}
                      failedLabel={t.copyFailed}
                      tone="destacado"
                    />
                    <ReservationStatusPill status={status} lang={lang} />
                  </div>
                  <span className="helper-text num">
                    {formatRangeDisplay(res.pickup_at, res.return_at, lang)}
                  </span>
                </div>

                {res.reservation_items && res.reservation_items.length > 0 && (
                  <ul
                    style={{
                      margin: 0,
                      paddingLeft: 'var(--espacio-5)',
                      color: 'var(--color-texto)',
                    }}
                  >
                    {res.reservation_items.map((ri) => {
                      const itemName =
                        ri.assets?.name ||
                        ri.products?.name ||
                        ri.stock_items?.name ||
                        ri.kits?.name ||
                        ri.spaces?.name ||
                        t.itemTypes[ri.item_type];
                      return (
                        <li key={ri.id}>
                          {itemName} × {ri.quantity}
                        </li>
                      );
                    })}
                  </ul>
                )}

                {res.reason_note && (
                  <p className="helper-text">
                    {t.reasonPrefix} {res.reason_note}
                  </p>
                )}

                <div className="row-wrap">
                  {canStatusCancel && (
                    <>
                      <BotonMantener
                        label={t.holdToCancel}
                        doneLabel={t.holdCancelled}
                        sendingLabel={t.sending}
                        hint={`${t.cancelConfirmBody} ${t.holdHint}`}
                        confirmMessage={`${res.code} — ${t.cancelConfirmTitle} ${t.cancelConfirmBody}`}
                        disabled={!canCancelByTime}
                        size="sm"
                        onConfirm={() => cancelar(res)}
                      />
                      {!canCancelByTime && (
                        <span className="helper-text">{t.cancelDisabledHint}</span>
                      )}
                    </>
                  )}

                  {canRate && (
                    // Secundario: hay uno por reserva y la pantalla no puede tener varios primarios
                    <BotonVidrio
                      tamano="compacto"
                      icono={<Star size={16} aria-hidden="true" />}
                      onClick={() => setRatingTarget(res)}
                    >
                      {t.rateServiceBtn}
                    </BotonVidrio>
                  )}

                  {myRating && (
                    <span className="pill pill-ok">
                      <Star size={14} aria-hidden="true" fill="currentColor" />
                      {formatT(t.ratedBadge, { score: myRating.score })}
                    </span>
                  )}
                </div>

                {receivedRating && (
                  <ReceivedRating
                    label={formatT(t.receivedUserRating, { score: receivedRating.score })}
                    rating={receivedRating}
                  />
                )}
              </article>
            );
          })}
        </div>
      )}

      {ratingTarget && (
        <RatingModal
          lang={lang}
          reservationId={ratingTarget.id}
          reservationCode={ratingTarget.code}
          targetType="service"
          onClose={() => setRatingTarget(null)}
          onSubmitted={async () => {
            setRatingTarget(null);
            await onRefresh();
          }}
        />
      )}
    </div>
  );
}

