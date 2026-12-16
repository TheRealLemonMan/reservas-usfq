/**
 * Microinteracciones de la píldora óptica: efectos efímeros que se dibujan en una capa fija sobre el
 * documento (no dentro del botón), así no los recorta el `overflow: hidden` de las cápsulas ni mueven
 * el layout. Solo animan transform y opacity con la Web Animations API y se borran al terminar.
 *
 * Con `prefers-reduced-motion: reduce` no se emite nada: el cambio de estado del propio botón
 * (texto y check) ya comunica la acción.
 */

import { duracionMs } from './tokens';

export const movimientoReducido = () =>
  typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/** Lee un token de tokens.css (p. ej. `--curva-resorte`) para usarlo en WAAPI. */
function token(nombre: string, porDefecto: string) {
  const v = getComputedStyle(document.documentElement).getPropertyValue(nombre).trim();
  return v || porDefecto;
}

/** Duración de un token de tokens.css en ms (p. ej. `--duracion-agregado`), se escriba en `ms` o en `s`:
 *  el build minifica `220ms` a `.22s` y parseFloat la leía como 0,22 ms (lib/tokens.ts). */
export function duracionToken(nombre: string, porDefecto: number) {
  return duracionMs(nombre, porDefecto);
}

const curvaResorte = () => token('--curva-resorte', 'cubic-bezier(0.34, 1.56, 0.64, 1)');
const curvaSalida = () => token('--curva-entrada', 'cubic-bezier(0.22, 1, 0.36, 1)');

function puedeAnimar(el: Element | null): el is HTMLElement {
  return !!el && !movimientoReducido() && typeof document.body.animate === 'function';
}

/** 3–4 micro-burbujas que brotan de la esquina superior derecha de `el`, flotan y se disipan (450 ms). */
export function emitirBurbujas(el: Element | null) {
  if (!puedeAnimar(el)) return;
  const r = el.getBoundingClientRect();
  const duracion = duracionToken('--duracion-burbujas', 450);
  // Trayectorias fijas (no aleatorias): siempre se lee igual de ordenado
  const burbujas = [
    { dx: 10, dy: -22, lado: 7, retraso: 0 },
    { dx: 22, dy: -12, lado: 5, retraso: 40 },
    { dx: 2, dy: -30, lado: 4, retraso: 70 },
    { dx: 26, dy: -28, lado: 6, retraso: 100 },
  ];
  for (const b of burbujas) {
    const punto = document.createElement('span');
    punto.className = 'micro-burbuja';
    punto.setAttribute('aria-hidden', 'true');
    punto.style.left = `${r.right - 10}px`;
    punto.style.top = `${r.top + 4}px`;
    punto.style.width = `${b.lado}px`;
    punto.style.height = `${b.lado}px`;
    document.body.appendChild(punto);
    punto
      .animate(
        [
          { transform: 'translate(0, 0) scale(0.6)', opacity: 0 },
          { transform: `translate(${b.dx * 0.4}px, ${b.dy * 0.4}px) scale(1)`, opacity: 1, offset: 0.3 },
          { transform: `translate(${b.dx}px, ${b.dy}px) scale(0.9)`, opacity: 0 },
        ],
        { duration: duracion, delay: b.retraso, easing: curvaSalida(), fill: 'backwards' }
      )
      .finished.catch(() => undefined)
      .finally(() => punto.remove());
  }
}

/**
 * Una etiqueta flotante que sube desde `el` y se desvanece: «+1» / «−1» del stepper (380 ms, salida suave)
 * o la mini-píldora «Copiado al portapapeles» (variante `pildora`, con resorte).
 * Es decorativa (`aria-hidden`): quien la usa anuncia el cambio por su cuenta.
 */
export function emitirFlotante(el: Element | null, texto: string, variante: 'indicador' | 'pildora' = 'indicador') {
  if (!puedeAnimar(el)) return;
  const r = el.getBoundingClientRect();
  const etiqueta = document.createElement('span');
  etiqueta.className = variante === 'pildora' ? 'flotante-pildora' : 'flotante-indicador';
  etiqueta.setAttribute('aria-hidden', 'true');
  etiqueta.textContent = texto;
  etiqueta.style.left = `${r.left + r.width / 2}px`;
  etiqueta.style.top = `${r.top}px`;
  document.body.appendChild(etiqueta);

  const animacion =
    variante === 'pildora'
      ? etiqueta.animate(
          [
            { transform: 'translate(-50%, -40%) scale(0.92)', opacity: 0, easing: curvaResorte() },
            { transform: 'translate(-50%, -120%) scale(1)', opacity: 1, offset: 0.35 },
            { transform: 'translate(-50%, -120%) scale(1)', opacity: 1, offset: 0.8 },
            { transform: 'translate(-50%, -150%) scale(0.98)', opacity: 0 },
          ],
          { duration: 1400, fill: 'forwards' }
        )
      : etiqueta.animate(
          [
            { transform: 'translate(-50%, -30%)', opacity: 0 },
            { transform: 'translate(-50%, -90%)', opacity: 1, offset: 0.25 },
            { transform: 'translate(-50%, -160%)', opacity: 0 },
          ],
          { duration: duracionToken('--duracion-indicador', 380), easing: curvaSalida(), fill: 'forwards' }
        );
  animacion.finished.catch(() => undefined).finally(() => etiqueta.remove());
}

/** Micro-empujón direccional de un botón (±3 px) que vuelve con resorte. */
export function empujar(el: Element | null, direccion: 1 | -1) {
  if (!puedeAnimar(el)) return;
  el.animate(
    [{ transform: `translateX(${3 * direccion}px)` }, { transform: 'translateX(0)' }],
    { duration: 240, easing: curvaResorte() }
  );
}
