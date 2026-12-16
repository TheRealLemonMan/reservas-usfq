/**
 * Selector de lo que el Liquid Glass en vivo NO copia: todo #root salvo el fondo fluido (FondoShaderUSFQ) y las
 * partículas (FondoDinamico), que es lo único que se mueve detrás. Sin él, el motor vuelve a pintar en su lienzo
 * el DOM completo de la app en cada fotograma (lo que hundía el scroll del catálogo y el login en el celular).
 * Lo usan TarjetaVidrio (catálogo) y VidrioLogin (tarjeta del login).
 */
export const SOLO_PARTICULAS = '#root > :not(.fondo-dinamico):not(.fondo-shader)';
