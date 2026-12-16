import type { Language, MotivoCalificacion, RatingItem } from '../types';

/** Tramo del semáforo de calificación (DESIGN.md › Calificación de usuarios). */
export type NivelSemaforo = 'alto' | 'medio' | 'bajo' | 'vacio';

export const MOTIVOS_CALIFICACION: MotivoCalificacion[] = [
  'entrega_tardia',
  'equipo_sucio',
  'accesorios_incompletos',
  'dano_fisico',
  'otro',
];

/** Redondeo a un decimal: el tramo sale del mismo número que se lee (4,45 se lee 4,5 y es verde). */
function aUnDecimal(n: number) {
  return Math.round(n * 10) / 10;
}

/** Verde 4,5–5 · ámbar 3,0–4,4 · rojo 1,0–2,9 · gris sin calificaciones. */
export function nivelSemaforo(puntaje: number | null): NivelSemaforo {
  if (puntaje == null || Number.isNaN(puntaje)) return 'vacio';
  const n = aUnDecimal(puntaje);
  if (n >= 4.5) return 'alto';
  if (n >= 3) return 'medio';
  return 'bajo';
}

export function promedioCalificaciones(calificaciones: RatingItem[]): number | null {
  if (calificaciones.length === 0) return null;
  return aUnDecimal(calificaciones.reduce((s, c) => s + c.score, 0) / calificaciones.length);
}

export function formatPromedio(n: number, lang: Language) {
  return n.toLocaleString(lang === 'es' ? 'es-EC' : 'en-US', {
    minimumFractionDigits: 1,
    maximumFractionDigits: 1,
  });
}
