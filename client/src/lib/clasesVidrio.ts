/**
 * Clases de Tailwind que reciben los componentes de Liquid Glass (Tailwind solo escanea este archivo y la
 * librería: ver styles/liquid-glass.css). Los colores salen de tokens.css, nunca de un hex nuevo.
 */

/** Relleno del deslizador de confirmar: Rojo USFQ con texto blanco (4,6:1). */
export const RELLENO_DESLIZADOR = 'bg-(--color-primario) text-(--color-superficie)';

/** Buscador del catálogo (GlassInput): ancho del contenedor hasta 420 px, como el campo anterior. */
export const BUSCADOR_ANCHO = 'w-full max-w-[420px]';

/** Texto de ayuda del buscador en el gris secundario (≥ 4,5:1), no al 50 % de opacidad de la librería. */
export const BUSCADOR_TEXTO = 'placeholder:text-(--color-texto-secundario) placeholder:opacity-100';
