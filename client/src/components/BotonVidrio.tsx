import { useContext, type PointerEvent as ReactPointerEvent, type ReactNode } from 'react';
import { useCalidad } from '../lib/calidad';
import { VidrioActivo } from '../lib/vidrioActivo';
import { GlassButton, type GlassButtonProps } from './liquid-glass/glass-button';

/**
 * Botón único de la app: el mismo GlassButton (Liquid Glass WebGL2, resortes al pasar y al presionar)
 * que el botón de ingreso del login, con la jerarquía de DESIGN.md.
 *
 * - `primario`: vidrio tintado en Rojo USFQ con texto blanco (4,6:1). Uno solo por pantalla o diálogo.
 * - `secundario`: vidrio tintado en blanco translúcido (`--vidrio-denso`) con el borde de campo como arista y texto
 *   Negro USFQ (≥ 12:1). Tintado y no transparente: el vidrio transparente refracta la página y para eso pinta
 *   el DOM que tiene detrás en cada cuadro en que se mueve; con decenas de botones el scroll caía a 11–16 fps.
 * - `peligro`: vidrio tintado en `--estado-error` con texto blanco (6,5:1): bloquear, cancelar como admin.
 *
 * Los tres usan el mismo material que el botón de ingreso (`tinted`) y el único contexto WebGL2 del motor
 * (`getGlassEngine`): un botón más no crea otro contexto ni fotografía la página.
 * Los estilos (alto táctil de 44 px, texto ≥ 14 px, foco, deshabilitado legible) viven en app.css (`.boton-vidrio`).
 */
export type VarianteBoton = 'primario' | 'secundario' | 'peligro';

export type BotonVidrioProps = Omit<GlassButtonProps, 'material' | 'size' | 'tint' | 'icon' | 'iconPosition' | 'asChild'> & {
  variante?: VarianteBoton;
  /** `compacto`: texto de 14 px y menos relleno, para filas de tablas y tarjetas. Sigue midiendo 44 px de alto. */
  tamano?: 'normal' | 'compacto';
  icono?: ReactNode;
  iconoAlFinal?: boolean;
  /** Solo ícono: un círculo de 44 × 44 px. El texto accesible va en `aria-label`. */
  soloIcono?: boolean;
  /** Ocupa todo el ancho de su contenedor (botón principal de formularios y diálogos). */
  anchoCompleto?: boolean;
  /** Opción elegida de un grupo (pestaña actual, filtro o calificación): anillo Negro USFQ y texto en negrita. */
  activo?: boolean;
};

/** Clase del toque en curso: el vidrio WebGL no ve `:active`, pero relee fondo y borde cuando cambia la clase. */
const CLASE_PRESION = 'boton-vidrio-presionado';

type ManejadorPuntero = ((e: ReactPointerEvent<HTMLButtonElement>) => void) | undefined;

/**
 * Presión en Rojo USFQ de los secundarios (app.css): pone la clase al bajar el dedo o el botón principal del
 * ratón y la quita al soltar, salir o cancelar (un scroll táctil). Toca la clase del DOM directamente: no
 * vuelve a renderizar y React no la pisa mientras dura el toque. Respeta los manejadores que traiga el botón.
 */
function manejadoresPresion(rest: Record<string, unknown>) {
  const propio = (n: string) => rest[n] as ManejadorPuntero;
  const soltar = (n: string) => (e: ReactPointerEvent<HTMLButtonElement>) => {
    propio(n)?.(e);
    e.currentTarget.classList.remove(CLASE_PRESION);
  };
  return {
    onPointerDown: (e: ReactPointerEvent<HTMLButtonElement>) => {
      propio('onPointerDown')?.(e);
      if (e.pointerType === 'mouse' && e.button !== 0) return;
      if (e.currentTarget.disabled) return;
      e.currentTarget.classList.add(CLASE_PRESION);
    },
    onPointerUp: soltar('onPointerUp'),
    onPointerLeave: soltar('onPointerLeave'),
    onPointerCancel: soltar('onPointerCancel'),
  };
}

export function BotonVidrio({
  variante = 'secundario',
  tamano = 'normal',
  icono,
  iconoAlFinal = false,
  soloIcono = false,
  anchoCompleto = false,
  activo = false,
  className = '',
  children,
  ...rest
}: BotonVidrioProps) {
  const clases = [
    'boton-vidrio',
    `boton-vidrio-${variante}`,
    tamano === 'compacto' && 'boton-vidrio-compacto',
    soloIcono && 'boton-vidrio-icono',
    anchoCompleto && 'boton-vidrio-ancho',
    activo && 'boton-vidrio-activo',
    className,
  ]
    .filter(Boolean)
    .join(' ');

  // Sin motor de vidrio: en un bloque de una lista larga fuera de pantalla (BloqueVidrio) y en calidad «ahorro»
  // (lib/calidad.ts). Botón con las mismas clases y vidrio estático en CSS (app.css): sin lienzo ni observador.
  const conVidrio = useContext(VidrioActivo);
  const ahorro = useCalidad() === 'ahorro';
  const presion = variante === 'secundario' ? manejadoresPresion(rest as Record<string, unknown>) : {};
  if (!conVidrio || ahorro) {
    const { type = 'button', ...propsBoton } = rest as typeof rest & { type?: 'button' | 'submit' | 'reset' };
    return (
      <button type={type} className={clases} {...(propsBoton as Record<string, unknown>)} {...presion}>
        {icono}
        {children}
      </button>
    );
  }

  return (
    <GlassButton
      material="tinted"
      size={tamano === 'compacto' ? 'md' : 'lg'}
      icon={soloIcono ? undefined : icono}
      iconPosition={iconoAlFinal ? 'end' : 'start'}
      className={clases}
      {...rest}
      {...presion}
    >
      {soloIcono ? (
        <>
          {icono}
          {children}
        </>
      ) : (
        children
      )}
    </GlassButton>
  );
}

export default BotonVidrio;
