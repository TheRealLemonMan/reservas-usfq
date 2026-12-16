import { useEffect, useRef, useState, type HTMLAttributes } from 'react';
import { VidrioActivo } from '../lib/vidrioActivo';

/** El navegador avisa con este evento cuando un elemento con `content-visibility: auto` entra o sale del pintado. */
const soportado = typeof window !== 'undefined' && 'oncontentvisibilityautostatechange' in window;

/** Filas por bloque en las listas largas: con ~970 equipos quedan ~49 bloques. */
export const FILAS_POR_BLOQUE = 20;

/**
 * Bloque de filas de una lista larga (inventario del administrador) con `content-visibility: auto`
 * (`.bloque-vidrio`): fuera de pantalla no se pinta ni se compone. Sus BotonVidrio montan el vidrio solo
 * mientras el bloque se pinta; fuera de pantalla son botones planos con las mismas clases, que nadie ve.
 *
 * Por qué bloques y no filas: cada vidrio trae su IntersectionObserver y `content-visibility: auto` también
 * se calcula por elemento; con el fondo animado el navegador recalcula todos en cada cuadro. Con ~970 filas
 * eso eran ~1 s de cada 2 con la CPU ×4; con ~49 bloques y unos 20–40 vidrios vivos, el costo vuelve al de antes.
 * Sin soporte del evento, el vidrio se monta siempre.
 */
export function BloqueVidrio({ className = '', children, ...rest }: HTMLAttributes<HTMLDivElement>) {
  const ref = useRef<HTMLDivElement>(null);
  const [pintado, setPintado] = useState(!soportado);

  useEffect(() => {
    const bloque = ref.current;
    if (!bloque || !soportado) return;
    const alCambiar = (evento: Event) => setPintado(!(evento as Event & { skipped: boolean }).skipped);
    bloque.addEventListener('contentvisibilityautostatechange', alCambiar);
    return () => bloque.removeEventListener('contentvisibilityautostatechange', alCambiar);
  }, []);

  return (
    <div ref={ref} className={`bloque-vidrio ${className}`.trim()} {...rest}>
      <VidrioActivo.Provider value={pintado}>{children}</VidrioActivo.Provider>
    </div>
  );
}
