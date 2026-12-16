import { useEffect, useRef, type HTMLAttributes, type ReactNode } from 'react';
import { calidadActual, suscribirCalidad, useCalidad, type Calidad } from '../lib/calidad';
import { GlassLayer, type GlassOptics } from './liquid-glass/glass-layer';

// Tarjeta de producto de Liquid Glass VIVO. Usa la capa de vidrio de la librería (GlassLayer) con una óptica
// de lente propia, en vez de GlassCard, por tres razones:
//  1. `except`: cada fotograma el vidrio copia solo el canvas de partículas (lo único que se mueve detrás)
//     y deja fuera el resto de la app. Copiar el DOM completo en cada fotograma hundía el scroll.
//  2. La óptica: bisel de lente (`bezel`) que dobla, amplía y separa en color las partículas en el canto,
//     bajo un blanco que mantiene el texto ≥ 4,5:1.
//  3. La sombra: GlassCard trae una sombra de 56 px que el scroll del estante recortaba en un rectángulo
//     gris; aquí la sombra es un token suave (--sombra-vidrio-tarjeta) que cabe en el relleno del estante.
//
// Qué tarjetas van en vivo (controlador de abajo):
//  - Solo las más visibles, con al menos la mitad a la vista, elegidas con un IntersectionObserver que respeta
//    el recorte del estante. Cuántas, según la calidad (lib/calidad.ts): alta 8 en escritorio y 2 en el celular,
//    media 2 y 1, ahorro ninguna (vidrio estático).
//  - Mientras la página o un estante se desplazan, todas se congelan y viajan con la página (el motor no las
//    vuelve a copiar: ver `onScroll` en liquid-glass/glass-layer.tsx); vuelven a ir en vivo 150 ms después del
//    último scroll, y las que siguen quietas toman una imagen nueva del fondo, una por cuadro.
//  - Tope adaptativo: si con tarjetas en vivo la página baja de 55 FPS dos segundos seguidos, el tope se
//    reduce a la mitad (hasta 0: vidrio quieto); tras 10 s buenos sube de nuevo de uno en uno. Un equipo
//    capaz las lleva en vivo; uno débil se queda con el vidrio estático y por encima de 60 FPS.
//  - Con movimiento reducido no hay ninguna en vivo.
// La pausa es el atributo `data-glass-pausa` (cambio local en liquid-glass/glass-layer.tsx): cambiar la prop
// `live` desmontaría el vidrio y la tarjeta parpadearía en blanco.

/** Selector de lo que el vidrio NO copia: todo #root salvo el fondo fluido (FondoShaderUSFQ) y las partículas (FondoDinamico). */
const SOLO_PARTICULAS = '#root > :not(.fondo-dinamico):not(.fondo-shader)';

/** Cuánto blanco cubre lo que se ve detrás (0–1). Con 0,86 el gris secundario (#5C5F62) mantiene 4,5:1 aunque
 *  detrás pase una cresta roja; el marfil, el coral y las partículas se adivinan a través (medido en vivo). */
const TINTE = 0.86;

const OPTICA: GlassOptics = {
  // Lente de canto redondo: el borde dobla hacia dentro y el centro amplía un poco
  bendMode: 'bezel',
  bendDepth: 0.2,
  refraction: 2.2,
  dispersion: 0.7,
  zoom: 1.06,
  rimShine: 0.6,
  saturation: 1.35,
  // Luz del canto sí (bisel luminoso), pero sin el sombreado interior, la cáustica cálida ni el reflejo
  // superior del motor: con ellos la cara del vidrio quedaba gris azulada sobre el fondo claro
  light: 1,
  inner: 0,
  caustic: 0,
  fresnel: 0.25,
  reflection: 0,
  // Sin línea ni contorno oscuro en el canto: el bisel luminoso lo dibuja la propia lente
  borderAlpha: 0,
  outlineAlpha: 0,
  cursorLight: false,
  // Sin reflejo del entorno en el canto: en vivo el motor fotografía lo que rodea a cada tarjeta y lo
  // compara en la CPU (getImageData) en cada fotograma; era el mayor coste y sobre un fondo casi blanco no se ve
  mirror: 0,
  // La sombra es CSS (.tarjeta-vidrio::after), no del motor
  shadow: 0,
};

/* ---------- Controlador compartido: qué tarjetas van en vivo ---------- */

/** Tarjetas en vivo por calidad: [escritorio, celular]. */
const MAX_VIVAS: Record<Calidad, [number, number]> = { alta: [8, 2], media: [2, 1], ahorro: [0, 0] };
/** Una tarjeta va en vivo solo si se ve al menos la mitad (las que asoman por el borde quedan quietas). */
const PARTE_VISIBLE_MINIMA = 0.5;
const QUIETO_TRAS_SCROLL_MS = 150;
const FPS_MINIMO = 55;
const SEGUNDOS_MALOS_PARA_BAJAR = 2;
const SEGUNDOS_BUENOS_PARA_SUBIR = 10;

const visibles = new Map<HTMLElement, number>();
let quitarCalidad: (() => void) | null = null;
let observador: IntersectionObserver | null = null;
let desplazando = false;
let temporizador = 0;
let pendiente = 0;
const reducido = typeof matchMedia === 'function' ? matchMedia('(prefers-reduced-motion: reduce)') : null;

const maximoPorPantalla = () => MAX_VIVAS[calidadActual()][innerWidth >= 768 ? 0 : 1];

/** Tarjetas quietas que deben tomar una imagen nueva del fondo tras un scroll; una por cuadro. */
let porRefrescar: HTMLElement[] = [];
let refrescando = 0;
let refrescarTrasScroll = false;
function refrescarSiguiente() {
  refrescando = 0;
  const el = porRefrescar.shift();
  if (!el) return;
  if (visibles.has(el) && !desplazando) el.dispatchEvent(new Event('glass-measure'));
  if (porRefrescar.length) refrescando = requestAnimationFrame(refrescarSiguiente);
}
/** Tope adaptativo de tarjetas en vivo según los FPS medidos (ver arriba). */
let tope = Infinity;
const cuantasVivas = () => [...visibles.keys()].filter((el) => !el.hasAttribute('data-glass-pausa')).length;

// Medición de FPS: un segundo por ventana, solo cuenta cuando hay tarjetas en vivo y nadie se desplaza
let muestreo = 0;
let inicioVentana = 0;
let cuadros = 0;
let malos = 0;
let buenos = 0;
function medir(ahora: number) {
  if (!inicioVentana) inicioVentana = ahora;
  cuadros++;
  if (ahora - inicioVentana >= 1000) {
    const fps = (cuadros * 1000) / (ahora - inicioVentana);
    const vivas = cuantasVivas();
    if (!desplazando && vivas > 0) {
      if (fps < FPS_MINIMO) {
        buenos = 0;
        if (++malos >= SEGUNDOS_MALOS_PARA_BAJAR) {
          malos = 0;
          tope = Math.floor(vivas / 2);
          programar();
        }
      } else {
        malos = 0;
        if (tope < maximoPorPantalla() && ++buenos >= SEGUNDOS_BUENOS_PARA_SUBIR) {
          buenos = 0;
          tope++;
          programar();
        }
      }
    }
    inicioVentana = ahora;
    cuadros = 0;
  }
  muestreo = requestAnimationFrame(medir);
}

function decidir() {
  pendiente = 0;
  const maximo = Math.min(maximoPorPantalla(), tope);
  const vivas =
    desplazando || reducido?.matches
      ? new Set<HTMLElement>()
      : new Set(
          [...visibles]
            .filter(([, parte]) => parte >= PARTE_VISIBLE_MINIMA)
            .sort((a, b) => b[1] - a[1])
            .slice(0, maximo)
            .map(([el]) => el),
        );
  if (refrescarTrasScroll && !desplazando) {
    refrescarTrasScroll = false;
    porRefrescar = [...visibles].filter(([el, parte]) => parte > 0 && !vivas.has(el)).map(([el]) => el);
    if (porRefrescar.length && !refrescando) refrescando = requestAnimationFrame(refrescarSiguiente);
  }
  for (const el of visibles.keys()) {
    const pausar = !vivas.has(el);
    if (pausar === el.hasAttribute('data-glass-pausa')) continue;
    el.toggleAttribute('data-glass-pausa', pausar);
    // Despierta al motor para que retome la copia en vivo (el mismo aviso que usa la librería al medir)
    if (!pausar) el.dispatchEvent(new Event('glass-measure'));
  }
}

const programar = () => {
  if (!pendiente) pendiente = requestAnimationFrame(decidir);
};

function alDesplazar() {
  if (!desplazando) {
    desplazando = true;
    porRefrescar = [];
    decidir();
  }
  clearTimeout(temporizador);
  temporizador = window.setTimeout(() => {
    desplazando = false;
    refrescarTrasScroll = true;
    programar();
  }, QUIETO_TRAS_SCROLL_MS);
}

function registrar(el: HTMLElement) {
  if (!observador) {
    observador = new IntersectionObserver(
      (entradas) => {
        for (const e of entradas) visibles.set(e.target as HTMLElement, e.isIntersecting ? e.intersectionRatio : 0);
        programar();
      },
      { threshold: [0, 0.25, 0.5, 0.75, 1] },
    );
    // En captura: también llegan los scrolls horizontales de los estantes
    addEventListener('scroll', alDesplazar, { passive: true, capture: true });
    reducido?.addEventListener('change', programar);
    quitarCalidad = suscribirCalidad(() => {
      tope = Infinity;
      programar();
    });
    muestreo = requestAnimationFrame(medir);
  }
  el.setAttribute('data-glass-pausa', '');
  visibles.set(el, 0);
  observador.observe(el);
}

function soltar(el: HTMLElement) {
  observador?.unobserve(el);
  visibles.delete(el);
  if (visibles.size === 0 && observador) {
    observador.disconnect();
    observador = null;
    removeEventListener('scroll', alDesplazar, { capture: true });
    reducido?.removeEventListener('change', programar);
    quitarCalidad?.();
    quitarCalidad = null;
    cancelAnimationFrame(refrescando);
    refrescando = 0;
    porRefrescar = [];
    clearTimeout(temporizador);
    cancelAnimationFrame(muestreo);
    inicioVentana = 0;
    desplazando = false;
  }
}

type Props = { children?: ReactNode; className?: string } & Omit<HTMLAttributes<HTMLDivElement>, 'children' | 'className'>;

export function TarjetaVidrio({ children, className = '', ...rest }: Props) {
  const ref = useRef<HTMLDivElement>(null);
  // Calidad «ahorro»: vidrio estático en CSS, sin lienzo, sin observador y sin el motor (ver app.css)
  const estatica = useCalidad() === 'ahorro';
  useEffect(() => {
    const el = ref.current;
    if (!el || estatica) return;
    registrar(el);
    return () => soltar(el);
  }, [estatica]);
  if (estatica) {
    return (
      <div ref={ref} data-glass-host="" className={`tarjeta-vidrio tarjeta-vidrio-estatica ${className}`.trim()} {...rest}>
        {children}
      </div>
    );
  }
  return (
    <div ref={ref} data-glass-host="" className={`tarjeta-vidrio ${className}`.trim()} {...rest}>
      {/* La capa de vidrio debe ser el primer hijo del host */}
      <GlassLayer material="clear" tint={TINTE} blur={0} live swell={false} except={SOLO_PARTICULAS} optics={OPTICA} />
      {children}
    </div>
  );
}
