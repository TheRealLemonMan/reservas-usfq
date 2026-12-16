import { useId, useState } from 'react';
import { translations } from '../i18n/translations';
import type { Language } from '../types';

export interface EnlacePie {
  etiqueta: string;
  onSelect: () => void;
}

interface FooterProps {
  lang: Language;
  /** Login: solo la línea legal, sin columnas, para no alargar la pantalla */
  compacto?: boolean;
  /** Columna 3: atajos a las vistas del rol (catálogo y mis reservas, o pestañas del admin) */
  enlaces?: EnlacePie[];
}

/** Pie editorial: marca y propósito, atención en Bodega, enlaces y la línea legal con el crédito */
export function Footer({ lang, compacto = false, enlaces = [] }: FooterProps) {
  const t = translations[lang];
  const [reglasAbiertas, setReglasAbiertas] = useState(false);
  const idReglas = useId();

  const legal = (
    <div className="pie-legal">
      <p>{t.footerCopyright}</p>
      <p className="pie-credito">{t.footerCredit}</p>
    </div>
  );

  if (compacto) {
    return (
      <footer className="pie pie-compacto">
        <div className="pie-inner">{legal}</div>
      </footer>
    );
  }

  return (
    <footer className="pie">
      <div className="pie-inner">
        <div className="pie-columnas">
          <div className="pie-columna pie-marca">
            <img
              className="pie-logo"
              src="/LogoBodegaCOCOA3.webp"
              alt={t.brandLogoAlt}
              width={146}
              height={64}
              loading="lazy"
              decoding="async"
            />
            <p>{t.footerDescription}</p>
          </div>

          <div className="pie-columna">
            <div className="pie-bloque">
              <h2 className="pie-titulo">{t.footerHoursTitle}</h2>
              <p>{t.footerHours}</p>
            </div>
            <div className="pie-bloque">
              <h2 className="pie-titulo">{t.footerLocationTitle}</h2>
              <p>{t.footerLocation}</p>
            </div>
          </div>

          <nav className="pie-columna" aria-label={t.footerLinksTitle}>
            <h2 className="pie-titulo">{t.footerLinksTitle}</h2>
            <ul className="pie-enlaces">
              {enlaces.map((enlace) => (
                <li key={enlace.etiqueta}>
                  <button type="button" className="pie-enlace" onClick={enlace.onSelect}>
                    {enlace.etiqueta}
                  </button>
                </li>
              ))}
              <li>
                <button
                  type="button"
                  className="pie-enlace"
                  aria-expanded={reglasAbiertas}
                  aria-controls={idReglas}
                  onClick={() => setReglasAbiertas((v) => !v)}
                >
                  {t.footerRules}
                </button>
              </li>
            </ul>
          </nav>
        </div>

        <div id={idReglas} className="pie-reglamento" hidden={!reglasAbiertas}>
          <ul>
            {t.rulesItems.map((regla) => (
              <li key={regla}>{regla}</li>
            ))}
          </ul>
        </div>

        {legal}
      </div>
    </footer>
  );
}
