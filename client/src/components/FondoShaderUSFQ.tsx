import { useEffect, useState } from 'react';
import { ShaderGradient, ShaderGradientCanvas } from '@shadergradient/react';

/**
 * Fondo fluido 3D (ShaderGradient, «waterPlane») en marfil cálido, rojo vivo y coral, fijo detrás de las partículas.
 *
 * - Los colores se leen de tokens.css (--fondo-marfil, --fondo-rojo, --fondo-coral): sin hex en el código.
 *   El color de fondo (bgColor1/2 del editor web) lo pone el html con --color-fondo (marfil).
 * - frameRate (10) solo existe en los presets del editor para exportar GIF: no es una prop de render.
 * - Los ejes y el gizmo del editor no existen en React: basta con toggleAxis={false}.
 * - lightType="3d" usa solo luz ambiental: no descarga ningún HDR externo.
 * - preserveDrawingBuffer permite que el Liquid Glass (TarjetaVidrio) copie el shader para refractarlo.
 * - Se detiene con prefers-reduced-motion y cuando la pestaña está oculta.
 */

const leer = (nombre: string) => getComputedStyle(document.documentElement).getPropertyValue(nombre).trim();

function useMovimientoPermitido() {
  const [permitido, setPermitido] = useState(() => {
    const reducido = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    return !reducido && document.visibilityState !== 'hidden';
  });

  useEffect(() => {
    const consulta = window.matchMedia('(prefers-reduced-motion: reduce)');
    const actualizar = () => setPermitido(!consulta.matches && document.visibilityState !== 'hidden');
    consulta.addEventListener('change', actualizar);
    document.addEventListener('visibilitychange', actualizar);
    return () => {
      consulta.removeEventListener('change', actualizar);
      document.removeEventListener('visibilitychange', actualizar);
    };
  }, []);

  return permitido;
}

export default function FondoShaderUSFQ() {
  const animar = useMovimientoPermitido();
  const [colores] = useState(() => ({
    marfil: leer('--fondo-marfil'),
    rojo: leer('--fondo-rojo'),
    coral: leer('--fondo-coral'),
  }));

  return (
    <div className="fondo-shader" aria-hidden="true">
      <ShaderGradientCanvas pixelDensity={1} fov={45} pointerEvents="none" preserveDrawingBuffer lazyLoad={false}>
        <ShaderGradient
          control="props"
          toggleAxis={false}
          animate={animar ? 'on' : 'off'}
          type="waterPlane"
          shader="defaults"
          color1={colores.marfil}
          color2={colores.rojo}
          color3={colores.coral}
          brightness={1.2}
          cAzimuthAngle={180}
          cDistance={2.41}
          cPolarAngle={95}
          cameraZoom={1}
          envPreset="city"
          grain="off"
          lightType="3d"
          positionX={0}
          positionY={-2.1}
          positionZ={0}
          range="disabled"
          rangeStart={0}
          rangeEnd={40}
          reflection={0.1}
          rotationX={0}
          rotationY={0}
          rotationZ={225}
          uAmplitude={0}
          uDensity={1.8}
          uFrequency={5.5}
          uSpeed={0.2}
          uStrength={3}
          uTime={0.2}
          wireframe={false}
        />
      </ShaderGradientCanvas>
    </div>
  );
}
