import { useEffect, useRef } from 'react';
import { useCalidad, type Calidad } from '../lib/calidad';
import { EVENTO_PULSO_FONDO } from '../lib/pulsoFondo';
import { colorToken, leerToken } from '../lib/tokens';

/**
 * Partículas en Canvas 2D: puntos y constelación en rojo profundo (`--particula-color`) sobre un canvas
 * TRANSPARENTE, encima del fondo fluido marfil y coral (FondoShaderUSFQ), en tres capas de profundidad que derivan
 * despacio, reaccionan al ratón, al scroll y al pulso del carrito.
 *
 * Se pintan con alfa real (el shader se ve entre ellas). La opacidad máxima por vista sale de tokens.css
 * (`--particula-alfa-tienda`, `--particula-alfa-login`); el texto suelto sobre el fondo lleva un halo marfil
 * (`--halo-texto-fondo`) para que una partícula detrás no le quite contraste.
 *
 * Rendimiento: 190 partículas en escritorio y 90 en el celular, DPR acotado a 2, sin sombras ni filtros;
 * las líneas se agrupan por tono en pocos trazos.
 *
 * La refracción de las superficies de vidrio la hace Liquid Glass (WebGL2, components/liquid-glass): su
 * dom-snapshot copia este canvas como textura, así el vidrio dobla las partículas reales que tiene detrás.
 * El bucle se detiene con la pestaña oculta, con un diálogo o el carrito abierto y mientras se escribe en el
 * formulario del login (el teclado virtual del celular abre sin competir con las partículas). Con movimiento reducido
 * se dibuja una constelación estática en un solo fotograma.
 *
 * Calidad (lib/calidad.ts): `alta` como arriba; `media` con ~60 % de las partículas y 30 fps; `ahorro` como el
 * movimiento reducido (un fotograma quieto, que se redibuja al hacer scroll o cambiar de vista).
 */

/** Partículas por calidad: [escritorio, celular]. */
const CANTIDAD: Record<Calidad, [number, number]> = { alta: [190, 90], media: [110, 54], ahorro: [80, 40] };
/** Intervalo mínimo entre cuadros en calidad media (30 fps). */
const INTERVALO_MEDIA_MS = 1000 / 30 - 2;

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

// Colores por lib/tokens.ts: el build minifica el valor de --velo-fondo de `rgba()` a hex de 8 dígitos, y la lectura anterior
// (solo `rgba()` y hex de 6 dígitos) dejaba el velo marfil en alfa 0 en producción: el texto quedaba sobre el rojo puro.
function leerColor(nombre: string, porDefecto: RGB): RGB {
  const [r, g, b] = colorToken(nombre, [...porDefecto, 1]);
  return [r, g, b];
}

/** Canal alfa de un token de color; 1 si es opaco */
function leerAlfa(nombre: string, porDefecto: number) {
  return colorToken(nombre, [0, 0, 0, porDefecto])[3];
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
  /** Dirección de deriva (rad) y fase de su ondulación */
  rumbo: number;
  fase: number;
  /** Brillo extra del pulso, 0–1 */
  brillo: number;
}

export function FondoDinamico() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const calidad = useCalidad();

  useEffect(() => {
    const canvas = canvasRef.current;
    // Con alfa: el canvas es transparente y deja ver el fondo fluido de debajo
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;

    const reducido = window.matchMedia('(prefers-reduced-motion: reduce)').matches || calidad === 'ahorro';
    const punteroFino = window.matchMedia('(hover: hover) and (pointer: fine)').matches;

    const blanco = leerColor('--particula-color', [255, 255, 255]);
    const linea = leerColor('--particula-linea', [179, 21, 27]);
    const alfaLinea = leerAlfa('--particula-linea', 0.5);
    // Velo marfil sobre el fluido: aclara las crestas rojas para que el texto oscuro suelto mantenga 4,5:1.
    // Se pinta aquí (y no con CSS) para que el Liquid Glass, que copia los canvas, lo refracte igual.
    const velo = leerColor('--velo-fondo', [255, 245, 237]);
    const alfaVelo = leerAlfa('--velo-fondo', 0);
    const veloCss = `rgba(${velo[0]}, ${velo[1]}, ${velo[2]}, ${alfaVelo})`;
    const alfaTienda = leerNumero('--particula-alfa-tienda', 0.36);
    const alfaLogin = leerNumero('--particula-alfa-login', 0.55);

    /** `color` con opacidad `a` (alfa real sobre el shader) */
    const conAlfa = (color: RGB, a: number) => `rgba(${color[0]}, ${color[1]}, ${color[2]}, ${a.toFixed(3)})`;

    const enLogin = () => document.querySelector('.login-shell') !== null;
    const buscarDialogo = () => document.querySelector('.modal-backdrop, [role="dialog"][aria-modal="true"]') !== null;
    // Se actualiza con el MutationObserver de abajo, no en cada fotograma
    let dialogoAbierto = buscarDialogo();
    const hayDialogo = () => dialogoAbierto;
    /** Un campo del login con el foco: las partículas se quedan en su último fotograma */
    const escribiendo = () => {
      const activo = document.activeElement;
      return activo instanceof HTMLElement && activo.matches('.login-card :is(input, textarea, select)');
    };

    let ancho = 0;
    let alto = 0;
    let dpr = 1;
    let particulas: Particula[] = [];
    // Opacidad máxima de la vista actual; se interpola al pasar del login al catálogo
    let alfaVista = enLogin() ? alfaLogin : alfaTienda;
    let alfaObjetivo = alfaVista;

    function crear() {
      const azar = aleatorioSembrado(20261214);
      const cantidad = CANTIDAD[calidad][window.innerWidth < 768 ? 1 : 0];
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
      ctx!.clearRect(0, 0, ancho, alto);
      if (alfaVelo > 0) {
        ctx!.fillStyle = veloCss;
        ctx!.fillRect(0, 0, ancho, alto);
      }

      // Quieto (ahorro o movimiento reducido): sin parallax, así el scroll no obliga a redibujar
      scrollY = reducido ? 0 : window.scrollY;
      const posiciones = particulas.map(posicion);

      const vistas = posiciones;

      // Líneas agrupadas por tono (nunca por encima del tope de la vista).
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

      // Filamentos entre el puntero y las partículas cercanas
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
        ctx!.strokeStyle = conAlfa(linea, (tope * k) / TONOS_LINEA);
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
        const alfa = alfaVista * intensidad;
        const radio = p.r * (1 + CRECIMIENTO_PULSO * p.brillo);
        ctx!.fillStyle = conAlfa(blanco, alfa);
        ctx!.beginPath();
        ctx!.arc(q.x, q.y, radio, 0, Math.PI * 2);
        ctx!.fill();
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
      // Un fotograma por cambio de vista (login ↔ tienda)
      let pendienteReducido = 0;
      const programar = () => {
        if (pendienteReducido) return;
        pendienteReducido = requestAnimationFrame(() => {
          pendienteReducido = 0;
          redibujar();
        });
      };
      const observador = new MutationObserver(programar);
      observador.observe(document.getElementById('root') ?? document.body, { childList: true, subtree: true });
      redibujar();
      window.addEventListener('resize', alRedimensionar);
      return () => {
        if (pendienteReducido) cancelAnimationFrame(pendienteReducido);
        observador.disconnect();
        window.removeEventListener('resize', alRedimensionar);
      };
    }

    let raf = 0;
    let ultimo = 0;

    function fotograma(ahora: number) {
      raf = 0;
      // Se reanuda con visibilitychange, al cerrar el diálogo o al salir del campo (focusout)
      if (document.hidden || hayDialogo() || escribiendo()) return;
      // Calidad media: un cuadro de cada dos a 60 Hz (de cada cuatro o cinco a 120–144 Hz)
      if (calidad === 'media' && ultimo && ahora - ultimo < INTERVALO_MEDIA_MS) {
        raf = requestAnimationFrame(fotograma);
        return;
      }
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
    // Al salir de un campo: el siguiente fotograma comprueba si el foco pasó a otro campo del login
    const alSalirDeCampo = () => reanudar();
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
    document.addEventListener('focusout', alSalirDeCampo);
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
      document.removeEventListener('focusout', alSalirDeCampo);
      window.removeEventListener('resize', alRedimensionar);
    };
  }, [calidad]);

  return <canvas ref={canvasRef} className="fondo-dinamico" aria-hidden="true" />;
}
