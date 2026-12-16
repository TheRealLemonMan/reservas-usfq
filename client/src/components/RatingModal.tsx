import { useRef, useState, type FormEvent, type KeyboardEvent } from 'react';
import { AlertCircle, Star } from 'lucide-react';
import { formatT, mensajeError, translations } from '../i18n/translations';
import { api } from '../lib/api.js';
import { MOTIVOS_CALIFICACION, nivelSemaforo } from '../lib/calificaciones';
import type { Language, MotivoCalificacion, Reservation } from '../types';
import { BotonVidrio } from './BotonVidrio';
import { Dialogo } from './Dialogo';

interface RatingModalProps {
  lang: Language;
  /** Reserva devuelta que el administrador califica (con sus ítems para marcar los afectados). */
  reservation: Reservation;
  /** Nombre de cada ítem de la reserva (mismo criterio que el resto del panel). */
  nombreItem: (item: NonNullable<Reservation['reservation_items']>[number]) => string;
  onClose: () => void;
  onSubmitted: () => void;
}

/**
 * Calificación del usuario por el administrador al recibir la devolución. Las estrellas toman el color del
 * semáforo según la nota. Con 5 se guarda directo; con 1 a 4 se exigen los ítems afectados y el motivo
 * (la observación es obligatoria solo con «Otro»), y quedan en el registro de calificaciones del usuario.
 */
export function RatingModal({ lang, reservation, nombreItem, onClose, onSubmitted }: RatingModalProps) {
  const t = translations[lang];
  const [score, setScore] = useState(5);
  const [itemsMarcados, setItemsMarcados] = useState<number[]>([]);
  const [motivo, setMotivo] = useState<MotivoCalificacion | null>(null);
  const [observacion, setObservacion] = useState('');
  const [intentado, setIntentado] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<unknown>(null);
  const estrellasRef = useRef<(HTMLButtonElement | null)[]>([]);

  const items = reservation.reservation_items || [];
  const conIncidencia = score < 5;
  const faltanItems = conIncidencia && itemsMarcados.length === 0;
  const faltaMotivo = conIncidencia && motivo == null;
  const faltaObservacion = conIncidencia && motivo === 'otro' && !observacion.trim();
  const valido = !faltanItems && !faltaMotivo && !faltaObservacion;

  function elegir(valor: number) {
    setScore(valor);
    estrellasRef.current[valor - 1]?.focus();
  }

  // Grupo de radios: las flechas cambian la nota, como en un radiogroup nativo
  function onTeclaEstrellas(e: KeyboardEvent<HTMLDivElement>) {
    if (e.key === 'ArrowRight' || e.key === 'ArrowUp') {
      e.preventDefault();
      elegir(Math.min(5, score + 1));
    } else if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') {
      e.preventDefault();
      elegir(Math.max(1, score - 1));
    }
  }

  function alternarItem(id: number) {
    setItemsMarcados((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  }

  async function handleSubmit(e: FormEvent, cerrar: (despues?: () => void) => void) {
    e.preventDefault();
    setIntentado(true);
    if (!valido) return;
    setErrorMsg(null);
    setLoading(true);
    try {
      await api.post('/api/ratings', {
        reservation_id: reservation.id,
        target_type: 'user',
        score,
        comment: conIncidencia ? observacion.trim() || null : null,
        ...(conIncidencia ? { motivo, items_afectados: itemsMarcados } : {}),
      });
      // Sale con su animación y luego avisa al padre
      cerrar(onSubmitted);
    } catch (err) {
      setErrorMsg(err);
    } finally {
      setLoading(false);
    }
  }

  return (
    <Dialogo titulo={t.ratingModalUserTitle} onClose={onClose}>
      {(cerrar) => (
        <>
          <p className="helper-text num">
            {reservation.code}
            {reservation.profiles?.full_name ? ` · ${reservation.profiles.full_name}` : ''}
          </p>

          {Boolean(errorMsg) && (
            <div className="banner banner-error" role="alert">
              <AlertCircle size={18} aria-hidden="true" />
              <span>{mensajeError(errorMsg, lang)}</span>
            </div>
          )}

          <form onSubmit={(e) => handleSubmit(e, cerrar)} className="stack-md" noValidate>
            <div className="field">
              <span className="field-label" id="rating-score-label">
                {t.ratingScoreLabel}
              </span>
              <div className="selector-estrellas-fila">
                <div
                  className="selector-estrellas"
                  role="radiogroup"
                  aria-labelledby="rating-score-label"
                  data-nivel={nivelSemaforo(score)}
                  onKeyDown={onTeclaEstrellas}
                >
                  {[1, 2, 3, 4, 5].map((valor) => (
                    <button
                      key={valor}
                      ref={(el) => {
                        estrellasRef.current[valor - 1] = el;
                      }}
                      type="button"
                      role="radio"
                      aria-checked={score === valor}
                      aria-label={formatT(t.ratingStarsAria, { score: valor })}
                      tabIndex={score === valor ? 0 : -1}
                      className={valor <= score ? 'estrella-llena' : 'estrella-vacia'}
                      onClick={() => setScore(valor)}
                    >
                      <Star size={28} aria-hidden="true" fill={valor <= score ? 'currentColor' : 'none'} />
                    </button>
                  ))}
                </div>
                <span className="selector-estrellas-valor num" data-nivel={nivelSemaforo(score)} aria-hidden="true">
                  {score}/5
                </span>
              </div>
            </div>

            {conIncidencia && (
              <div className="incidencia stack-md">
                <div className="stack-sm">
                  <h3 className="incidencia-titulo">{t.ratingIncidentTitle}</h3>
                  <p className="helper-text">{t.ratingIncidentHint}</p>
                </div>

                <fieldset className="field opciones-grupo" aria-invalid={intentado && faltanItems}>
                  <legend className="field-label">{t.ratingItemsLabel}</legend>
                  <div className="opciones-lista">
                    {items.map((ri) => (
                      <label key={ri.id} className="opcion-check">
                        <input
                          type="checkbox"
                          checked={itemsMarcados.includes(ri.id)}
                          onChange={() => alternarItem(ri.id)}
                        />
                        <span>
                          {nombreItem(ri)}
                          {ri.quantity > 1 && <span className="num"> ×{ri.quantity}</span>}
                        </span>
                      </label>
                    ))}
                  </div>
                  {intentado && faltanItems && (
                    <span className="field-error-msg" role="alert">
                      <AlertCircle size={16} aria-hidden="true" />
                      {t.ratingItemsError}
                    </span>
                  )}
                </fieldset>

                <fieldset className="field opciones-grupo" aria-invalid={intentado && faltaMotivo}>
                  <legend className="field-label">{t.ratingReasonLabel}</legend>
                  <div className="opciones-chips">
                    {MOTIVOS_CALIFICACION.map((m) => (
                      <label key={m} className="opcion-chip">
                        <input
                          type="radio"
                          name="rating-motivo"
                          className="sr-only"
                          checked={motivo === m}
                          onChange={() => setMotivo(m)}
                        />
                        <span>{t.ratingReasons[m]}</span>
                      </label>
                    ))}
                  </div>
                  {intentado && faltaMotivo && (
                    <span className="field-error-msg" role="alert">
                      <AlertCircle size={16} aria-hidden="true" />
                      {t.ratingReasonError}
                    </span>
                  )}
                </fieldset>

                <div className="field">
                  <label className="field-label" htmlFor="rating-observacion">
                    {motivo === 'otro' ? t.ratingNoteRequiredLabel : t.ratingNoteLabel}
                  </label>
                  <textarea
                    id="rating-observacion"
                    className={`textarea${intentado && faltaObservacion ? ' input-error' : ''}`}
                    placeholder={t.ratingNotePlaceholder}
                    value={observacion}
                    aria-invalid={intentado && faltaObservacion}
                    onChange={(e) => setObservacion(e.target.value)}
                  />
                  {intentado && faltaObservacion && (
                    <span className="field-error-msg" role="alert">
                      <AlertCircle size={16} aria-hidden="true" />
                      {t.ratingNoteError}
                    </span>
                  )}
                </div>
              </div>
            )}

            <div className="row-between">
              <BotonVidrio onClick={() => cerrar()}>{t.cancel}</BotonVidrio>
              <BotonVidrio type="submit" variante="primario" disabled={loading}>
                {loading ? t.sending : t.ratingSubmit}
              </BotonVidrio>
            </div>
          </form>
        </>
      )}
    </Dialogo>
  );
}
