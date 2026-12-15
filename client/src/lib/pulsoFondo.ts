/** Evento que hace latir el fondo: una onda de partículas de 750 ms desde la esquina superior derecha (la bolsa). */
export const EVENTO_PULSO_FONDO = 'usfq:pulso-fondo';

/** Lanza el pulso (al aterrizar un ítem en el carrito o al iniciar sesión). El fondo lo ignora con movimiento reducido. */
export function pulsarFondo() {
  window.dispatchEvent(new CustomEvent(EVENTO_PULSO_FONDO));
}
