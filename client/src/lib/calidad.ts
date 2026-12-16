import { useSyncExternalStore } from 'react';

/**
 * Calidad adaptativa de los efectos (fondo fluido, partículas y Liquid Glass en vivo).
 *
 *  - `alta`: ShaderGradient a densidad 1 y hasta 60 fps, partículas completas y hasta 8 tarjetas
 *    de vidrio en vivo (2 en el celular).
 *  - `media`: ShaderGradient a densidad 0,5 y 30 fps, ~60 % de las partículas, 2 tarjetas en vivo (1 en el celular).
 *  - `ahorro`: sin three.js (fondo estático en CSS con la misma paleta), partículas quietas en un solo fotograma
 *    y vidrio estático (ninguna tarjeta se vuelve a copiar en cada cuadro). También con `prefers-reduced-motion`.
 *
 * Cómo se elige:
 *  1. Estimación inicial por el equipo: núcleos (`hardwareConcurrency`), memoria (`deviceMemory`) y `saveData`.
 *     Un celular (puntero táctil o < 768 px) con ≤ 6 núcleos o ≤ 4 GB arranca ya en `media`: así el login no
 *     levanta three.js a densidad completa ni el vidrio en vivo para bajar segundos después.
 *  2. Sonda: 2 s de FPS (mediana del intervalo entre cuadros) poco después de cargar (en el celular, de 0,3 a 1,5 s
 *     para bajar cuanto antes). Si la mediana baja de 50 FPS, se baja un nivel y se vuelve a medir.
 *  3. Vigilancia continua: 3 de los últimos 4 segundos por debajo de 45 FPS (54 en media) con la pestaña visible
 *     bajan un nivel.
 *  Solo se baja, nunca se sube sola (subir y bajar haría parpadear el fondo). El nivel medido se recuerda 3 días.
 *  `?calidad=alta|media|ahorro` lo fija a mano (se recuerda); `?calidad=auto` vuelve al automático.
 */
export type Calidad = 'alta' | 'media' | 'ahorro';

const NIVELES: Calidad[] = ['alta', 'media', 'ahorro'];
const CLAVE_FORZADA = 'reservas-calidad-forzada';
const CLAVE_MEDIDA = 'reservas-calidad-medida';
const VIGENCIA_MEDIDA_MS = 3 * 24 * 60 * 60 * 1000;
const FPS_SONDA = 50;
/** Bajo este ritmo sostenido, alta baja a media */
const FPS_VIGILANCIA = 45;
/**
 * De media a ahorro el umbral es más alto: un equipo que en media se queda entre 45 y 54 FPS va mejor en ahorro
 * (144 en reposo con la CPU 4 veces más lenta) que atascado en media.
 */
const FPS_VIGILANCIA_MEDIA = 54;

const esNivel = (v: unknown): v is Calidad => typeof v === 'string' && (NIVELES as string[]).includes(v);

function leerAlmacen(clave: string): string | null {
  try {
    return localStorage.getItem(clave);
  } catch {
    return null;
  }
}

function escribirAlmacen(clave: string, valor: string | null) {
  try {
    if (valor === null) localStorage.removeItem(clave);
    else localStorage.setItem(clave, valor);
  } catch {
    // Navegación privada o almacenamiento bloqueado: el nivel vale solo para esta visita
  }
}

const movimientoReducido = () =>
  typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;

/** Nivel fijado a mano con `?calidad=` (o el recordado de una visita anterior). */
function leerForzada(): Calidad | null {
  const parametro = new URLSearchParams(location.search).get('calidad');
  if (parametro === 'auto') escribirAlmacen(CLAVE_FORZADA, null);
  else if (esNivel(parametro)) escribirAlmacen(CLAVE_FORZADA, parametro);
  const guardada = leerAlmacen(CLAVE_FORZADA);
  return esNivel(guardada) ? guardada : null;
}

/** Estimación por el equipo, antes de medir nada. */
/** Pantalla táctil o angosta: el teclado virtual y la GPU móvil hacen que cada efecto en vivo cueste más. */
function esCelular(): boolean {
  return matchMedia('(pointer: coarse)').matches || window.innerWidth < 768;
}

function estimar(): Calidad {
  const nav = navigator as Navigator & { deviceMemory?: number; connection?: { saveData?: boolean } };
  if (nav.connection?.saveData) return 'ahorro';
  const nucleos = nav.hardwareConcurrency || 4;
  // deviceMemory no existe en Safari ni Firefox: sin dato se supone un equipo medio
  const memoria = nav.deviceMemory ?? 4;
  if (nucleos <= 2 || memoria <= 2) return 'ahorro';
  if (nucleos <= 4 || memoria < 4) return 'media';
  // Celulares de gama media: la mayoría reporta 8 núcleos pero 4 GB (o nada en Safari, que cuenta como 4)
  if (esCelular() && (nucleos <= 6 || memoria <= 4)) return 'media';
  return 'alta';
}

/** Nivel medido en una visita anterior, si sigue vigente. */
function leerMedida(): Calidad | null {
  try {
    const guardada = JSON.parse(leerAlmacen(CLAVE_MEDIDA) || 'null') as { nivel?: unknown; en?: number } | null;
    if (guardada && esNivel(guardada.nivel) && Date.now() - (guardada.en ?? 0) < VIGENCIA_MEDIDA_MS) return guardada.nivel;
  } catch {
    // Valor dañado: se ignora
  }
  return null;
}

const forzada = typeof window === 'undefined' ? null : leerForzada();
const peor = (a: Calidad, b: Calidad) => NIVELES[Math.max(NIVELES.indexOf(a), NIVELES.indexOf(b))];

let actual: Calidad =
  typeof window === 'undefined'
    ? 'alta'
    : (forzada ?? (movimientoReducido() ? 'ahorro' : peor(estimar(), leerMedida() ?? 'alta')));
const oyentes = new Set<() => void>();

function fijar(nivel: Calidad) {
  if (nivel === actual) return;
  actual = nivel;
  document.documentElement.dataset.calidad = nivel;
  for (const oyente of oyentes) oyente();
}

/** Baja un nivel (por FPS medidos) y lo recuerda para la próxima visita. */
function bajar() {
  const siguiente = NIVELES[Math.min(NIVELES.length - 1, NIVELES.indexOf(actual) + 1)];
  if (siguiente === actual) return;
  escribirAlmacen(CLAVE_MEDIDA, JSON.stringify({ nivel: siguiente, en: Date.now() }));
  fijar(siguiente);
}

export const calidadActual = () => actual;

export function suscribirCalidad(oyente: () => void) {
  oyentes.add(oyente);
  return () => oyentes.delete(oyente);
}

/** Nivel de calidad vigente; el componente se vuelve a dibujar si cambia. */
export function useCalidad(): Calidad {
  return useSyncExternalStore(suscribirCalidad, calidadActual, () => 'alta');
}

/* ---------- Sonda y vigilancia de FPS ---------- */

/** Mediana de FPS de una lista de intervalos entre cuadros (ms): un tirón suelto no cuenta. */
function medianaFps(intervalos: number[]) {
  const orden = [...intervalos].sort((a, b) => a - b);
  return 1000 / (orden[Math.floor(orden.length / 2)] || 16.7);
}

function iniciarMedicion() {
  document.documentElement.dataset.calidad = actual;
  if (forzada) return;

  // Movimiento reducido: siempre ahorro, sin medir
  const consulta = matchMedia('(prefers-reduced-motion: reduce)');
  consulta.addEventListener('change', () => {
    if (consulta.matches) fijar('ahorro');
  });
  if (consulta.matches) return;

  let ultimo = 0;
  let intervalos: number[] = [];
  // Sonda: arranca 1,5 s después de cargar (que el fondo y la primera vista ya estén), dura 2 s.
  // En el celular, de 0,3 a 1,5 s: mejor bajar pronto que arrastrar el login a tirones varios segundos.
  const [esperaSonda, finSonda] = esCelular() ? [300, 1500] : [1500, 3500];
  let sondaHasta = performance.now() + finSonda;
  let sondaDesde = performance.now() + esperaSonda;
  // Vigilancia: ventanas de 1 s
  let inicioVentana = 0;
  let cuadros = 0;
  const historial: boolean[] = [];
  let vigilando = false;

  const cuadro = (ahora: number) => {
    // En ahorro ya no hay nivel más bajo: la vigilancia se apaga y no cuesta ni un cuadro
    if (calidadActual() === 'ahorro') return;
    requestAnimationFrame(cuadro);
    if (document.hidden) {
      ultimo = 0;
      inicioVentana = 0;
      return;
    }
    if (ultimo) {
      const dt = ahora - ultimo;
      if (ahora >= sondaDesde && ahora <= sondaHasta) intervalos.push(dt);
    }
    ultimo = ahora;

    if (ahora > sondaHasta && intervalos.length) {
      const fps = medianaFps(intervalos);
      intervalos = [];
      if (fps < FPS_SONDA && calidadActual() !== 'ahorro') {
        bajar();
        // Se vuelve a medir en el nivel nuevo
        sondaDesde = ahora + esperaSonda;
        sondaHasta = ahora + finSonda;
      }
    }

    // La vigilancia empieza tras la primera sonda: la carga inicial (compilar el shader, traer datos)
    // da tirones cortos incluso en equipos rápidos y no debe bajar el nivel por sí sola.
    if (!vigilando) {
      if (ahora <= sondaHasta) return;
      vigilando = true;
    }
    if (!inicioVentana) inicioVentana = ahora;
    cuadros++;
    if (ahora - inicioVentana >= 1000) {
      const umbral = calidadActual() === 'media' ? FPS_VIGILANCIA_MEDIA : FPS_VIGILANCIA;
      historial.push((cuadros * 1000) / (ahora - inicioVentana) < umbral);
      if (historial.length > 4) historial.shift();
      if (historial.filter(Boolean).length >= 3 && calidadActual() !== 'ahorro') {
        historial.length = 0;
        bajar();
      }
      inicioVentana = ahora;
      cuadros = 0;
    }
  };
  requestAnimationFrame(cuadro);
  document.addEventListener('visibilitychange', () => {
    historial.length = 0;
  });
}

if (typeof window !== 'undefined') iniciarMedicion();
