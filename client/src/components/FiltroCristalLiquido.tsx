import { useEffect } from 'react';

/**
 * Cristal Líquido Óptico: qué superficies están a la vista y el reflejo que sigue al cursor.
 *
 * - Un IntersectionObserver marca `data-en-vista` en cada `.cristal-liquido` visible (con 120 px de margen).
 *   El fondo de partículas (FondoDinamico.tsx) dibuja la lente SDF solo debajo de esas superficies.
 * - El reflejo especular escribe `--mx` / `--my` (px) en la superficie con `data-cristal-brillo` que está
 *   bajo el ratón, como mucho una vez por fotograma; al salir se borran. Solo con ratón y sin movimiento reducido.
 *
 * No renderiza nada.
 */

export function FiltroCristalLiquido() {
  // Superficies a la vista: solo esas reciben la lente del fondo
  useEffect(() => {
    const visor = new IntersectionObserver(
      (entradas) => {
        for (const e of entradas) {
          const el = e.target as HTMLElement;
          if (e.isIntersecting) el.dataset.enVista = '';
          else delete el.dataset.enVista;
        }
      },
      { rootMargin: '120px' },
    );
    const observadas = new WeakSet<Element>();
    const buscar = () => {
      for (const el of document.querySelectorAll('.cristal-liquido')) {
        if (observadas.has(el)) continue;
        observadas.add(el);
        visor.observe(el);
      }
    };
    let pendiente = 0;
    const mutaciones = new MutationObserver(() => {
      if (pendiente) return;
      pendiente = requestAnimationFrame(() => {
        pendiente = 0;
        buscar();
      });
    });
    buscar();
    mutaciones.observe(document.getElementById('root') ?? document.body, { childList: true, subtree: true });
    return () => {
      if (pendiente) cancelAnimationFrame(pendiente);
      mutaciones.disconnect();
      visor.disconnect();
    };
  }, []);

  // Reflejo especular: --mx / --my en la superficie bajo el ratón, como mucho una vez por fotograma
  useEffect(() => {
    const conBrillo =
      window.matchMedia('(hover: hover) and (pointer: fine)').matches &&
      !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (!conBrillo) return;

    let actual: HTMLElement | null = null;
    let x = 0;
    let y = 0;
    let raf = 0;

    const soltar = (el: HTMLElement | null) => {
      el?.style.removeProperty('--mx');
      el?.style.removeProperty('--my');
    };

    const pintar = () => {
      raf = 0;
      if (!actual) return;
      const r = actual.getBoundingClientRect();
      actual.style.setProperty('--mx', `${Math.round(x - r.left)}px`);
      actual.style.setProperty('--my', `${Math.round(y - r.top)}px`);
    };

    const alMover = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse') return;
      const el = (e.target as Element | null)?.closest<HTMLElement>('[data-cristal-brillo]') ?? null;
      if (el !== actual) {
        soltar(actual);
        actual = el;
      }
      if (!actual) return;
      x = e.clientX;
      y = e.clientY;
      if (!raf) raf = requestAnimationFrame(pintar);
    };

    const alSalir = (e: MouseEvent) => {
      if (e.relatedTarget) return;
      soltar(actual);
      actual = null;
    };

    window.addEventListener('pointermove', alMover, { passive: true });
    document.addEventListener('mouseout', alSalir);
    return () => {
      if (raf) cancelAnimationFrame(raf);
      soltar(actual);
      window.removeEventListener('pointermove', alMover);
      document.removeEventListener('mouseout', alSalir);
    };
  }, []);

  return null;
}
