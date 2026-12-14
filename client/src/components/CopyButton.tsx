import { useEffect, useRef, useState } from 'react';
import { Copy } from 'lucide-react';
import { emitirBurbujas, emitirFlotante } from '../lib/microinteracciones';

interface BotonCopiarProps {
  /** Lo que se copia y se muestra, p. ej. el código de reserva o el correo institucional */
  value: string;
  /** Nombre accesible, p. ej. «Copiar RES-0042» */
  label: string;
  copiedLabel: string;
  failedLabel: string;
  /** `destacado`: el código de reserva en grande; `compacto`: un correo dentro de una línea de texto */
  tone?: 'destacado' | 'compacto';
}

async function copiar(texto: string) {
  if (navigator.clipboard?.writeText) {
    await navigator.clipboard.writeText(texto);
    return;
  }
  // Respaldo para contextos sin la API del portapapeles (http en la red local)
  const area = document.createElement('textarea');
  area.value = texto;
  area.setAttribute('readonly', '');
  area.style.position = 'fixed';
  area.style.opacity = '0';
  document.body.appendChild(area);
  area.select();
  const ok = document.execCommand('copy');
  area.remove();
  if (!ok) throw new Error('copy');
}

/**
 * Copia líquida: una píldora con el valor. Al copiar, el icono se vuelve un check que se dibuja,
 * desprende hacia arriba una mini-píldora «Copiado al portapapeles» con resorte y micro-burbujas,
 * y vuelve a su estado a los 1,6 s. El anuncio para lectores de pantalla va por `role="status"`.
 */
export function BotonCopiar({ value, label, copiedLabel, failedLabel, tone = 'compacto' }: BotonCopiarProps) {
  const [estado, setEstado] = useState<'reposo' | 'copiado' | 'error'>('reposo');
  const botonRef = useRef<HTMLButtonElement>(null);
  const temporizador = useRef(0);

  useEffect(() => () => window.clearTimeout(temporizador.current), []);

  return (
    <>
      <button
        ref={botonRef}
        type="button"
        className={`boton-copiar optical-pill-light boton-copiar-${tone} num`}
        data-estado={estado}
        aria-label={label}
        onClick={async () => {
          window.clearTimeout(temporizador.current);
          try {
            await copiar(value);
            setEstado('copiado');
            emitirFlotante(botonRef.current, copiedLabel, 'pildora');
            emitirBurbujas(botonRef.current);
          } catch {
            setEstado('error');
          }
          temporizador.current = window.setTimeout(() => setEstado('reposo'), 1600);
        }}
      >
        <span className="boton-copiar-valor">{value}</span>
        <span className="boton-copiar-icono" aria-hidden="true">
          <Copy size={16} className="boton-copiar-copiar" />
          <svg className="boton-copiar-check" viewBox="0 0 24 24" width="16" height="16" fill="none">
            <path d="M5 12.5l4.5 4.5L19 7.5" pathLength={1} />
          </svg>
        </span>
      </button>
      <span className="sr-only" role="status">
        {estado === 'copiado' ? copiedLabel : estado === 'error' ? failedLabel : ''}
      </span>
    </>
  );
}
