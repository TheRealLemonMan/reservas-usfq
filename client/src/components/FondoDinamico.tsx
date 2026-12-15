import { useEffect, useRef } from 'react';
import { EVENTO_PULSO_FONDO } from '../lib/pulsoFondo';
import { ABERRACION_LENTE, DESPLAZAMIENTO_LENTE, mapaLente, muestrearLente, type MuestraLente } from '../lib/lenteCristal';

/**
 * Fondo de partículas en Canvas 2D: puntos en Rojo USFQ (70 %) y Negro USFQ (30 %) sobre `--color-fondo`,
 * en tres capas de profundidad que derivan despacio, reaccionan al ratón, al scroll y al pulso del carrito.
 *
 * Contraste garantizado: cada partícula se pinta con un color OPACO ya mezclado con la base (no con alfa),
 * así dos puntos encimados nunca oscurecen más que uno. La opacidad máxima por vista sale de tokens.css
 * (`--particula-alfa-tienda`, `--particula-alfa-login`) y está calculada para que el gris #5C5F62 mantenga
 * ≥ 4,5:1 sobre el píxel más oscuro del fondo en catálogo y administración.
 *
 * Rendimiento: 190 partículas en escritorio y 90 en el celular, DPR acotado a 2, sin sombras ni filtros;
 * las líneas se agrupan por tono en pocos trazos.
 *
 * Cristal Líquido Óptico: debajo de cada `.cristal-liquido` visible (`data-en-vista`), las partículas se
 * dibujan como se verían a través del vidrio, leyendo el mapa SDF de `lib/lenteCristal.ts`: en el borde
 * (22 % exterior) se desplazan hacia fuera, se estiran a lo largo de la normal y llevan un fleco rojo
 * (aberración); en el centro, vidrio claro, se ven a través ampliadas un 25 % y al 55 %. Nada de esto supera
 * la opacidad máxima de la vista.
 * El bucle se detiene con la pestaña oculta y con un diálogo o el carrito abierto. Con movimiento reducido
 * se dibuja una constelación estática en un solo fotograma.
 */

type RGB = [number, number, number];

interface Capa {
  /** Radio mínimo y máximo en px CSS */
  radio: [number, number];
  /** Velocidad de deriva en px/s */
  deriva: number;
  /** Fracción del scroll que recorre (parallax: lo cercano se mueve más) */
  parallax: number;
  /** Fracción de la opacidad máxima de la vista */
  intensidad: number;
  /** Cuánto la empuja el puntero y el pulso */
  respuesta: number;
}

// Tres capas: lejos (pequeña, lenta, tenue) → cerca (grande, más viva, más parallax)
const CAPAS: Capa[] = [
  { radio: [0.8, 1.2], deriva: 6, parallax: 0.05, intensidad: 0.65, respuesta: 0.5 },
  { radio: [1.2, 1.7], deriva: 10, parallax: 0.12, intensidad: 0.85, respuesta: 0.8 },
  { radio: [1.7, 2.2], deriva: 15, parallax: 0.22, intensidad: 1, respuesta: 1 },
];

const PROPORCION_ROJA = 0.7;
/** El Negro se ve más fuerte que el Rojo a la misma opacidad: va al 80 % para quedar debajo del tope de contraste */
const FACTOR_NEGRO = 0.8;
const RADIO_PUNTERO = 155;
/** Constelación en reposo: hilos entre vecinas a menos de esta distancia, a esta fracción de --particula-linea */
const DISTANCIA_CONSTELACION = 95;
const FRACCION_CONSTELACION = 0.45;
/** Tonos discretos de las líneas: un trazo por tono en vez de uno por línea */
const TONOS_LINEA = 8;
const DURACION_PULSO = 750;
const BANDA_PULSO = 110;
const FUERZA_PULSO = 2600;
const CRECIMIENTO_PULSO = 0.5;
const MARGEN = 24; // las partículas reaparecen por el borde opuesto fuera de la vista

function aleatorioSembrado(semilla: number) {
  // mulberry32: la misma constelación en cada carga (sin saltos entre recargas ni en las pruebas)
  let a = semilla >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function leerToken(nombre: string) {
  return getComputedStyle(document.documentElement).getPropertyValue(nombre).trim();
}

function leerColor(nombre: string, porDefecto: RGB): RGB {
  const v = leerToken(nombre);
  const hex = /^#([0-9a-f]{6})$/i.exec(v);
  if (hex) {
    const n = parseInt(hex[1], 16);
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  }
  const rgb = /rgba?\(\s*([\d.]+)[\s,]+([\d.]+)[\s,]+([\d.]+)/i.exec(v);
  return rgb ? [+rgb[1], +rgb[2], +rgb[3]] : porDefecto;
}

/** Canal alfa de un token rgba(); 1 si no tiene */
function leerAlfa(nombre: string, porDefecto: number) {
  const a = /rgba\([^)]*,\s*([\d.]+)\s*\)/i.exec(leerToken(nombre));
  return a ? +a[1] : porDefecto;
}

function leerNumero(nombre: string, porDefecto: number) {
  const n = parseFloat(leerToken(nombre));
  return Number.isFinite(n) ? n : porDefecto;
}

interface Particula {
  x: number;
  y: number;
  /** Desplazamiento elástico (puntero y pulso) y su velocidad */
  ox: number;
  oy: number;
  vx: number;
  vy: number;
  r: number;
  capa: Capa;
  roja: boolean;
  /** Dirección de deriva (rad) y fase de su ondulación */
  rumbo: number;
  fase: number;
  /** Brillo extra del pulso, 0–1 */
  brillo: number;
}

export function FondoDinamico() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d', { alpha: false });
    if (!canvas || !ctx) return;

    const reducido = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const punteroFino = window.matchMedia('(hover: hover) and (pointer: fine)').matches;

    const base = leerColor('--color-fondo', [245, 245, 245]);
    const rojo = leerColor('--particula-roja', [225, 27, 34]);
    const negro = leerColor('--particula-oscura', [35, 31, 32]);
    const linea = leerColor('--particula-linea', [225, 27, 34]);
    const alfaLinea = leerAlfa('--particula-linea', 0.14);
    const alfaTienda = leerNumero('--particula-alfa-tienda', 0.165);
    const alfaLogin = leerNumero('--particula-alfa-login', 0.48);

    /** Color opaco equivalente a `color` con opacidad `a` sobre la base: nunca se acumula al encimarse */
    const mezcla = (color: RGB, a: number) =>
      `rgb(${Math.round(base[0] + (color[0] - base[0]) * a)}, ${Math.round(base[1] + (color[1] - base[1]) * a)}, ${Math.round(base[2] + (color[2] - base[2]) * a)})`;
    const fondoCss = `rgb(${base[0]}, ${base[1]}, ${base[2]})`;

    const mapa = mapaLente();
    const enLogin = () => document.querySelector('.login-shell') !== null;
    const buscarDialogo = () => document.querySelector('.modal-backdrop, [role="dialog"][aria-modal="true"]') !== null;
    // Se actualiza con el MutationObserver de abajo, no en cada fotograma
    let dialogoAbierto = buscarDialogo();
    const hayDialogo = () => dialogoAbierto;

    let ancho = 0;
    let alto = 0;
    let dpr = 1;
    let particulas: Particula[] = [];
    // Opacidad máxima de la vista actual; se interpola al pasar del login al catálogo
    let alfaVista = enLogin() ? alfaLogin : alfaTienda;
    let alfaObjetivo = alfaVista;

    function crear() {
      const azar = aleatorioSembrado(20261214);
      const cantidad = window.innerWidth < 768 ? 90 : 190;
      particulas = Array.from({ length: cantidad }, (_, i) => {
        const capa = CAPAS[i % CAPAS.length];
        return {
          x: azar() * ancho,
          y: azar() * alto,
          ox: 0,
          oy: 0,
          vx: 0,
          vy: 0,
          r: capa.radio[0] + azar() * (capa.radio[1] - capa.radio[0]),
          capa,
          roja: azar() < PROPORCION_ROJA,
          rumbo: azar() * Math.PI * 2,
          fase: azar() * Math.PI * 2,
          brillo: 0,
        };
      });
    }

    function medir() {
      const antes = window.innerWidth < 768;
      const nuevoAncho = window.innerWidth;
      const nuevoAlto = window.innerHeight;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas!.width = Math.round(nuevoAncho * dpr);
      canvas!.height = Math.round(nuevoAlto * dpr);
      const escalar = ancho > 0;
      if (escalar) {
        // Al redimensionar, las partículas conservan su posición relativa
        for (const p of particulas) {
          p.x *= nuevoAncho / ancho;
          p.y *= nuevoAlto / alto;
        }
      }
      ancho = nuevoAncho;
      alto = nuevoAlto;
      if (!escalar || antes !== window.innerWidth < 768) crear();
    }

    // Estado de la interacción
    const puntero = { x: -9999, y: -9999, activo: false };
    let pulsos: number[] = [];

    const envolver = (v: number, tam: number) => ((((v + MARGEN) % (tam + MARGEN * 2)) + tam + MARGEN * 2) % (tam + MARGEN * 2)) - MARGEN;

    /** Posición en pantalla: deriva + parallax del scroll (envuelto) + desplazamiento elástico */
    // El scroll se lee una vez por fotograma (leerlo por partícula costaba más que dibujarla)
    let scrollY = window.scrollY;
    function posicion(p: Particula) {
      const scroll = scrollY * p.capa.parallax;
      return { x: envolver(p.x, ancho) + p.ox, y: envolver(p.y - scroll, alto) + p.oy };
    }

    function dibujar(ahora: number) {
      ctx!.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx!.fillStyle = fondoCss;
      ctx!.fillRect(0, 0, ancho, alto);

      scrollY = window.scrollY;
      const posiciones = particulas.map(posicion);

      // Superficies de cristal a la vista y cómo se ve cada partícula a través de ellas
      // Rectángulos copiados a objetos planos: leer un DOMRect cruza al código nativo en cada propiedad
      const lentes: { x1: number; y1: number; x2: number; y2: number; w: number; h: number }[] = [];
      for (const el of document.querySelectorAll('.cristal-liquido[data-en-vista]')) {
        const r = el.getBoundingClientRect();
        if (r.width > 40 && r.height > 40 && r.bottom > 0 && r.top < alto) {
          lentes.push({ x1: r.left, y1: r.top, x2: r.right, y2: r.bottom, w: r.width, h: r.height });
        }
      }
      const enLente = (x: number, y: number): MuestraLente | null => {
        for (let n = 0; n < lentes.length; n++) {
          const r = lentes[n];
          if (x < r.x1 || x > r.x2 || y < r.y1 || y > r.y2) continue;
          const s = muestrearLente(mapa, ((x - r.x1) / r.w) * 2 - 1, ((y - r.y1) / r.h) * 2 - 1);
          if (s) return s;
        }
        return null;
      };
      const vistas = posiciones.map((q) => {
        const s = lentes.length ? enLente(q.x, q.y) : null;
        // Borde de la lente: la partícula aparece desplazada hacia fuera
        if (s && s.mascara > 0.02) return { x: q.x + s.nx * DESPLAZAMIENTO_LENTE, y: q.y + s.ny * DESPLAZAMIENTO_LENTE, s };
        return { x: q.x, y: q.y, s };
      });

      // Líneas agrupadas por tono (opaco premezclado, nunca por encima del tope de la vista).
      // Tono k ∈ 1..TONOS_LINEA → opacidad alfaLinea · k / TONOS_LINEA.
      const tope = Math.min(alfaLinea, alfaVista);
      const grupos: number[][] = Array.from({ length: TONOS_LINEA + 1 }, () => []);
      const agregar = (fraccion: number, x1: number, y1: number, x2: number, y2: number) => {
        const k = Math.round(Math.min(1, fraccion) * TONOS_LINEA);
        if (k > 0) grupos[k].push(x1, y1, x2, y2);
      };

      // Constelación sutil entre vecinas próximas (en reposo y con movimiento reducido)
      // Rejilla de celdas del tamaño del alcance: cada partícula solo mira sus 9 celdas vecinas
      const d2max = DISTANCIA_CONSTELACION * DISTANCIA_CONSTELACION;
      const columnas = Math.ceil((ancho + 2 * MARGEN) / DISTANCIA_CONSTELACION) + 1;
      const celdas = new Map<number, number[]>();
      const celdaDe = (x: number, y: number) =>
        Math.floor((y + MARGEN) / DISTANCIA_CONSTELACION) * columnas + Math.floor((x + MARGEN) / DISTANCIA_CONSTELACION);
      for (let i = 0; i < vistas.length; i++) {
        const c = celdaDe(vistas[i].x, vistas[i].y);
        const lista = celdas.get(c);
        if (lista) lista.push(i);
        else celdas.set(c, [i]);
      }
      for (let i = 0; i < vistas.length; i++) {
        const a = vistas[i];
        const fila = Math.floor((a.y + MARGEN) / DISTANCIA_CONSTELACION);
        const col = Math.floor((a.x + MARGEN) / DISTANCIA_CONSTELACION);
        for (let df = -1; df <= 1; df++) {
          for (let dc = -1; dc <= 1; dc++) {
            const vecinas = celdas.get((fila + df) * columnas + col + dc);
            if (!vecinas) continue;
            for (const j of vecinas) {
              if (j <= i) continue;
              const b = vistas[j];
              const dx = a.x - b.x;
              const dy = a.y - b.y;
              const d2 = dx * dx + dy * dy;
              if (d2 > d2max) continue;
              agregar(FRACCION_CONSTELACION * (1 - Math.sqrt(d2) / DISTANCIA_CONSTELACION), a.x, a.y, b.x, b.y);
            }
          }
        }
      }

      // Filamentos carmesí entre el puntero y las partículas cercanas
      if (!reducido && puntero.activo) {
        for (const q of vistas) {
          const d = Math.hypot(q.x - puntero.x, q.y - puntero.y);
          if (d > RADIO_PUNTERO) continue;
          agregar(1 - d / RADIO_PUNTERO, puntero.x, puntero.y, q.x, q.y);
        }
      }

      ctx!.lineWidth = 0.8;
      for (let k = 1; k <= TONOS_LINEA; k++) {
        const g = grupos[k];
        if (!g.length) continue;
        ctx!.strokeStyle = mezcla(linea, (tope * k) / TONOS_LINEA);
        ctx!.beginPath();
        for (let n = 0; n < g.length; n += 4) {
          ctx!.moveTo(g[n], g[n + 1]);
          ctx!.lineTo(g[n + 2], g[n + 3]);
        }
        ctx!.stroke();
      }

      for (let i = 0; i < particulas.length; i++) {
        const p = particulas[i];
        const q = vistas[i];
        // Respiración muy lenta de la opacidad (±8 %), el pulso la lleva hasta el tope de la vista
        const respira = reducido ? 1 : 0.92 + 0.08 * Math.sin(ahora / 1000 * 0.6 + p.fase);
        const intensidad = Math.min(1, p.capa.intensidad * respira + (1 - p.capa.intensidad) * p.brillo);
        const alfa = alfaVista * intensidad * (p.roja ? 1 : FACTOR_NEGRO);
        const color = p.roja ? rojo : negro;
        const radio = p.r * (1 + CRECIMIENTO_PULSO * p.brillo);
        const s = q.s;

        if (!s) {
          ctx!.fillStyle = mezcla(color, alfa);
          ctx!.beginPath();
          ctx!.arc(q.x, q.y, radio, 0, Math.PI * 2);
          ctx!.fill();
          continue;
        }

        // Centro de vidrio claro: la partícula se ve a través, ampliada un 25 % (lente convexa) y más tenue;
        // en la banda pasa a la versión doblada del borde, nítida en el canto
        const nitidez = Math.min(1, s.mascara * 1.5);
        if (nitidez < 1) {
          ctx!.fillStyle = mezcla(color, alfa * 0.55 * (1 - nitidez));
          ctx!.beginPath();
          ctx!.arc(q.x, q.y, radio * 1.25, 0, Math.PI * 2);
          ctx!.fill();
        }
        if (nitidez > 0) {
          // Borde de lente: estirada a lo largo de la normal, con el fleco rojo un poco más afuera
          const f = s.fuerza;
          const angulo = Math.atan2(s.ny, s.nx);
          const rx = radio * (1 + 1.6 * f);
          const ry = radio * (1 + 0.4 * f);
          if (f > 0.05) {
            const ux = s.nx / f;
            const uy = s.ny / f;
            ctx!.fillStyle = mezcla(rojo, alfa * 0.7 * nitidez);
            ctx!.beginPath();
            ctx!.ellipse(q.x + ux * ABERRACION_LENTE * f, q.y + uy * ABERRACION_LENTE * f, rx, ry, angulo, 0, Math.PI * 2);
            ctx!.fill();
          }
          ctx!.fillStyle = mezcla(color, alfa * nitidez);
          ctx!.beginPath();
          ctx!.ellipse(q.x, q.y, rx, ry, angulo, 0, Math.PI * 2);
          ctx!.fill();
        }
      }
    }

    function actualizar(dt: number, ahora: number) {
      alfaVista += (alfaObjetivo - alfaVista) * (1 - Math.pow(0.02, dt)); // ~1 s al cambiar de vista

      // Frente de cada pulso: radio actual (salida cúbica) desde la esquina de la bolsa
      const ox = ancho - 48;
      const oy = 24;
      const diagonal = Math.hypot(ancho, alto);
      pulsos = pulsos.filter((t) => ahora - t < DURACION_PULSO);
      const frentes = pulsos.map((t) => {
        const k = (ahora - t) / DURACION_PULSO;
        return { radio: (1 - Math.pow(1 - k, 3)) * diagonal, fuerza: 1 - k };
      });

      for (const p of particulas) {
        // Deriva orgánica: rumbo que ondula despacio
        p.rumbo += Math.sin(ahora / 1000 * 0.3 + p.fase) * 0.002;
        p.x += Math.cos(p.rumbo) * p.capa.deriva * dt;
        p.y += Math.sin(p.rumbo) * p.capa.deriva * dt;

        const q = posicion(p); // usa el scrollY leído en este fotograma
        let fx = 0;
        let fy = 0;

        // Puntero: repulsión suave dentro de RADIO_PUNTERO
        if (puntero.activo) {
          const dx = q.x - puntero.x;
          const dy = q.y - puntero.y;
          const d = Math.hypot(dx, dy);
          if (d < RADIO_PUNTERO && d > 0.01) {
            const f = (1 - d / RADIO_PUNTERO) ** 2 * 900 * p.capa.respuesta;
            fx += (dx / d) * f;
            fy += (dy / d) * f;
          }
        }

        // Pulso: empuja hacia fuera y enciende las partículas por las que pasa el frente
        let brillo = 0;
        for (const frente of frentes) {
          const dx = q.x - ox;
          const dy = q.y - oy;
          const d = Math.hypot(dx, dy) || 1;
          const banda = Math.max(0, 1 - Math.abs(d - frente.radio) / BANDA_PULSO);
          if (banda > 0) {
            const f = banda * frente.fuerza * FUERZA_PULSO * p.capa.respuesta;
            fx += (dx / d) * f;
            fy += (dy / d) * f;
            brillo = Math.max(brillo, banda * frente.fuerza);
          }
        }
        p.brillo += (brillo - p.brillo) * (1 - Math.pow(0.0005, dt));

        // Resorte crítico-amortiguado que devuelve la partícula a su sitio (sin rebote visible)
        const rigidez = 38;
        const amortiguacion = 2 * Math.sqrt(rigidez) * 0.9;
        p.vx += (fx - rigidez * p.ox - amortiguacion * p.vx) * dt;
        p.vy += (fy - rigidez * p.oy - amortiguacion * p.vy) * dt;
        p.ox += p.vx * dt;
        p.oy += p.vy * dt;
      }
    }

    medir();

    // Movimiento reducido: un solo fotograma; se redibuja al redimensionar o al cambiar de vista
    if (reducido) {
      const redibujar = () => {
        alfaVista = alfaObjetivo = enLogin() ? alfaLogin : alfaTienda;
        dibujar(0);
      };
      const alRedimensionar = () => {
        medir();
        redibujar();
      };
      // Un fotograma por cambio: las tarjetas de cristal se mueven con el scroll y al cargar el catálogo
      let pendienteReducido = 0;
      const programar = () => {
        if (pendienteReducido) return;
        pendienteReducido = requestAnimationFrame(() => {
          pendienteReducido = 0;
          redibujar();
        });
      };
      const observador = new MutationObserver(programar);
      observador.observe(document.getElementById('root') ?? document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['data-en-vista'] });
      redibujar();
      window.addEventListener('resize', alRedimensionar);
      window.addEventListener('scroll', programar, { passive: true });
      return () => {
        if (pendienteReducido) cancelAnimationFrame(pendienteReducido);
        observador.disconnect();
        window.removeEventListener('resize', alRedimensionar);
        window.removeEventListener('scroll', programar);
      };
    }

    let raf = 0;
    let ultimo = 0;

    function fotograma(ahora: number) {
      raf = 0;
      if (document.hidden || hayDialogo()) return; // se reanuda con visibilitychange o al cerrar el diálogo
      const dt = ultimo ? Math.min(0.05, (ahora - ultimo) / 1000) : 1 / 60;
      ultimo = ahora;
      actualizar(dt, ahora);
      dibujar(ahora);
      raf = requestAnimationFrame(fotograma);
    }

    function reanudar() {
      if (raf || document.hidden || hayDialogo()) return;
      ultimo = 0; // sin salto de tiempo tras la pausa
      raf = requestAnimationFrame(fotograma);
    }

    // Diálogos y vista (login ↔ tienda): un observador en lugar de sondear en cada fotograma
    let pendiente = 0;
    const observador = new MutationObserver(() => {
      if (pendiente) return;
      pendiente = requestAnimationFrame(() => {
        pendiente = 0;
        alfaObjetivo = enLogin() ? alfaLogin : alfaTienda;
        dialogoAbierto = buscarDialogo();
        reanudar();
      });
    });
    observador.observe(document.getElementById('root') ?? document.body, { childList: true, subtree: true });

    const alMoverPuntero = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse') return;
      puntero.x = e.clientX;
      puntero.y = e.clientY;
      puntero.activo = true;
    };
    const alSalirPuntero = (e: MouseEvent) => {
      if (!e.relatedTarget) puntero.activo = false;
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
    dibujar(performance.now());
    reanudar();

    return () => {
      if (raf) cancelAnimationFrame(raf);
      if (pendiente) cancelAnimationFrame(pendiente);
      observador.disconnect();
      window.removeEventListener('pointermove', alMoverPuntero);
      document.removeEventListener('mouseout', alSalirPuntero);
      window.removeEventListener(EVENTO_PULSO_FONDO, alPulsar);
      document.removeEventListener('visibilitychange', alCambiarVisibilidad);
      window.removeEventListener('resize', alRedimensionar);
    };
  }, []);

  return <canvas ref={canvasRef} className="fondo-dinamico" aria-hidden="true" />;
}
