import { Suspense, lazy } from 'react';

// El fondo fluido (three.js, ~270 kB gzip) se carga en un chunk aparte para no retrasar el primer render;
// mientras llega, el html pinta la base marfil (--color-fondo).
const FondoShaderUSFQ = lazy(() => import('./FondoShaderUSFQ'));

export function FondoFluido() {
  return (
    <Suspense fallback={null}>
      <FondoShaderUSFQ />
    </Suspense>
  );
}
