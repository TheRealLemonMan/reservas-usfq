import { useEffect, useId, useRef, useState, type PointerEvent as EventoPuntero } from 'react';
import { ArrowRight, Check, Loader2 } from 'lucide-react';
import { emitirBurbujas, movimientoReducido } from '../lib/microinteracciones';

type Fase = 'reposo' | 'arrastrando' | 'suelta' | 'confirmado';

interface DeslizadorConfirmarProps {
  label: string;
  releaseLabel: string;
  sendingLabel: string;
  doneLabel: string;
  hint: string;
  onConfirm: () => void;
  /** El padre está enviando la reserva */
  sending?: boolean;
  /** Estado final, solo lectura: la cápsula llena con «✓ Reserva enviada» */
  done?: boolean;
  /** Aún no se puede confirmar (sin horario válido, conflictos, perfil bloqueado): la cápsula queda atenuada */
  disabled?: boolean;
}

const UMBRAL = 0.8; // pasado el 80 %: «Suelta para confirmar»
const MARGEN = 4; // separación del tirador con el borde de la cápsula
const ELASTICO = 0.2; // resistencia al arrastrar más allá de los extremos

/**
 * Deslizar para confirmar la reserva (píldora óptica oscura).
 *
 * Seguimiento 1:1: mientras el dedo está abajo, el tirador ES el dedo (transform directo, sin transición,
 * sin estado de React por movimiento). La estela en Rojo USFQ es una capa recortada con `clip-path` que
 * llega hasta el tirador; más allá de los extremos el arrastre cede con resistencia. Al soltar, la física
 * termina el gesto: pasado el 80 % (o con un impulso rápido) completa con resorte; si no, vuelve.
 *
 * Teclado: Enter o Espacio en el tirador confirma. Con movimiento reducido, un clic también.
 */
export function DeslizadorConfirmar({
  label,
  releaseLabel,
  sendingLabel,
  doneLabel,
  hint,
  onConfirm,
  sending = false,
  done = false,
  disabled = false,
}: DeslizadorConfirmarProps) {
  const hintId = useId();
  const [fase, setFase] = useState<Fase>(done ? 'confirmado' : 'reposo');
  const pistaRef = useRef<HTMLDivElement>(null);
  const tiradorRef = useRef<HTMLButtonElement>(null);
  const estelaRef = useRef<HTMLSpanElement>(null);
  const arrastre = useRef<{ id: number; desde: number; x: number; t: number; v: number } | null>(null);
  const faseRef = useRef<Fase>(fase);
  const enviandoRef = useRef(sending);

  const cambiarFase = (f: Fase) => {
    faseRef.current = f;
    setFase(f);
  };

  function recorrido() {
    const pista = pistaRef.current;
    const tirador = tiradorRef.current;
    if (!pista || !tirador) return 1;
    return Math.max(1, pista.clientWidth - tirador.offsetWidth - MARGEN * 2);
  }

  /** Posición del tirador y de la estela, escrita directo en el DOM. */
  function pintar(x: number, modo: 'seguir' | 'resorte' | 'fijo') {
    const tirador = tiradorRef.current;
    const estela = estelaRef.current;
    const pista = pistaRef.current;
    if (!tirador || !estela || !pista) return;
    const transicion =
      modo === 'resorte'
        ? 'transform var(--duracion-emergente) var(--curva-resorte), clip-path var(--duracion-emergente) var(--curva-resorte)'
        : 'none';
    // Tensión: mientras se arrastra, el tirador se estira un poco en la dirección del gesto
    const tension = modo === 'seguir' ? ' scale(1.06, 0.94)' : '';
    tirador.style.transition = transicion;
    tirador.style.transform = `translateX(${x}px)${tension}`;
    estela.style.transition = transicion;
    const borde = Math.max(0, pista.clientWidth - (x + tirador.offsetWidth + MARGEN * 2));
    estela.style.clipPath = `inset(0 ${borde}px 0 0 round var(--radio-pastilla))`;
  }

  // Estado final o vuelta al inicio si el envío falló (el padre deja de enviar sin éxito)
  useEffect(() => {
    if (done) {
      pintar(recorrido(), 'fijo');
      emitirBurbujas(pistaRef.current);
    }
  }, [done]);

  useEffect(() => {
    const antes = enviandoRef.current;
    enviandoRef.current = sending;
    if (antes && !sending && !done && faseRef.current === 'confirmado') {
      cambiarFase('reposo');
      pintar(0, 'resorte');
    }
  }, [sending, done]);

  // Si al confirmar el padre no llega a enviar (p. ej. el horario dejó de ser válido), el tirador vuelve
  useEffect(() => {
    if (fase !== 'confirmado' || done) return;
    const t = window.setTimeout(() => {
      if (!enviandoRef.current && faseRef.current === 'confirmado') {
        cambiarFase('reposo');
        pintar(0, 'resorte');
      }
    }, 900);
    return () => window.clearTimeout(t);
  }, [fase, done]);

  function confirmar() {
    if (faseRef.current === 'confirmado' || done || disabled) return;
    cambiarFase('confirmado');
    pintar(recorrido(), 'resorte');
    onConfirm();
  }

  function soltar(e: EventoPuntero) {
    const a = arrastre.current;
    if (!a || a.id !== e.pointerId) return;
    arrastre.current = null;
    const max = recorrido();
    const p = a.x / max;
    // Un impulso rápido a la derecha también cuenta, pero solo si el dedo seguía en movimiento al soltar
    // (la velocidad del último tramo no vale si se detuvo antes) y ya había recorrido buena parte:
    // confirmar una reserva nunca debe ocurrir por un arrastre corto
    const enMovimiento = performance.now() - a.t < 60;
    if (p >= UMBRAL || (enMovimiento && a.v > 0.8 && p > 0.6)) {
      confirmar();
    } else {
      cambiarFase('reposo');
      pintar(0, 'resorte');
    }
  }

  const texto =
    done ? doneLabel : fase === 'confirmado' ? sendingLabel : fase === 'suelta' ? releaseLabel : label;

  return (
    <div
      ref={pistaRef}
      className="deslizador optical-pill-dark"
      data-fase={done ? 'hecho' : fase}
      data-desactivado={disabled || undefined}
      onClick={() => {
        if (movimientoReducido()) confirmar();
      }}
    >
      <span ref={estelaRef} className="deslizador-estela" aria-hidden="true" />
      <span className="deslizador-texto" aria-hidden="true">
        {texto}
      </span>
      <button
        ref={tiradorRef}
        type="button"
        className="deslizador-tirador"
        aria-label={done ? doneLabel : label}
        aria-describedby={hintId}
        aria-disabled={done || disabled || fase === 'confirmado' || undefined}
        onPointerDown={(e) => {
          // Un solo puntero: un segundo dedo no secuestra el arrastre
          if (arrastre.current || done || disabled || faseRef.current === 'confirmado') return;
          if (e.pointerType === 'mouse' && e.button !== 0) return;
          e.currentTarget.setPointerCapture(e.pointerId);
          arrastre.current = { id: e.pointerId, desde: e.clientX, x: 0, t: performance.now(), v: 0 };
          cambiarFase('arrastrando');
          pintar(0, 'seguir');
        }}
        onPointerMove={(e) => {
          const a = arrastre.current;
          if (!a || a.id !== e.pointerId) return;
          const max = recorrido();
          const bruto = e.clientX - a.desde;
          // Más allá de los extremos el tirador cede menos que el dedo (sin topes secos)
          const x = bruto > max ? max + (bruto - max) * ELASTICO : bruto < 0 ? bruto * ELASTICO : bruto;
          const ahora = performance.now();
          a.v = (x - a.x) / Math.max(1, ahora - a.t);
          a.x = x;
          a.t = ahora;
          pintar(x, 'seguir');
          const pasado = x / max >= UMBRAL;
          if (pasado !== (faseRef.current === 'suelta')) cambiarFase(pasado ? 'suelta' : 'arrastrando');
        }}
        onPointerUp={soltar}
        onPointerCancel={soltar}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            confirmar();
          }
        }}
      >
        {done ? (
          <Check size={20} aria-hidden="true" />
        ) : fase === 'confirmado' && sending ? (
          <Loader2 size={20} aria-hidden="true" className="girar" />
        ) : (
          <ArrowRight size={20} aria-hidden="true" />
        )}
      </button>
      <span id={hintId} className="sr-only">
        {hint}
      </span>
      <span className="sr-only" role="status">
        {done ? doneLabel : fase === 'confirmado' ? sendingLabel : ''}
      </span>
    </div>
  );
}
