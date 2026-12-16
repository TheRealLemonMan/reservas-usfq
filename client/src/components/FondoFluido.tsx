import { Suspense, lazy } from 'react';
import { useCalidad } from '../lib/calidad';

// El fondo fluido (three.js, ~270 kB gzip) se carga en un chunk aparte para no retrasar el primer render;
// mientras llega, el html pinta la base marfil (--color-fondo).
const FondoShaderUSFQ = lazy(() => import('./FondoShaderUSFQ'));

/**
 * Fondo según la calidad (lib/calidad.ts):
 *  - `alta` y `media`: el fluido 3D (en `media`, a media resolución y 30 fps).
 *  - `ahorro`: la misma paleta en CSS (marfil, rojo vivo y coral) con un vaivén lento que solo mueve `transform`;
 *    no descarga ni arranca three.js. Con movimiento reducido queda quieto.
 */
export function FondoFluido() {
  const calidad = useCalidad();
  if (calidad === 'ahorro') return <div className="fondo-shader fondo-estatico" aria-hidden="true" />;
  return (
    <Suspense fallback={null}>
      <FondoShaderUSFQ calidad={calidad} />
    </Suspense>
  );
}
