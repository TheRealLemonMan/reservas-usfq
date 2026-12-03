/**
 * Animación de «agregar al carrito»: una miniatura vuela desde la foto del detalle hasta el botón del carrito
 * y el botón la recibe con un pequeño rebote. Solo usa transform y opacity (Web Animations API).
 *
 * El vuelo desacopla los ejes: X avanza con aceleración suave y Y sigue un arco (sube rápido y frena,
 * o salta y cae si el carrito está más abajo), así la trayectoria es una curva y no una línea recta.
 */

import { pulsarFondo } from './pulsoFondo';

const DURACION_VUELO = 480;
const ATERRIZAJE = 420; // el botón reacciona un poco antes de que la miniatura termine de desvanecerse
const LADO_MAX = 200; // 200 px × 0,22 ≈ 44 px: llega del tamaño del botón

const movimientoReducido = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/** El primer destino visible: el botón de la barra superior o, si quedó fuera de pantalla, la barra del carrito. */
function destinoVisible(): HTMLElement | null {
  const candidatos = document.querySelectorAll<HTMLElement>('[data-carrito-destino]');
  for (const el of candidatos) {
    const r = el.getBoundingClientRect();
    if (r.width > 0 && r.height > 0 && r.bottom > 0 && r.top < window.innerHeight) return el;
  }
  return null;
}

/**
 * Lanza la miniatura desde `origen` (el panel de la foto del detalle). La promesa se resuelve al aterrizar
 * (≈ 420 ms), o de inmediato con movimiento reducido o si no hay destino visible.
 */
export function volarAlCarrito(origen: HTMLElement | null): Promise<void> {
  const destino = destinoVisible();
  if (!origen || !destino || movimientoReducido() || typeof document.body.animate !== 'function') {
    return Promise.resolve();
  }

  const o = origen.getBoundingClientRect();
  const d = destino.getBoundingClientRect();
  const lado = Math.min(o.width, o.height, LADO_MAX);
  const sx = o.left + o.width / 2;
  const sy = o.top + o.height / 2;
  const dx = d.left + d.width / 2 - sx;
  const dy = d.top + d.height / 2 - sy;

  // Tres capas: X (avance), Y (arco) y la miniatura (escala y opacidad)
  const capaX = document.createElement('div');
  const capaY = document.createElement('div');
  const miniatura = document.createElement('div');
  capaX.className = 'vuelo-carrito';
  capaX.setAttribute('aria-hidden', 'true');
  capaX.style.left = `${sx - lado / 2}px`;
  capaX.style.top = `${sy - lado / 2}px`;
  capaX.style.width = `${lado}px`;
  capaX.style.height = `${lado}px`;
  miniatura.className = 'vuelo-carrito-miniatura';

  const fuente = origen.querySelector('img, svg');
  if (fuente) miniatura.appendChild(fuente.cloneNode(true));
  capaY.appendChild(miniatura);
  capaX.appendChild(capaY);
  document.body.appendChild(capaX);

  const opciones = { duration: DURACION_VUELO, fill: 'forwards' as const };

  // X: arranca suave y acelera hacia el carrito
  capaX.animate([{ transform: 'translateX(0)' }, { transform: `translateX(${dx}px)` }], {
    ...opciones,
    easing: 'cubic-bezier(0.45, 0, 0.75, 0.55)',
  });

  // Y: hacia arriba sube rápido y frena al llegar; hacia abajo da un pequeño salto y cae acelerando
  const salto = Math.min(96, Math.max(48, Math.abs(dx) * 0.15));
  capaY.animate(
    dy < 0
      ? [{ transform: 'translateY(0)' }, { transform: `translateY(${dy}px)` }]
      : [
          { transform: 'translateY(0)', easing: 'cubic-bezier(0.33, 1, 0.68, 1)' },
          { transform: `translateY(${-salto}px)`, offset: 0.32, easing: 'cubic-bezier(0.32, 0, 0.67, 0)' },
          { transform: `translateY(${dy}px)` },
        ],
    { ...opciones, easing: dy < 0 ? 'cubic-bezier(0.22, 1, 0.36, 1)' : 'linear' }
  );

  // La miniatura se encoge hasta el tamaño del botón y se desvanece al llegar
  const vuelo = miniatura.animate(
    [
      { transform: 'scale(1)', opacity: 1 },
      { transform: 'scale(0.55)', opacity: 1, offset: 0.6 },
      { transform: 'scale(0.22)', opacity: 0 },
    ],
    { ...opciones, easing: 'cubic-bezier(0.45, 0, 0.55, 1)' }
  );
  vuelo.finished.finally(() => capaX.remove());

  return new Promise((resolve) => window.setTimeout(resolve, ATERRIZAJE));
}

/** El botón del carrito recibe el ítem: se comprime, se expande y vuelve al reposo (260 ms) con un destello. */
export function recibirEnCarrito() {
  if (movimientoReducido()) return;
  // El fondo también reacciona: una onda suave se abre desde la esquina de la bolsa
  pulsarFondo();
  const destino = destinoVisible();
  if (!destino || typeof destino.animate !== 'function') return;

  destino.animate(
    [
      { transform: 'scale(1)', easing: 'cubic-bezier(0.32, 0, 0.67, 0)' },
      { transform: 'scale(0.92)', offset: 0.25, easing: 'cubic-bezier(0.33, 1, 0.68, 1)' },
      { transform: 'scale(1.12)', offset: 0.6, easing: 'cubic-bezier(0.22, 1, 0.36, 1)' },
      { transform: 'scale(1)' },
    ],
    { duration: 260 }
  );

  // La insignia sigue al botón con un leve retraso: el número «salta» al cambiar
  destino.querySelector<HTMLElement>('.badge-count')?.animate(
    [{ transform: 'scale(1)' }, { transform: 'scale(1.25)', offset: 0.5 }, { transform: 'scale(1)' }],
    { duration: 260, delay: 40, easing: 'cubic-bezier(0.22, 1, 0.36, 1)' }
  );

  // Destello: un anillo de luz que se abre y se apaga (solo transform y opacity)
  destino.animate(
    [
      { opacity: 0, transform: 'scale(1)' },
      { opacity: 0.9, transform: 'scale(1.06)', offset: 0.35 },
      { opacity: 0, transform: 'scale(1.32)' },
    ],
    { duration: 420, easing: 'cubic-bezier(0.22, 1, 0.36, 1)', pseudoElement: '::after' }
  );
}
