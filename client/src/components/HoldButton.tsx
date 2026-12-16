import { useEffect, useId, useRef, useState } from 'react';
import { emitirBurbujas, movimientoReducido } from '../lib/microinteracciones';
import { duracionMs } from '../lib/tokens';

type Fase = 'reposo' | 'manteniendo' | 'enviando' | 'hecho';

interface BotonMantenerProps {
  /** Texto en reposo, p. ej. «Mantén para cancelar» */
  label: string;
  /** Texto al terminar, p. ej. «✓ Cancelado» */
  doneLabel: string;
  /** Mientras se ejecuta la acción, p. ej. «Enviando…» */
  sendingLabel: string;
  /** Instrucción para lectores de pantalla (cómo se usa el control) */
  hint: string;
  /** Pregunta de confirmación con movimiento reducido (sin onda que mantener): «¿Cancelar la reserva R-00014?…» */
  confirmMessage: string;
  /** La acción. Devolver `false` (o lanzar) indica que falló: la onda retrocede y el botón vuelve a reposo. */
  onConfirm: () => Promise<boolean | void> | boolean | void;
  disabled?: boolean;
  variant?: 'clara' | 'oscura';
  size?: 'sm';
}

/** Desde aquí empieza el micro-temblor: los últimos 300 ms de 1,1 s. */
const INICIO_TEMBLOR = 1 - 300 / 1100;

// El build minifica `1100ms` a `1.1s`: con parseFloat el gesto duraba 1,1 ms en producción (lib/tokens.ts)
function duracionMantener() {
  const v = duracionMs('--duracion-mantener', 1100);
  return v > 0 ? v : 1100;
}

const formatoPct = () =>
  new Intl.NumberFormat(document.documentElement.lang || 'es', { style: 'percent', maximumFractionDigits: 0 });

/**
 * Mantener presionado para confirmar una acción destructiva (cancelar, rechazar, quitar).
 *
 * Una onda líquida en Rojo USFQ avanza de izquierda a derecha durante 1,1 s, en `linear` porque visualiza
 * el tiempo que pasa, con el porcentaje escrito. Es una copia del botón recortada con `clip-path`
 * (rojo con texto blanco) encima del original, así el texto conserva el contraste en cualquier punto.
 * Soltar antes del 100 % la hace retroceder con resorte (rápido: el sistema responde); al llegar,
 * ejecuta la acción y muestra la confirmación con micro-burbujas.
 *
 * Teclado: mantener Enter o Espacio. Con movimiento reducido no hay onda ni temblor: un clic abre una
 * confirmación estándar (`window.confirm`) y solo si se acepta se ejecuta la acción.
 */
export function BotonMantener({
  label,
  doneLabel,
  sendingLabel,
  hint,
  confirmMessage,
  onConfirm,
  disabled = false,
  variant = 'clara',
  size,
}: BotonMantenerProps) {
  const hintId = useId();
  const [fase, setFase] = useState<Fase>('reposo');
  const botonRef = useRef<HTMLButtonElement>(null);
  const rellenoRef = useRef<HTMLSpanElement>(null);
  const pctRefs = useRef<(HTMLSpanElement | null)[]>([]);
  const raf = useRef(0);
  const inicio = useRef(0);
  const faseRef = useRef<Fase>('reposo');

  const cambiarFase = (f: Fase) => {
    faseRef.current = f;
    setFase(f);
  };

  useEffect(() => () => cancelAnimationFrame(raf.current), []);

  /** Escribe el avance directo en el DOM: sin re-render por fotograma. */
  function pintar(p: number, conTransicion: boolean) {
    const relleno = rellenoRef.current;
    if (relleno) {
      relleno.style.transition = conTransicion
        ? 'clip-path var(--duracion-media) var(--curva-resorte)'
        : 'none';
      relleno.style.clipPath = `inset(0 ${(1 - p) * 100}% 0 0 round var(--radio-pastilla))`;
    }
    const texto = p > 0 && p < 1 ? formatoPct().format(p) : '';
    for (const el of pctRefs.current) if (el) el.textContent = texto;
    if (botonRef.current) botonRef.current.dataset.temblor = p >= INICIO_TEMBLOR && p < 1 ? 'si' : 'no';
  }

  async function completar() {
    cancelAnimationFrame(raf.current);
    pintar(1, false);
    cambiarFase('enviando');
    let ok: boolean;
    try {
      ok = (await onConfirm()) !== false;
    } catch {
      ok = false;
    }
    if (ok) {
      cambiarFase('hecho');
      emitirBurbujas(botonRef.current);
    } else {
      cambiarFase('reposo');
      pintar(0, true);
    }
  }

  function empezar() {
    if (disabled || faseRef.current !== 'reposo' || movimientoReducido()) return;
    cambiarFase('manteniendo');
    const duracion = duracionMantener();
    inicio.current = performance.now();
    const paso = (ahora: number) => {
      const p = Math.min(1, (ahora - inicio.current) / duracion);
      pintar(p, false);
      if (p >= 1) void completar();
      else raf.current = requestAnimationFrame(paso);
    };
    raf.current = requestAnimationFrame(paso);
  }

  function soltar() {
    if (faseRef.current !== 'manteniendo') return;
    cancelAnimationFrame(raf.current);
    cambiarFase('reposo');
    pintar(0, true); // retrocede con resorte
  }

  const texto =
    fase === 'hecho' ? doneLabel : fase === 'enviando' ? sendingLabel : label;

  const contenido = (indice: number) => (
    <>
      <span>{texto}</span>
      <span
        className="boton-mantener-pct num"
        ref={(el) => {
          pctRefs.current[indice] = el;
        }}
      />
    </>
  );

  return (
    <>
      <button
        ref={botonRef}
        type="button"
        className={`boton-mantener ${variant === 'oscura' ? 'optical-pill-dark' : 'optical-pill-light'} ${
          size === 'sm' ? 'boton-mantener-sm' : ''
        }`}
        data-fase={fase}
        disabled={disabled || fase === 'enviando' || fase === 'hecho'}
        aria-describedby={hintId}
        onPointerDown={(e) => {
          if (e.pointerType === 'mouse' && e.button !== 0) return;
          if (movimientoReducido()) return;
          e.currentTarget.setPointerCapture(e.pointerId);
          empezar();
        }}
        onPointerUp={soltar}
        onPointerCancel={soltar}
        onLostPointerCapture={soltar}
        onContextMenu={(e) => e.preventDefault()}
        onKeyDown={(e) => {
          if (e.key !== 'Enter' && e.key !== ' ') return;
          if (movimientoReducido()) return; // el clic nativo confirma
          e.preventDefault();
          if (!e.repeat) empezar();
        }}
        onKeyUp={(e) => {
          if (e.key !== 'Enter' && e.key !== ' ') return;
          if (movimientoReducido()) return;
          e.preventDefault();
          soltar();
        }}
        onClick={() => {
          // Con movimiento reducido no hay onda que mantener: el clic pide una confirmación estándar,
          // así una acción destructiva nunca ocurre por un toque accidental. Sin movimiento reducido,
          // el clic que sigue a soltar se ignora (la confirmación es mantener).
          if (!movimientoReducido() || faseRef.current !== 'reposo') return;
          if (window.confirm(confirmMessage)) void completar();
        }}
      >
        <span className="boton-mantener-base">{contenido(0)}</span>
        <span className="boton-mantener-relleno" ref={rellenoRef} aria-hidden="true">
          {contenido(1)}
        </span>
      </button>
      <span id={hintId} className="sr-only">
        {hint}
      </span>
      <span className="sr-only" role="status">
        {fase === 'hecho' ? doneLabel : ''}
      </span>
    </>
  );
}
