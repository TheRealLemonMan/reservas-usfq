/**
 * Lectura de tokens de tokens.css desde JavaScript.
 *
 * Ojo: el build minifica el CSS y reescribe los valores de los tokens. `1100ms` llega como `1.1s` y
 * el marfil translúcido de --velo-fondo como hex de 8 dígitos. Leerlos con `parseFloat` o con una expresión regular solo para
 * `rgba()` funcionaba en desarrollo y fallaba en producción (el velo marfil del fondo no se pintaba y
 * «Mantén para cancelar» duraba 1,1 ms). Por eso las duraciones entienden `s` y `ms`, y los colores los
 * interpreta el propio navegador.
 */

export function leerToken(nombre: string): string {
  return getComputedStyle(document.documentElement).getPropertyValue(nombre).trim();
}

/** Duración de un token en milisegundos, se escriba en `ms` o en `s`. */
export function duracionMs(nombre: string, porDefecto: number): number {
  const valor = leerToken(nombre);
  const m = /^(-?[\d.]+)\s*(ms|s)?$/i.exec(valor);
  if (!m) return porDefecto;
  const n = parseFloat(m[1]);
  if (!Number.isFinite(n)) return porDefecto;
  return m[2]?.toLowerCase() === 's' ? n * 1000 : n;
}

export type RGBA = [number, number, number, number];

let lienzo: CanvasRenderingContext2D | null = null;

/**
 * Color de un token como [r, g, b, a] (a de 0 a 1), en cualquier formato que acepte CSS (#rgb, #rrggbbaa,
 * rgb(a), nombres…). El navegador lo normaliza al asignarlo a `fillStyle`: queda `#rrggbb` si es opaco
 * o `rgba(r, g, b, a)` si no lo es.
 */
export function colorToken(nombre: string, porDefecto: RGBA): RGBA {
  const valor = leerToken(nombre);
  if (!valor) return porDefecto;
  lienzo ??= document.createElement('canvas').getContext('2d');
  if (!lienzo) return porDefecto;
  const centinela = '#010203';
  lienzo.fillStyle = centinela;
  lienzo.fillStyle = valor;
  const normal = String(lienzo.fillStyle);
  // Si el valor no era un color válido, fillStyle se queda con el centinela
  if (normal === centinela && valor.toLowerCase() !== centinela) return porDefecto;
  const hex = /^#([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i.exec(normal);
  if (hex) return [parseInt(hex[1], 16), parseInt(hex[2], 16), parseInt(hex[3], 16), 1];
  const partes = /rgba?\(\s*([\d.]+)[\s,]+([\d.]+)[\s,]+([\d.]+)(?:[\s,/]+([\d.]+))?/i.exec(normal);
  return partes ? [+partes[1], +partes[2], +partes[3], partes[4] === undefined ? 1 : +partes[4]] : porDefecto;
}
