import { useEffect, useId, type ReactNode } from 'react';
import { useCierreAnimado } from '../lib/useCierreAnimado';

type Cerrar = (despues?: () => void) => void;

interface DialogoProps {
  /** Se llama cuando termina la salida (el padre desmonta el diálogo). */
  onClose: () => void;
  /** Título visible: se enlaza con aria-labelledby. */
  titulo: ReactNode;
  className?: string;
  /** El contenido recibe `cerrar` para salir con animación también al guardar o confirmar. */
  children: (cerrar: Cerrar, tituloId: string) => ReactNode;
}

/**
 * Diálogo con el movimiento de DESIGN.md: velo y panel entran juntos (280 ms), salen en 160 ms
 * (hoja de 400/200 ms en el celular) y se cierran con Escape o tocando fuera.
 */
export function Dialogo({ onClose, titulo, className = '', children }: DialogoProps) {
  const tituloId = useId();
  const { cerrando, cerrar } = useCierreAnimado(onClose);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') cerrar();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [cerrar]);

  return (
    <div
      className="modal-backdrop"
      role="presentation"
      data-cerrando={cerrando || undefined}
      onClick={(e) => {
        if (e.target === e.currentTarget) cerrar();
      }}
    >
      <div className={`modal-panel stack-md ${className}`} role="dialog" aria-modal="true" aria-labelledby={tituloId}>
        <h2 id={tituloId}>{titulo}</h2>
        {children(cerrar, tituloId)}
      </div>
    </div>
  );
}
