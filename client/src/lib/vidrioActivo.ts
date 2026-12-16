import { createContext } from 'react';

/**
 * Si los BotonVidrio de un bloque montan su vidrio (true) o se pintan como botón plano con las mismas clases.
 * Por defecto true. Lo pone en false `BloqueVidrio` mientras su fila queda fuera de pantalla: cada vidrio trae
 * su propio IntersectionObserver y, con el fondo animado, el navegador los recalcula todos en cada cuadro.
 */
export const VidrioActivo = createContext(true);
