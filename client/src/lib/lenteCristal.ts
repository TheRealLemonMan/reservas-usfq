/**
 * Lente del Cristal Líquido Óptico: un mapa de normales (SDF) de rectángulo redondeado de 256×256,
 * calculado una sola vez en un ImageData y leído por el fondo de partículas (FondoDinamico.tsx) para
 * dibujar, debajo de cada `.cristal-liquido` visible, las partículas como se verían a través del vidrio.
 *
 * Por qué en el canvas y no en un filtro SVG de `backdrop-filter`: Chromium calcula esos filtros en la CPU y,
 * como las partículas cambian en cada fotograma, los repite por tarjeta en cada uno. Medido con 9 tarjetas a
 * densidad 2: 144 FPS sin filtro, 64 con un solo `feDisplacementMap`, 12 con la lente completa (tres canales y
 * esmerilado). Aquí la misma óptica cuesta unas cuantas operaciones por partícula.
 *
 * Mapa (como en un `feDisplacementMap`):
 * - R/G: dirección de muestreo, 128 = neutro. En el 78 % interior es `rgb(128, 128, 0)`; en el 22 % exterior
 *   crece hacia el borde con curva cuadrática (lente convexa) y apunta hacia dentro.
 * - B: máscara del borde (0 en el centro, 1 en el canto).
 * - A: 0 fuera de la forma redondeada (las esquinas que la tarjeta no cubre).
 */

export const LADO_MAPA = 256;
/** Fracción exterior que actúa como lente */
export const BANDA_LENTE = 0.22;
/** Radio de la esquina en el espacio normalizado (−1..1) */
const RADIO_ESQUINA = 0.2;
/** Desplazamiento máximo en px: equivale a `scale="22"` (un mapa lleno desplaza la mitad de la escala) */
export const DESPLAZAMIENTO_LENTE = 11;
/** Aberración cromática: el fleco rojo se separa 1,5 px más que la partícula en el canto */
export const ABERRACION_LENTE = 1.5;

let mapa: Uint8ClampedArray | null = null;

export function mapaLente(): Uint8ClampedArray {
  if (mapa) return mapa;
  const img = new ImageData(LADO_MAPA, LADO_MAPA);
  const interior = 1 - RADIO_ESQUINA;
  for (let j = 0; j < LADO_MAPA; j++) {
    for (let i = 0; i < LADO_MAPA; i++) {
      const u = ((i + 0.5) / LADO_MAPA) * 2 - 1;
      const v = ((j + 0.5) / LADO_MAPA) * 2 - 1;
      const qx = Math.abs(u) - interior;
      const qy = Math.abs(v) - interior;
      // Distancia con signo al borde del rectángulo redondeado (negativa dentro)
      const distancia = Math.hypot(Math.max(qx, 0), Math.max(qy, 0)) + Math.min(Math.max(qx, qy), 0) - RADIO_ESQUINA;
      const profundidad = -distancia; // 0 en el borde, ~1 en el centro
      const k = (j * LADO_MAPA + i) * 4;
      let r = 128;
      let g = 128;
      let b = 0;
      if (profundidad < BANDA_LENTE) {
        const t = Math.min(1, 1 - profundidad / BANDA_LENTE); // 0 al empezar la banda, 1 en el canto
        const fuerza = t * t;
        let nx: number;
        let ny: number;
        if (qx > 0 && qy > 0) {
          const l = Math.hypot(qx, qy) || 1;
          nx = (qx / l) * Math.sign(u);
          ny = (qy / l) * Math.sign(v);
        } else if (qx > qy) {
          nx = Math.sign(u);
          ny = 0;
        } else {
          nx = 0;
          ny = Math.sign(v);
        }
        r = Math.round(128 - nx * fuerza * 127);
        g = Math.round(128 - ny * fuerza * 127);
        b = Math.round(Math.min(1, t * 1.4) * 255);
      }
      img.data[k] = r;
      img.data[k + 1] = g;
      img.data[k + 2] = b;
      img.data[k + 3] = distancia > 0 ? 0 : 255;
    }
  }
  mapa = img.data;
  return mapa;
}

export interface MuestraLente {
  /** Normal hacia fuera multiplicada por la fuerza de la lente (0 en el centro, ~1 en el canto) */
  nx: number;
  ny: number;
  fuerza: number;
  /** 0 en el centro esmerilado, 1 en el borde nítido */
  mascara: number;
}

/** Lee el mapa en coordenadas normalizadas (−1..1); null fuera de la forma redondeada */
export function muestrearLente(datos: Uint8ClampedArray, u: number, v: number): MuestraLente | null {
  const i = Math.min(LADO_MAPA - 1, Math.max(0, Math.floor(((u + 1) / 2) * LADO_MAPA)));
  const j = Math.min(LADO_MAPA - 1, Math.max(0, Math.floor(((v + 1) / 2) * LADO_MAPA)));
  const k = (j * LADO_MAPA + i) * 4;
  if (datos[k + 3] === 0) return null;
  // El mapa guarda la dirección de muestreo (hacia dentro); la normal visible es la opuesta
  const nx = -(datos[k] - 128) / 127;
  const ny = -(datos[k + 1] - 128) / 127;
  return { nx, ny, fuerza: Math.hypot(nx, ny), mascara: datos[k + 2] / 255 };
}
