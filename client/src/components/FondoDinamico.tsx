import { useEffect, useRef } from 'react';
import { EVENTO_PULSO_FONDO } from '../lib/pulsoFondo';

/**
 * Fondo de video en bucle: ondas de luz cálidas (`/fondo-loop.mp4`, local, sin audio) bajo un velo gris claro
 * que garantiza la lectura. El color se calibra hacia el carmesí USFQ con un filtro CSS (tokens.css).
 *
 * - Pulso: el evento `usfq:pulso-fondo` (ítem que llega al carrito, inicio de sesión) enciende un destello
 *   carmesí de 350 ms desde la esquina de la bolsa; solo anima opacidad, así que lo compone la GPU.
 * - Pausa: el video se detiene con la pestaña oculta o con un diálogo o el carrito abierto (`.modal-backdrop`):
 *   el velo del diálogo ya desenfoca el fondo y su `backdrop-filter` no tiene que recalcularse en cada fotograma.
 * - Movimiento reducido: el video queda quieto en su primer fotograma y no hay destello.
 * - Ahorro de datos: con `Save-Data` solo se muestra el póster, sin descargar el video.
 * - Sin video (aún no generado o fallo de red): queda el póster o, sin él, el gris `--color-fondo`.
 */

const DURACION_DESTELLO = 350;

interface ConexionConAhorro {
  saveData?: boolean;
}

function prefiereMovimientoReducido() {
  return typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

function ahorraDatos() {
  return (navigator as Navigator & { connection?: ConexionConAhorro }).connection?.saveData === true;
}

export function FondoDinamico() {
  const videoRef = useRef<HTMLVideoElement>(null);
  const destelloRef = useRef<HTMLDivElement>(null);
  const reducido = prefiereMovimientoReducido();
  const sinVideo = ahorraDatos();

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;
    // React no siempre refleja `muted` como atributo: iOS lo exige para reproducir sin gesto del usuario
    video.muted = true;

    if (reducido) {
      video.pause();
      // Primer fotograma fijo (si no hay póster, el navegador lo pinta al cargar los datos)
      const alCargar = () => {
        video.currentTime = 0;
      };
      video.addEventListener('loadeddata', alCargar, { once: true });
      return () => video.removeEventListener('loadeddata', alCargar);
    }

    const hayDialogo = () => document.querySelector('.modal-backdrop') !== null;

    function sincronizar() {
      const debeReproducir = !document.hidden && !hayDialogo();
      if (debeReproducir && video!.paused) {
        // Puede rechazarse (sin archivo, autoplay bloqueado): el póster cubre el fondo igual
        video!.play().catch(() => {});
      } else if (!debeReproducir && !video!.paused) {
        video!.pause();
      }
    }

    // Los diálogos se montan dentro de #root: observar sus nodos es más barato que sondear cada fotograma
    let pendiente = 0;
    const observador = new MutationObserver(() => {
      if (pendiente) return;
      pendiente = requestAnimationFrame(() => {
        pendiente = 0;
        sincronizar();
      });
    });
    observador.observe(document.getElementById('root') ?? document.body, { childList: true, subtree: true });

    const alPulsar = () => {
      destelloRef.current?.animate(
        [
          { opacity: 0, easing: 'cubic-bezier(0.22, 1, 0.36, 1)' },
          { opacity: 1, offset: 0.25, easing: 'ease-out' },
          { opacity: 0 },
        ],
        { duration: DURACION_DESTELLO },
      );
    };

    document.addEventListener('visibilitychange', sincronizar);
    window.addEventListener(EVENTO_PULSO_FONDO, alPulsar);
    sincronizar();

    return () => {
      observador.disconnect();
      if (pendiente) cancelAnimationFrame(pendiente);
      document.removeEventListener('visibilitychange', sincronizar);
      window.removeEventListener(EVENTO_PULSO_FONDO, alPulsar);
    };
  }, [reducido]);

  return (
    <div className="fondo-dinamico" aria-hidden="true">
      <video
        ref={videoRef}
        className="fondo-video"
        autoPlay={!reducido && !sinVideo}
        loop
        muted
        playsInline
        disablePictureInPicture
        disableRemotePlayback
        preload={sinVideo ? 'none' : 'auto'}
        poster="/fondo-poster.webp"
        tabIndex={-1}
      >
        {!sinVideo && <source src="/fondo-loop.mp4" type="video/mp4" />}
      </video>
      <div className="fondo-velo" />
      <div ref={destelloRef} className="fondo-destello" />
    </div>
  );
}
