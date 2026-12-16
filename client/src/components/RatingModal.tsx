import { useState, type FormEvent } from 'react';
import { AlertCircle, Star } from 'lucide-react';
import { mensajeError, translations } from '../i18n/translations';
import { api } from '../lib/api.js';
import type { Language } from '../types';
import { BotonVidrio } from './BotonVidrio';
import { Dialogo } from './Dialogo';

interface RatingModalProps {
  lang: Language;
  reservationId: string;
  reservationCode: string;
  targetType: 'service' | 'user';
  subjectLabel?: string;
  onClose: () => void;
  onSubmitted: () => void;
}

export function RatingModal({
  lang,
  reservationId,
  reservationCode,
  targetType,
  subjectLabel,
  onClose,
  onSubmitted,
}: RatingModalProps) {
  const t = translations[lang];
  const [score, setScore] = useState(5);
  const [comment, setComment] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<unknown>(null);

  async function handleSubmit(e: FormEvent, cerrar: (despues?: () => void) => void) {
    e.preventDefault();
    setErrorMsg(null);
    setLoading(true);
    try {
      await api.post('/api/ratings', {
        reservation_id: reservationId,
        target_type: targetType,
        score,
        comment: comment.trim() || null,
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
    <Dialogo
      titulo={targetType === 'service' ? t.ratingModalTitle : t.ratingModalUserTitle}
      onClose={onClose}
    >
      {(cerrar) => (
        <>
          <p className="helper-text num">
            {reservationCode}
            {subjectLabel ? ` · ${subjectLabel}` : ''}
          </p>

          {Boolean(errorMsg) && (
            <div className="banner banner-error" role="alert">
              <AlertCircle size={18} aria-hidden="true" />
              <span>{mensajeError(errorMsg, lang)}</span>
            </div>
          )}

          <form onSubmit={(e) => handleSubmit(e, cerrar)} className="stack-md">
            <div className="field">
              <span className="field-label">{t.ratingScoreLabel}</span>
              <div className="row-wrap" role="radiogroup" aria-label={t.ratingScoreLabel}>
                {[1, 2, 3, 4, 5].map((value) => (
                  // La nota elegida lleva el anillo negro: el único primario del diálogo es «Enviar»
                  <BotonVidrio
                    key={value}
                    tamano="compacto"
                    role="radio"
                    aria-checked={score === value}
                    activo={score === value}
                    icono={<Star size={16} aria-hidden="true" fill={value <= score ? 'currentColor' : 'none'} />}
                    onClick={() => setScore(value)}
                  >
                    {value}
                  </BotonVidrio>
                ))}
              </div>
            </div>

            <div className="field">
              <label className="field-label" htmlFor="rating-comment">
                {t.ratingCommentLabel}
              </label>
              <textarea
                id="rating-comment"
                className="textarea"
                placeholder={t.ratingCommentPlaceholder}
                value={comment}
                onChange={(e) => setComment(e.target.value)}
              />
            </div>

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

