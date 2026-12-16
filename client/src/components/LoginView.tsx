import { useEffect, useRef, useState, type FormEvent } from 'react';
import { AlertCircle, CheckCircle2, KeyRound, LogIn } from 'lucide-react';
import { ErrorTraducible, mensajeError, translations, type ClaveTexto } from '../i18n/translations';
import { pulsarFondo } from '../lib/pulsoFondo';
import { supabase } from '../lib/supabase.js';
import type { Language } from '../types';
import { Footer } from './Footer';
import { BotonVidrio } from './BotonVidrio';
import { GlassCard } from './liquid-glass/glass-card';
import { TopBar } from './TopBar';

interface LoginViewProps {
  lang: Language;
  onToggleLang: () => void;
  onSignedIn: () => Promise<void>;
}

const USFQ_EMAIL_REGEX = /^[a-z0-9._%+-]+@(?:estud\.)?usfq\.edu\.ec$/i;

export function LoginView({ lang, onToggleLang, onSignedIn }: LoginViewProps) {
  const t = translations[lang];
  const [mode, setMode] = useState<'login' | 'reset'>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  // Sin traducir: se traducen al mostrarlos, así siguen el cambio de idioma de la barra
  const [errorMsg, setErrorMsg] = useState<unknown>(null);
  const [successMsg, setSuccessMsg] = useState<ClaveTexto | null>(null);
  const loginEmailRef = useRef<HTMLInputElement>(null);
  const resetEmailRef = useRef<HTMLInputElement>(null);
  const primerRender = useRef(true);

  // Al cambiar de modo, el foco pasa al correo del modo visible (no en la primera carga)
  useEffect(() => {
    if (primerRender.current) {
      primerRender.current = false;
      return;
    }
    (mode === 'login' ? loginEmailRef : resetEmailRef).current?.focus({ preventScroll: true });
  }, [mode]);

  function cambiarModo(nuevo: 'login' | 'reset') {
    setErrorMsg(null);
    setSuccessMsg(null);
    setMode(nuevo);
  }

  const avisos = (
    <>
      {Boolean(errorMsg) && (
        <div className="banner banner-error" role="alert">
          <AlertCircle size={20} aria-hidden="true" style={{ flexShrink: 0 }} />
          <span>{mensajeError(errorMsg, lang)}</span>
        </div>
      )}
      {successMsg && (
        <div className="banner banner-ok" role="status">
          <CheckCircle2 size={20} aria-hidden="true" style={{ flexShrink: 0 }} />
          <span>{t[successMsg]}</span>
        </div>
      )}
    </>
  );

  async function handleLogin(e: FormEvent) {
    e.preventDefault();
    setErrorMsg(null);
    setSuccessMsg(null);

    const cleanEmail = email.trim().toLowerCase();
    if (!cleanEmail || !password) {
      setErrorMsg(new ErrorTraducible('loginErrorEmpty'));
      return;
    }
    if (!USFQ_EMAIL_REGEX.test(cleanEmail)) {
      setErrorMsg(new ErrorTraducible('loginErrorDomain'));
      return;
    }

    setLoading(true);
    try {
      const { error } = await supabase.auth.signInWithPassword({
        email: cleanEmail,
        password,
      });
      if (error) {
        setErrorMsg(error);
        return;
      }
      // Bienvenida: el fondo late una vez mientras carga el catálogo o el panel
      pulsarFondo();
      await onSignedIn();
    } catch (err) {
      setErrorMsg(err);
    } finally {
      setLoading(false);
    }
  }

  async function handleReset(e: FormEvent) {
    e.preventDefault();
    setErrorMsg(null);
    setSuccessMsg(null);

    const cleanEmail = email.trim().toLowerCase();
    if (!USFQ_EMAIL_REGEX.test(cleanEmail)) {
      setErrorMsg(new ErrorTraducible('loginErrorDomain'));
      return;
    }

    setLoading(true);
    try {
      const { error } = await supabase.auth.resetPasswordForEmail(cleanEmail, {
        redirectTo: window.location.origin,
      });
      if (error) {
        setErrorMsg(error);
        return;
      }
      setSuccessMsg('resetSent');
    } catch (err) {
      setErrorMsg(err);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="login-shell">
      <TopBar
        lang={lang}
        onToggleLang={onToggleLang}
        profile={null}
        isProfessor={false}
      />

      <main className="login-main">
        {/* Los dos modos comparten celda: la tarjeta no cambia de alto al pasar de ingresar a recuperar la
            contraseña, solo se cruzan con un fundido de 240 ms */}
        {/* Tarjeta de vidrio (GlassCard, live): el canto dobla las partículas que pasan por detrás; la cara
            lleva 88 % de blanco (con 85 % el enlace rojo quedaba en 4,48:1 sobre las crestas rojas) y 3 px de escarcha,
            así el texto gris y el enlace mantienen ≥ 4,5:1 */}
        <GlassCard live tint={0.88} className="login-card">
          <div className="login-pasos" data-modo={mode}>
            <section className="login-paso login-paso-ingreso" inert={mode !== 'login'}>
              <div className="stack-sm">
                <h1 className="login-titulo">
                  <span>{t.loginHeroTitle}</span> <span className="titular-gris">{t.loginHeroSubtitle}</span>
                </h1>
                <p className="texto-destacado">{t.loginTitle}</p>
                <p className="helper-text">{t.loginSubtitle}</p>
              </div>

              {mode === 'login' && avisos}

              <form onSubmit={handleLogin} className="stack-md" noValidate>
                <div className="field">
                  <label className="field-label" htmlFor="login-email">
                    {t.emailLabel}
                  </label>
                  <input
                    ref={loginEmailRef}
                    id="login-email"
                    type="email"
                    autoComplete="email"
                    className="input"
                    placeholder={t.emailPlaceholder}
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    required
                  />
                </div>

                <div className="field">
                  <label className="field-label" htmlFor="login-password">
                    {t.passwordLabel}
                  </label>
                  <input
                    id="login-password"
                    type="password"
                    autoComplete="current-password"
                    className="input"
                    placeholder={t.passwordPlaceholder}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    required
                  />
                </div>

                {/* Un solo botón primario por pantalla (DESIGN.md) */}
                <BotonVidrio
                  type="submit"
                  variante="primario"
                  anchoCompleto
                  disabled={loading}
                  icono={<LogIn aria-hidden="true" />}
                >
                  {loading ? t.sending : t.loginButton}
                </BotonVidrio>

                <BotonVidrio anchoCompleto onClick={() => cambiarModo('reset')}>
                  {t.forgotPasswordLink}
                </BotonVidrio>
              </form>
            </section>

            <section className="login-paso login-paso-recuperar" inert={mode !== 'reset'}>
              <div className="stack-sm">
                <h1 className="login-titulo">{t.resetTitle}.</h1>
                <p className="helper-text">{t.resetSubtitle}</p>
              </div>

              {mode === 'reset' && avisos}

              <form onSubmit={handleReset} className="stack-md" noValidate>
                <div className="field">
                  <label className="field-label" htmlFor="reset-email">
                    {t.emailLabel}
                  </label>
                  <input
                    ref={resetEmailRef}
                    id="reset-email"
                    type="email"
                    autoComplete="email"
                    className="input"
                    placeholder={t.emailPlaceholder}
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    required
                  />
                </div>

                <BotonVidrio
                  type="submit"
                  variante="primario"
                  anchoCompleto
                  disabled={loading}
                  icono={<KeyRound aria-hidden="true" />}
                >
                  {loading ? t.sending : t.resetButton}
                </BotonVidrio>

                <BotonVidrio anchoCompleto onClick={() => cambiarModo('login')}>
                  {t.back}
                </BotonVidrio>
              </form>
            </section>
          </div>
        </GlassCard>
      </main>

      <Footer lang={lang} compacto />
    </div>
  );
}

