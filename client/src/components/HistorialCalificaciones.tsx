import { CheckCircle2 } from 'lucide-react';
import { formatT, translations } from '../i18n/translations';
import { formatTimestamp } from '../lib/dateFormat';
import { formatPromedio, promedioCalificaciones } from '../lib/calificaciones';
import type { Language, RatingItem, Reservation } from '../types';
import { BotonVidrio } from './BotonVidrio';
import { Dialogo } from './Dialogo';
import { EstrellasSemaforo } from './EstrellasSemaforo';

interface HistorialCalificacionesProps {
  lang: Language;
  nombre: string;
  /** Todas las calificaciones que recibió el usuario. */
  calificaciones: RatingItem[];
  reservasPorId: Map<string, Reservation>;
  onClose: () => void;
}

/**
 * Registro de calificaciones de un usuario: cabecera con su promedio en estrellas de semáforo y, debajo,
 * solo las notas menores a 5 (las que dejan incidencia), de la más reciente a la más antigua.
 */
export function HistorialCalificaciones({
  lang,
  nombre,
  calificaciones,
  reservasPorId,
  onClose,
}: HistorialCalificacionesProps) {
  const t = translations[lang];
  const promedio = promedioCalificaciones(calificaciones);
  const incidencias = calificaciones
    .filter((c) => c.score < 5)
    .sort((a, b) => b.created_at.localeCompare(a.created_at));

  return (
    <Dialogo titulo={t.ratingHistoryTitle} onClose={onClose} className="historial-calificaciones">
      {(cerrar) => (
        <>
          <div className="historial-cabecera">
            <strong className="historial-nombre">{nombre}</strong>
            <div className="row-wrap historial-promedio">
              <EstrellasSemaforo
                puntaje={promedio}
                tamano={20}
                etiqueta={
                  promedio == null
                    ? t.ratingNone
                    : formatT(t.ratingStarsAria, { score: formatPromedio(promedio, lang) })
                }
              />
              <span className="helper-text num">
                {promedio == null
                  ? t.ratingNone
                  : formatT(calificaciones.length === 1 ? t.ratingAverageOne : t.ratingAverageMany, {
                      avg: formatPromedio(promedio, lang),
                      count: calificaciones.length,
                    })}
              </span>
            </div>
          </div>

          <h3 className="historial-subtitulo">{t.ratingHistoryIncidents}</h3>

          {incidencias.length === 0 ? (
            <div className="historial-vacio">
              <CheckCircle2 size={22} aria-hidden="true" />
              <p>{calificaciones.length === 0 ? t.ratingHistoryEmptyNone : t.ratingHistoryEmpty}</p>
            </div>
          ) : (
            <ol className="historial-lista">
              {incidencias.map((c) => {
                const codigo = reservasPorId.get(c.reservation_id)?.code;
                const items = c.items_afectados || [];
                const observacion = c.comment?.trim();
                return (
                  <li key={c.id} className="historial-entrada">
                    <div className="row-between">
                      <time className="num historial-fecha" dateTime={c.created_at}>
                        {formatTimestamp(c.created_at, lang)}
                      </time>
                      <EstrellasSemaforo
                        puntaje={c.score}
                        etiqueta={formatT(t.ratingStarsAria, { score: c.score })}
                      />
                    </div>
                    {codigo && (
                      <span className="helper-text num">
                        {formatT(t.ratingHistoryReservation, { code: codigo })}
                      </span>
                    )}
                    {c.motivo ? (
                      <dl className="historial-detalle">
                        <dt>{t.ratingReasonLabel}</dt>
                        <dd>{t.ratingReasons[c.motivo] ?? c.motivo}</dd>
                        {items.length > 0 && (
                          <>
                            <dt>{t.ratingItemsLabel}</dt>
                            <dd>{items.map((i) => i.nombre).join(' · ')}</dd>
                          </>
                        )}
                        {observacion && (
                          <>
                            <dt>{t.ratingNoteRequiredLabel}</dt>
                            <dd>«{observacion}»</dd>
                          </>
                        )}
                      </dl>
                    ) : (
                      <>
                        <p className="helper-text">{t.ratingHistoryNoDetail}</p>
                        {observacion && <p className="helper-text">«{observacion}»</p>}
                      </>
                    )}
                  </li>
                );
              })}
            </ol>
          )}

          <div className="row-end">
            <BotonVidrio onClick={() => cerrar()}>{t.close}</BotonVidrio>
          </div>
        </>
      )}
    </Dialogo>
  );
}
