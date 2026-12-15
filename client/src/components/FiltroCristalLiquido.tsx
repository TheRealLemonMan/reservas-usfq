import { useEffect } from 'react';

/**
 * Cristal Líquido Óptico: el mapa de refracción SVG y el reflejo que sigue al cursor.
 *
 * - El filtro `#usfq-liquid-glass` dobla lo que hay detrás del canto de cada superficie `.cristal-liquido`
 *   (ruido muy suave + `feDisplacementMap`) y dobla el rojo un poco más que el cian, como el borde de una lente.
 *   Solo se activa (atributo `data-cristal-optico` en <html>) en Chromium de escritorio con ratón y sin
 *   movimiento reducido: Safari y Firefox no aplican filtros SVG en `backdrop-filter`, y en el celular
 *   cuesta GPU sin aportar nada a un dedo.
 * - El reflejo especular escribe `--mx` / `--my` (px) en la superficie que está bajo el ratón, como mucho
 *   una vez por fotograma. Al salir, se borran y el reflejo queda fuera de la superficie.
 */

const ID_FILTRO = 'usfq-liquid-glass';
const DESPLAZAMIENTO = 10;

function admiteRefraccion() {
  const marcas = (navigator as Navigator & { userAgentData?: { brands?: { brand: string }[] } }).userAgentData?.brands;
  const esChromium = !!marcas?.some((m) => /Chromium/i.test(m.brand));
  return (
    esChromium &&
    window.matchMedia('(hover: hover) and (pointer: fine)').matches &&
    !window.matchMedia('(prefers-reduced-motion: reduce)').matches &&
    !window.matchMedia('(prefers-reduced-transparency: reduce)').matches &&
    (navigator.hardwareConcurrency || 4) >= 4 &&
    CSS.supports('backdrop-filter', `url(#${ID_FILTRO})`)
  );
}

export function FiltroCristalLiquido() {
  useEffect(() => {
    const raiz = document.documentElement;
    if (admiteRefraccion()) raiz.dataset.cristalOptico = '';

    const conBrillo =
      window.matchMedia('(hover: hover) and (pointer: fine)').matches &&
      !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (!conBrillo) {
      return () => {
        delete raiz.dataset.cristalOptico;
      };
    }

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
      delete raiz.dataset.cristalOptico;
    };
  }, []);

  return (
    <svg
      aria-hidden="true"
      focusable="false"
      className="filtro-cristal"
      style={{ position: 'fixed', width: 0, height: 0, pointerEvents: 'none' }}
    >
      <filter id={ID_FILTRO} x="0%" y="0%" width="100%" height="100%" colorInterpolationFilters="sRGB">
        {/* Ruido muy suave y suavizado: curva lo de detrás sin granularlo */}
        <feTurbulence type="fractalNoise" baseFrequency="0.008 0.012" numOctaves="2" seed="7" result="ruido" />
        <feGaussianBlur in="ruido" stdDeviation="2" result="ruidoSuave" />
        {/* Aberración cromática leve: el rojo se dobla un poco más que el cian, así el color solo se separa
            donde el cristal curva el fondo (sin franjas fijas en los bordes) */}
        <feDisplacementMap
          in="SourceGraphic"
          in2="ruidoSuave"
          scale={DESPLAZAMIENTO}
          xChannelSelector="R"
          yChannelSelector="G"
          result="dobladoRojo"
        />
        <feDisplacementMap
          in="SourceGraphic"
          in2="ruidoSuave"
          scale={DESPLAZAMIENTO * 0.8}
          xChannelSelector="R"
          yChannelSelector="G"
          result="dobladoCian"
        />
        <feColorMatrix in="dobladoRojo" type="matrix" values="1 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 1 0" result="rojo" />
        <feColorMatrix in="dobladoCian" type="matrix" values="0 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 1 0" result="cian" />
        <feBlend in="rojo" in2="cian" mode="screen" />
      </filter>
    </svg>
  );
}
