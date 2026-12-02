import { useState } from 'react';
import { AlertCircle, Star } from 'lucide-react';
import { formatT, translations } from '../i18n/translations';
import { api } from '../lib/api.js';
import { formatRangeDisplay } from '../lib/dateFormat';
import type { Language, RatingItem, Reservation } from '../types';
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

export function MyReservationsView({
  lang,
  reservations,
  ratings,
  loading,
  errorMsg,
  onRefresh,
}: MyReservationsViewProps) {
  const t = translations[lang];
  const [cancelTarget, setCancelTarget] = useState<Reservation | null>(null);
  const [cancelling, setCancelling] = useState(false);
  const [actionError, setActionError] = useState('');
  const [ratingTarget, setRatingTarget] = useState<Reservation | null>(null);

  async function confirmCancel() {
    if (!cancelTarget) return;
    setCancelling(true);
    setActionError('');
    try {
      await api.patch(`/api/reservations/${cancelTarget.id}/cancel`, {});
      setCancelTarget(null);
      await onRefresh();
    } catch (err) {
      setActionError(err instanceof Error ? err.message : String(err));
    } finally {
      setCancelling(false);
    }
  }

  if (loading) {
    return (
      <div className="stack-md">
        <h2>{t.myReservationsTitle}</h2>
        <div className="card skeleton" style={{ height: '120px' }} />
        <div className="card skeleton" style={{ height: '120px' }} />
      </div>
    );
  }

  return (
    <div className="stack-md">
      <h2>{t.myReservationsTitle}</h2>

      {(errorMsg || actionError) && (
        <div className="banner banner-error" role="alert">
          <AlertCircle size={18} aria-hidden="true" />
          <span>{errorMsg || actionError}</span>
        </div>
      )}

      {reservations.length === 0 ? (
        <div className="card">
          <p className="helper-text">{t.myReservationsEmpty}</p>
        </div>
      ) : (
        <div className="stack-md">
          {reservations.map((res) => {
            const canStatusCancel =
              res.status === 'en_revision' || res.status === 'aprobada';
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
                    <strong style={{ fontSize: 'var(--texto-destacado)' }}>
                      {res.code}
                    </strong>
                    <ReservationStatusPill status={res.status} lang={lang} />
                  </div>
                  <span className="helper-text">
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
                        ri.item_type;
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
                    {lang === 'es' ? 'Motivo:' : 'Reason:'} {res.reason_note}
                  </p>
                )}

                <div className="row-wrap">
                  {canStatusCancel && (
                    <>
                      <button
                        type="button"
                        className="btn btn-secondary btn-sm"
                        disabled={!canCancelByTime}
                        onClick={() => setCancelTarget(res)}
                      >
                        {t.cancelReservation}
                      </button>
                      {!canCancelByTime && (
                        <span className="helper-text">{t.cancelDisabledHint}</span>
                      )}
                    </>
                  )}

                  {canRate && (
                    <button
                      type="button"
                      className="btn btn-primary btn-sm"
                      onClick={() => setRatingTarget(res)}
                    >
                      <Star size={16} aria-hidden="true" />
                      <span>{t.rateServiceBtn}</span>
                    </button>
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

      {cancelTarget && (
        <div className="modal-backdrop" role="presentation">
          <div className="modal-panel stack-md" role="dialog" aria-modal="true">
            <h2>{t.cancelConfirmTitle}</h2>
            <p className="helper-text">
              {cancelTarget.code} — {t.cancelConfirmBody}
            </p>
            <div className="row-between">
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => setCancelTarget(null)}
              >
                {t.back}
              </button>
              <button
                type="button"
                className="btn btn-danger"
                disabled={cancelling}
                onClick={confirmCancel}
              >
                {cancelling ? t.sending : t.confirm}
              </button>
            </div>
          </div>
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

