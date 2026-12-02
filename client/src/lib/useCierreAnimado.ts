import { useCallback, useEffect, useRef, useState } from 'react';

/**
 * Cierra un diálogo después de su animación de salida (`.modal-backdrop[data-cerrando]` en app.css).
 * `cerrar(despues?)` marca el diálogo como «cerrando», espera la salida y luego llama a `onClose`
 * (y a `despues`, si se pasa). Con movimiento reducido cierra de inmediato. Llamadas repetidas se ignoran.
 */
export function useCierreAnimado(onClose: () => void, duracionMs = 200) {
  const [cerrando, setCerrando] = useState(false);
  const temporizador = useRef<number | null>(null);

  useEffect(
    () => () => {
      if (temporizador.current !== null) window.clearTimeout(temporizador.current);
    },
    []
  );

  const cerrar = useCallback(
    (despues?: () => void) => {
      if (temporizador.current !== null) return;
      const terminar = () => {
        despues?.();
        onClose();
      };
      if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
        temporizador.current = 0;
        terminar();
        return;
      }
      setCerrando(true);
      // La duración coincide con la animación CSS; un temporizador es más fiable que animationend
      temporizador.current = window.setTimeout(terminar, duracionMs);
    },
    [onClose, duracionMs]
  );

  return { cerrando, cerrar };
}
