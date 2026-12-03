import { useEffect, useRef } from 'react';
import { EVENTO_PULSO_FONDO } from '../lib/pulsoFondo';

/**
 * Fondo dinámico en Canvas 2D: ondas de luz que se deforman con senos desfasados, una aureola que sigue al
 * ratón con inercia, profundidad al hacer scroll y un pulso al aterrizar un ítem en el carrito o al entrar.
 *
 * Rendimiento: la luz es difusa, así que se dibuja a ¼ de la resolución (por DPR, máx. 1,5) y el navegador
 * la escala con suavizado: unas 25 gradientes radiales sobre ~320×200 px por fotograma. El bucle se detiene
 * con la pestaña oculta o con un diálogo abierto (el velo ya desenfoca el fondo). Con movimiento reducido se
 * dibuja un solo fotograma, sin bucle ni interacción.
 */

type Color = [number, number, number, number];

interface Onda {
  color: 'carmesi' | 'blanco' | 'perla';
  /** Altura de la onda (fracción del alto) */
  base: number;
  /** Amplitud de la ondulación (fracción del alto) */
  amplitud: number;
  /** Radio de cada luz (fracción del lado mayor) */
  radio: number;
  /** Ondulaciones a lo ancho */
  k: number;
  /** Ciclos por segundo */
  velocidad: number;
  fase: number;
  /** 0 = lejos, 1 = cerca: cuánto se mueve con el ratón y el scroll */
  profundidad: number;
  intensidad: number;
}

const ONDAS: Onda[] = [
  { color: 'perla', base: 0.84, amplitud: 0.07, radio: 0.3, k: 1.1, velocidad: 0.045, fase: 0, profundidad: 0.25, intensidad: 1 },
  { color: 'carmesi', base: 0.3, amplitud: 0.1, radio: 0.28, k: 0.9, velocidad: 0.035, fase: 1.7, profundidad: 0.5, intensidad: 1 },
  { color: 'blanco', base: 0.56, amplitud: 0.09, radio: 0.26, k: 1.3, velocidad: 0.05, fase: 3.1, profundidad: 0.85, intensidad: 1 },
  { color: 'carmesi', base: 0.96, amplitud: 0.06, radio: 0.22, k: 1.6, velocidad: 0.03, fase: 4.4, profundidad: 0.35, intensidad: 0.7 },
];

const LUCES_POR_ONDA = 6;
const ESCALA_RENDER = 0.25; // la luz difusa no tiene detalle: ¼ de resolución basta
const INERCIA_PUNTERO = 0.06; // fracción del camino que recorre la aureola por fotograma a 60 Hz
const DURACION_PULSO = 700;
const TAU = Math.PI * 2;

function leerColor(nombre: string, respaldo: Color): Color {
  const valor = getComputedStyle(document.documentElement).getPropertyValue(nombre).trim();
  const rgb = valor.match(/rgba?\(([^)]+)\)/i);
  if (rgb) {
    const p = rgb[1].split(',').map((x) => parseFloat(x));
    return [p[0], p[1], p[2], Number.isFinite(p[3]) ? p[3] : 1];
  }
  const hex = valor.match(/^#([0-9a-f]{6})$/i);
  if (hex) {
    const n = parseInt(hex[1], 16);
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255, 1];
  }
  return respaldo;
}

const css = (c: Color, alfa = c[3]) => `rgba(${c[0]}, ${c[1]}, ${c[2]}, ${alfa})`;

export function FondoDinamico() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d', { alpha: false });
    if (!canvas || !ctx) return;

    const reducido = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const punteroFino = window.matchMedia('(hover: hover) and (pointer: fine)').matches;

    // Colores desde tokens.css: la paleta vive en un solo sitio
    const colores = {
      base: leerColor('--color-fondo', [245, 245, 245, 1]),
      carmesi: leerColor('--fondo-onda-carmesi', [225, 27, 34, 0.11]),
      blanco: leerColor('--fondo-onda-blanco', [255, 255, 255, 0.85]),
      perla: leerColor('--fondo-onda-perla', [35, 31, 32, 0.05]),
    };

    let ancho = 0;
    let alto = 0;
    let escala = 1;

    function medir() {
      ancho = window.innerWidth;
      alto = window.innerHeight;
      escala = Math.min(window.devicePixelRatio || 1, 1.5) * ESCALA_RENDER;
      canvas!.width = Math.max(1, Math.round(ancho * escala));
      canvas!.height = Math.max(1, Math.round(alto * escala));
    }

    // Estado del movimiento (todo en px CSS)
    let flujo = 8; // tiempo de las ondas; corre más rápido mientras se hace scroll
    const puntero = { x: 0, y: 0, objetivoX: 0, objetivoY: 0, intensidad: 0, objetivoIntensidad: 0 };
    let scrollSuave = window.scrollY;
    let scrollPrevio = window.scrollY;
    let velocidadScroll = 0;
    const pulsos: number[] = [];

    function dibujar(ahora: number) {
      ctx!.setTransform(escala, 0, 0, escala, 0, 0);
      ctx!.globalCompositeOperation = 'source-over';
      ctx!.fillStyle = css(colores.base, 1);
      ctx!.fillRect(0, 0, ancho, alto);

      const cx = ancho / 2;
      const cy = alto / 2;
      const lado = Math.max(ancho, alto);
      // Profundidad por scroll: las ondas suben y giran un poco, cada capa según su distancia
      const avance = Math.tanh(scrollSuave / 900);
      const giro = 0.12 * Math.tanh(scrollSuave / 1600);
      // Parallax del ratón: desplazamiento desde el centro, más en las capas cercanas
      const px = punteroFino ? (puntero.x - cx) * puntero.intensidad : 0;
      const py = punteroFino ? (puntero.y - cy) * puntero.intensidad : 0;

      for (const onda of ONDAS) {
        const color = colores[onda.color];
        const alfa = color[3] * onda.intensidad * 0.62; // las luces se solapan: cada una aporta un poco
        ctx!.save();
        ctx!.translate(cx, cy);
        ctx!.rotate(giro * onda.profundidad * (onda.color === 'carmesi' ? -1 : 1));
        ctx!.translate(-cx + px * 0.05 * onda.profundidad, -cy + py * 0.05 * onda.profundidad - 140 * onda.profundidad * avance);

        for (let j = 0; j < LUCES_POR_ONDA; j++) {
          const u = j / (LUCES_POR_ONDA - 1);
          const x = (-0.15 + 1.3 * u) * ancho;
          // Dos senos desfasados que viajan en sentidos opuestos: la ondulación nunca se repite igual
          const y =
            onda.base * alto +
            onda.amplitud *
              alto *
              (0.7 * Math.sin(TAU * onda.k * u + TAU * onda.velocidad * flujo + onda.fase) +
                0.3 * Math.sin(TAU * onda.k * 1.9 * u - TAU * onda.velocidad * 1.3 * flujo + onda.fase * 1.3));
          const r = onda.radio * lado * (0.85 + 0.2 * Math.sin(0.5 * flujo + j * 1.3 + onda.fase));
          const g = ctx!.createRadialGradient(x, y, 0, x, y, r);
          g.addColorStop(0, css(color, alfa));
          g.addColorStop(0.55, css(color, alfa * 0.45));
          g.addColorStop(1, css(color, 0));
          ctx!.fillStyle = g;
          ctx!.fillRect(x - r, y - r, r * 2, r * 2);
        }
        ctx!.restore();
      }

      // Aureola cálida que sigue al ratón
      if (punteroFino && puntero.intensidad > 0.01) {
        const r = Math.min(ancho, alto) * 0.42;
        const g = ctx!.createRadialGradient(puntero.x, puntero.y, 0, puntero.x, puntero.y, r);
        g.addColorStop(0, css(colores.blanco, 0.6 * puntero.intensidad));
        g.addColorStop(0.4, css(colores.carmesi, 0.06 * puntero.intensidad));
        g.addColorStop(1, css(colores.carmesi, 0));
        ctx!.fillStyle = g;
        ctx!.fillRect(puntero.x - r, puntero.y - r, r * 2, r * 2);
      }

      // Pulsos: una onda expansiva desde la esquina superior derecha (donde está la bolsa)
      for (let i = pulsos.length - 1; i >= 0; i--) {
        const p = (ahora - pulsos[i]) / DURACION_PULSO;
        if (p >= 1) {
          pulsos.splice(i, 1);
          continue;
        }
        const avancePulso = 1 - Math.pow(1 - p, 3);
        const ox = ancho - 48;
        const oy = 24;
        const radio = Math.max(2, avancePulso * Math.hypot(ancho, alto) * 0.8);
        const resto = 1 - p;
        const g = ctx!.createRadialGradient(ox, oy, radio * 0.55, ox, oy, radio);
        g.addColorStop(0, css(colores.carmesi, 0));
        g.addColorStop(0.55, css(colores.carmesi, 0.14 * resto));
        g.addColorStop(0.8, css(colores.blanco, 0.55 * resto));
        g.addColorStop(1, css(colores.blanco, 0));
        ctx!.fillStyle = g;
        ctx!.fillRect(0, 0, ancho, alto);
      }
    }

    function actualizar(dt: number) {
      const k = 1 - Math.pow(1 - INERCIA_PUNTERO, dt * 60); // lerp independiente de la frecuencia
      puntero.x += (puntero.objetivoX - puntero.x) * k;
      puntero.y += (puntero.objetivoY - puntero.y) * k;
      puntero.intensidad += (puntero.objetivoIntensidad - puntero.intensidad) * k;

      const y = window.scrollY;
      velocidadScroll += (Math.abs(y - scrollPrevio) / Math.max(dt, 0.001) - velocidadScroll) * 0.1;
      scrollPrevio = y;
      scrollSuave += (y - scrollSuave) * (1 - Math.pow(1 - 0.08, dt * 60));
      flujo += dt * (1 + Math.min(2, velocidadScroll / 900));
    }

    medir();

    // Movimiento reducido: un solo fotograma, sin bucle ni interacción
    if (reducido) {
      dibujar(performance.now());
      const alRedimensionar = () => {
        medir();
        dibujar(performance.now());
      };
      window.addEventListener('resize', alRedimensionar);
      return () => window.removeEventListener('resize', alRedimensionar);
    }

    let raf = 0;
    let sondeo = 0;
    let ultimo = 0;
    const hayDialogo = () => document.querySelector('.modal-backdrop') !== null;

    function fotograma(ahora: number) {
      raf = 0;
      if (document.hidden) return; // visibilitychange lo reanuda
      if (hayDialogo()) {
        // El velo ya desenfoca el fondo: detener el bucle libera la GPU (el backdrop-filter no se recalcula)
        sondeo = window.setTimeout(reanudar, 300);
        return;
      }
      const dt = ultimo ? Math.min(0.05, (ahora - ultimo) / 1000) : 1 / 60;
      ultimo = ahora;
      actualizar(dt);
      dibujar(ahora);
      raf = requestAnimationFrame(fotograma);
    }

    function reanudar() {
      sondeo = 0;
      if (raf || document.hidden) return;
      ultimo = 0; // sin salto de tiempo tras la pausa
      raf = requestAnimationFrame(fotograma);
    }

    const alMoverPuntero = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse') return;
      if (puntero.objetivoIntensidad === 0 && puntero.intensidad < 0.01) {
        // La primera vez aparece donde está el ratón, sin cruzar la pantalla
        puntero.x = e.clientX;
        puntero.y = e.clientY;
      }
      puntero.objetivoX = e.clientX;
      puntero.objetivoY = e.clientY;
      puntero.objetivoIntensidad = 1;
    };
    const alSalirPuntero = (e: MouseEvent) => {
      if (!e.relatedTarget) puntero.objetivoIntensidad = 0;
    };
    const alPulsar = () => {
      pulsos.push(performance.now());
      reanudar();
    };
    const alCambiarVisibilidad = () => {
      if (!document.hidden) reanudar();
    };
    const alRedimensionar = () => {
      medir();
      if (!raf) dibujar(performance.now());
    };

    if (punteroFino) {
      window.addEventListener('pointermove', alMoverPuntero, { passive: true });
      document.addEventListener('mouseout', alSalirPuntero);
    }
    window.addEventListener(EVENTO_PULSO_FONDO, alPulsar);
    document.addEventListener('visibilitychange', alCambiarVisibilidad);
    window.addEventListener('resize', alRedimensionar);
    raf = requestAnimationFrame(fotograma);

    return () => {
      if (raf) cancelAnimationFrame(raf);
      if (sondeo) window.clearTimeout(sondeo);
      window.removeEventListener('pointermove', alMoverPuntero);
      document.removeEventListener('mouseout', alSalirPuntero);
      window.removeEventListener(EVENTO_PULSO_FONDO, alPulsar);
      document.removeEventListener('visibilitychange', alCambiarVisibilidad);
      window.removeEventListener('resize', alRedimensionar);
    };
  }, []);

  return <canvas ref={canvasRef} className="fondo-dinamico" aria-hidden="true" />;
}
