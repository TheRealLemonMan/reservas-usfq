import { useRef, type FocusEvent, type ReactNode } from 'react';
import { SOLO_PARTICULAS } from '../lib/capturaVidrio';
import { useCalidad } from '../lib/calidad';
import { GlassLayer, type GlassOptics } from './liquid-glass/glass-layer';

// Tarjeta de vidrio del login, con la misma arquitectura ligera que TarjetaVidrio en el catálogo.
// Antes era un GlassCard `live`, que no deja pasar `except`: el motor volvía a pintar el DOM completo de la
// página en cada fotograma, y en el celular el login iba a tirones (sobre todo al abrir el teclado).
//
//  - Calidad `alta`: GlassLayer en vivo que copia solo el fondo fluido y las partículas (SOLO_PARTICULAS).
//    Mientras un campo del formulario tiene el foco, la copia se congela (`data-glass-pausa`, el cambio local
//    de liquid-glass/glass-layer.tsx): escribir y abrir el teclado virtual no cuestan un fotograma de vidrio.
//  - Calidad `media` y `ahorro` (también con movimiento reducido, que fuerza ahorro): vidrio estático en CSS
//    (.vidrio-login-estatico): el mismo 88 % de blanco con 3 px de escarcha, sin lienzo ni copias por cuadro.
//
// Cara de 88 % de blanco: con 85 % el enlace rojo quedaba en 4,48:1 sobre las crestas rojas; con 88 % el texto
// gris y el enlace mantienen ≥ 4,5:1.
const TINTE = 0.88;
const ESCARCHA_PX = 3;

/** La óptica clara de GlassCard (canto que tira hacia el centro, escarcha y saturación), sin reflejo del entorno. */
const OPTICA: GlassOptics = {
  bendMode: 'radial',
  borderAlpha: 0,
  outlineAlpha: 0,
  frostMix: 1,
  frostEdge: 1,
  saturation: 1.5,
  refraction: 1,
  bendDepth: 0.7,
  bendCurve: 12,
  dispersion: 0,
  magnify: 0,
  light: 0,
  cursorLight: false,
  // Fotografiar el entorno del canto se compara en la CPU en cada cuadro; bajo 88 % de blanco no se ve
  mirror: 0,
  // La sombra es CSS (.login-card::after)
  shadow: 0,
};

const esCampo = (el: EventTarget | null) => el instanceof HTMLElement && el.matches('input, textarea, select');

type Props = { children: ReactNode; className?: string };

export function VidrioLogin({ children, className = '' }: Props) {
  const enVivo = useCalidad() === 'alta';
  const ref = useRef<HTMLDivElement>(null);

  if (!enVivo) {
    return <div className={`login-card vidrio-login-estatico ${className}`}>{children}</div>;
  }

  // Foco en un campo → vidrio congelado; al salir a un botón o fuera de la tarjeta vuelve a ir en vivo
  const alEnfocar = (e: FocusEvent<HTMLDivElement>) => {
    ref.current?.toggleAttribute('data-glass-pausa', esCampo(e.target));
  };
  const alDesenfocar = (e: FocusEvent<HTMLDivElement>) => {
    const destino = e.relatedTarget;
    if (!(destino instanceof Node && e.currentTarget.contains(destino) && esCampo(destino))) {
      ref.current?.removeAttribute('data-glass-pausa');
    }
  };

  return (
    <div
      ref={ref}
      data-glass-host=""
      className={`login-card ${className}`}
      onFocus={alEnfocar}
      onBlur={alDesenfocar}
    >
      {/* La capa de vidrio debe ser el primer hijo del anfitrión */}
      <GlassLayer
        material="clear"
        tint={TINTE}
        blur={ESCARCHA_PX}
        live
        swell={false}
        except={SOLO_PARTICULAS}
        optics={OPTICA}
      />
      {children}
    </div>
  );
}
