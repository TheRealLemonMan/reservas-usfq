import type { ReactNode } from 'react';
import { AlertCircle, CalendarClock, CheckCircle2, Clock, Loader2, ShoppingCart, Trash2 } from 'lucide-react';
import { formatT, translations } from '../i18n/translations';
import { formatRangeDisplay } from '../lib/dateFormat';
import type { CartItem, Language } from '../types';
import { BotonVidrio } from './BotonVidrio';
import { BotonCopiar } from './CopyButton';
import { GlassSlideToConfirm } from './liquid-glass/glass-slide-to-confirm';
import { RELLENO_DESLIZADOR } from '../lib/clasesVidrio';

interface CartPanelProps {
  lang: Language;
  items: CartItem[];
  pickupIso: string | null;
  returnIso: string | null;
  schedule: ReactNode;
  scheduleError: string;
  checkingAvailability: boolean;
  conflictKeys: Set<string>;
  reasonNote: string;
  onChangeReason: (val: string) => void;
  onRemoveItem: (cartKey: string) => void;
  /** Envía la reserva; resuelve true si se creó (el deslizador muestra el check) y false si falló */
  onSubmit: () => Promise<boolean>;
  submitError: string;
  submittedCode: string | null;
  onNewReservation: () => void;
  isBlocked: boolean;
  nowMs: number;
}

const ONE_HOUR_MS = 60 * 60 * 1000;

export function CartPanel({
  lang,
  items,
  pickupIso,
  returnIso,
  schedule,
  scheduleError,
  checkingAvailability,
  conflictKeys,
  reasonNote,
  onChangeReason,
  onRemoveItem,
  onSubmit,
  submitError,
  submittedCode,
  onNewReservation,
  isBlocked,
  nowMs,
}: CartPanelProps) {
  const t = translations[lang];

  if (submittedCode) {
    return (
      <div className="card stack-md" role="status">
        <div className="banner banner-ok">
          <CheckCircle2 size={24} aria-hidden="true" style={{ flexShrink: 0 }} />
          <div className="stack-sm">
            <h3>{t.orderSubmittedTitle}</h3>
            <div className="row-wrap" style={{ gap: 'var(--espacio-2)' }}>
              <strong>{t.orderCodeLabel}:</strong>
              <BotonCopiar
                value={submittedCode}
                label={formatT(t.copyLabel, { value: submittedCode })}
                copiedLabel={t.copied}
                failedLabel={t.copyFailed}
              />
            </div>
            <p className="helper-text" style={{ color: 'var(--estado-ok)' }}>
              {t.orderSubmittedBody}
            </p>
          </div>
        </div>
        {/* Única acción de la pantalla de éxito: primario */}
        <BotonVidrio variante="primario" onClick={onNewReservation}>
          {t.newReservationBtn}
        </BotonVidrio>
      </div>
    );
  }

  // Earliest expiration among cart items
  const earliestExpiryMs =
    items.length > 0
      ? Math.min(...items.map((item) => item.addedAt + ONE_HOUR_MS))
      : null;
  const remainingMs = earliestExpiryMs !== null ? Math.max(0, earliestExpiryMs - nowMs) : null;
  const remainingMins = remainingMs !== null ? Math.floor(remainingMs / 60000) : null;
  const remainingSecs = remainingMs !== null ? Math.floor((remainingMs % 60000) / 1000) : null;
  const countdownText =
    remainingMins !== null && remainingSecs !== null
      ? `${String(remainingMins).padStart(2, '0')}:${String(remainingSecs).padStart(2, '0')}`
      : '';

  return (
    <div className="card stack-md">
      <div className="row-between">
        <div className="row-wrap" style={{ gap: 'var(--espacio-2)' }}>
          <ShoppingCart size={20} aria-hidden="true" />
          <h2>{t.cartTitle}</h2>
        </div>
        {items.length > 0 && <span className="pill pill-neutro num">{items.length}</span>}
      </div>

      {/* La línea del rango se reserva mientras haya ítems: al elegir horario aparece sin empujar el carrito */}
      {(items.length > 0 || (pickupIso && returnIso)) && (
        <p className="helper-text num cart-rango">
          {pickupIso && returnIso ? formatRangeDisplay(pickupIso, returnIso, lang) : null}
        </p>
      )}

      {items.length > 0 && remainingMs !== null && (
        <div
          className={`banner ${remainingMs <= 10 * 60 * 1000 ? 'banner-aviso' : 'banner-info'}`}
          role="status"
        >
          <Clock size={18} aria-hidden="true" style={{ flexShrink: 0 }} />
          <div className="stack-sm">
            <span className="etiqueta-fuerte num">
              {formatT(t.cartExpirySoon, { time: countdownText })}
            </span>
            <span className="helper-text">{t.cartExpiryInfo}</span>
          </div>
        </div>
      )}

      {submitError && (
        <div className="banner banner-error" role="alert">
          <AlertCircle size={18} aria-hidden="true" style={{ flexShrink: 0 }} />
          <span>{submitError}</span>
        </div>
      )}

      {/* Primero el horario: define la disponibilidad que luego se marca en cada ítem de la lista */}
      {schedule}

      <section className="cart-items" aria-labelledby="cart-items-titulo">
        <h3 id="cart-items-titulo" className="etiqueta-fuerte">
          {t.cartItemsTitle}
        </h3>
        {items.length === 0 ? (
          <p className="helper-text">{t.cartEmpty}</p>
        ) : (
          <div className="stack-sm">
            {items.map((item) => {
              const conflict = conflictKeys.has(item.cartKey);
              return (
                <div key={item.cartKey} className={`cart-item-row ${conflict ? 'en-conflicto' : ''}`}>
                  <div className="cart-item-fila">
                    <div className="cart-item-datos">
                      <strong className="cart-item-nombre" title={item.name}>
                        {item.name}
                      </strong>
                      {item.subtitle && <div className="helper-text num">{item.subtitle}</div>}
                      <div className="helper-text num">
                        {t.quantityLabel}: {item.quantity}
                      </div>
                    </div>
                    <BotonVidrio
                      tamano="compacto"
                      icono={<Trash2 size={16} aria-hidden="true" />}
                      onClick={() => onRemoveItem(item.cartKey)}
                    >
                      {t.cartRemove}
                    </BotonVidrio>
                  </div>
                  {(conflict || item.conflictError) && (
                    <div className="field-error-msg" role="alert">
                      <AlertCircle size={14} aria-hidden="true" />
                      <span>{item.conflictError || t.itemUnavailableInSlot}</span>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Una sola ranura de estado con alto estable: elegir horario y consultar disponibilidad
          cambian el aviso sin mover el motivo ni el botón de confirmar */}
      {(items.length > 0 || scheduleError) && (
        <div className="cart-estado">
          {scheduleError ? (
            <div className="banner banner-error" role="alert">
              <AlertCircle size={18} aria-hidden="true" style={{ flexShrink: 0 }} />
              <span>{scheduleError}</span>
            </div>
          ) : !pickupIso || !returnIso ? (
            items.length > 0 && (
              <div className="banner banner-aviso" role="status">
                <CalendarClock size={18} aria-hidden="true" style={{ flexShrink: 0 }} />
                <span>{t.schedulePickFirst}</span>
              </div>
            )
          ) : checkingAvailability ? (
            <div className="banner banner-info" role="status">
              <Loader2 size={18} aria-hidden="true" className="girar" style={{ flexShrink: 0 }} />
              <span>{t.loading}</span>
            </div>
          ) : conflictKeys.size > 0 ? (
            <div className="banner banner-error" role="alert">
              <AlertCircle size={18} aria-hidden="true" style={{ flexShrink: 0 }} />
              <span>{t.scheduleConflicts}</span>
            </div>
          ) : (
            items.length > 0 && (
              <div className="banner banner-ok" role="status">
                <CheckCircle2 size={18} aria-hidden="true" style={{ flexShrink: 0 }} />
                <span>{t.scheduleReady}</span>
              </div>
            )
          )}
        </div>
      )}

      {items.length > 0 && (
        <>
          <div className="field">
            <label className="field-label" htmlFor="cart-reason">
              {t.reasonLabel}
            </label>
            <textarea
              id="cart-reason"
              className="textarea"
              placeholder={t.reasonPlaceholder}
              value={reasonNote}
              onChange={(e) => onChangeReason(e.target.value)}
            />
          </div>

          {/* Única acción principal del carrito: deslizar para confirmar. Siempre ocupa su sitio (sin saltos);
              queda atenuada hasta que el horario es válido y todo está disponible */}
          {/* Deslizador de vidrio (GlassSlideToConfirm): el relleno es Rojo USFQ; si el envío falla, la promesa se
              rechaza, el tirador vuelve y el error se lee en el aviso de arriba */}
          <div className="deslizador-vidrio stack-sm">
            <GlassSlideToConfirm
              size="md"
              shimmer={false}
              fillClassName={RELLENO_DESLIZADOR}
              pendingLabel={t.submittingReservation}
              successLabel={t.slideDone}
              errorLabel={t.slideError}
              onConfirm={async () => {
                if (!(await onSubmit())) throw new Error(t.slideError);
              }}
              disabled={!pickupIso || !returnIso || checkingAvailability || conflictKeys.size > 0 || isBlocked}
            >
              {t.slideToConfirm}
            </GlassSlideToConfirm>
            <p className="helper-text">{t.slideHint}</p>
          </div>
        </>
      )}
    </div>
  );
}

