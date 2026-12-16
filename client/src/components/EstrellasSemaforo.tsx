import { Star } from 'lucide-react';
import { formatT, translations } from '../i18n/translations';
import { formatPromedio, nivelSemaforo, promedioCalificaciones } from '../lib/calificaciones';
import type { Language, RatingItem } from '../types';

interface EstrellasSemaforoProps {
  /** Nota o promedio de 1 a 5; null = sin calificaciones (cinco estrellas grises vacías). */
  puntaje: number | null;
  /** Texto accesible; sin él las estrellas son decorativas (el texto ya está al lado). */
  etiqueta?: string;
  tamano?: number;
}

/**
 * Cinco estrellas que hacen de semáforo: las llenas toman el color del tramo (verde, ámbar o rojo) y las
 * vacías quedan en gris. Con un promedio se llenan tantas como su redondeo (4,3 → 4).
 */
export function EstrellasSemaforo({ puntaje, etiqueta, tamano = 16 }: EstrellasSemaforoProps) {
  const llenas = puntaje == null ? 0 : Math.round(puntaje);
  return (
    <span
      className="estrellas-semaforo"
      data-nivel={nivelSemaforo(puntaje)}
      role={etiqueta ? 'img' : undefined}
      aria-label={etiqueta}
      aria-hidden={etiqueta ? undefined : true}
    >
      {[1, 2, 3, 4, 5].map((n) => (
        <Star
          key={n}
          size={tamano}
          aria-hidden="true"
          className={n <= llenas ? 'estrella-llena' : 'estrella-vacia'}
          fill={n <= llenas ? 'currentColor' : 'none'}
        />
      ))}
    </span>
  );
}

interface PildoraCalificacionProps {
  lang: Language;
  /** Calificaciones que el usuario recibió (target_type 'user'). */
  calificaciones: RatingItem[];
  onAbrir: () => void;
}

/** Promedio del usuario en estrellas de semáforo; al tocarla abre su registro de calificaciones. */
export function PildoraCalificacion({ lang, calificaciones, onAbrir }: PildoraCalificacionProps) {
  const t = translations[lang];
  const promedio = promedioCalificaciones(calificaciones);
  const resumen =
    promedio == null
      ? t.ratingNone
      : formatT(calificaciones.length === 1 ? t.ratingAverageOne : t.ratingAverageMany, {
          avg: formatPromedio(promedio, lang),
          count: calificaciones.length,
        });
  return (
    <button
      type="button"
      className="pildora-semaforo"
      data-nivel={nivelSemaforo(promedio)}
      title={t.ratingHistoryOpen}
      aria-label={`${t.ratingHistoryOpen}: ${resumen}`}
      onClick={onAbrir}
    >
      <EstrellasSemaforo puntaje={promedio} tamano={14} />
      <span className="num">{promedio == null ? '—' : formatPromedio(promedio, lang)}</span>
    </button>
  );
}
