import { useEffect, useRef, useState, type FormEvent } from 'react';
import { AlertCircle, CheckCircle2, KeyRound, LogIn } from 'lucide-react';
import { translations } from '../i18n/translations';
import { pulsarFondo } from '../lib/pulsoFondo';
import { supabase } from '../lib/supabase.js';
import type { Language } from '../types';
import { Footer } from './Footer';
import { GlassButton } from './liquid-glass/glass-button';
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
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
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
    setErrorMsg('');
    setSuccessMsg('');
    setMode(nuevo);
  }

  const avisos = (
    <>
      {errorMsg && (
        <div className="banner banner-error" role="alert">
          <AlertCircle size={20} aria-hidden="true" style={{ flexShrink: 0 }} />
          <span>{errorMsg}</span>
        </div>
      )}
      {successMsg && (
        <div className="banner banner-ok" role="status">
          <CheckCircle2 size={20} aria-hidden="true" style={{ flexShrink: 0 }} />
          <span>{successMsg}</span>
        </div>
      )}
    </>
  );

  async function handleLogin(e: FormEvent) {
    e.preventDefault();
    setErrorMsg('');
    setSuccessMsg('');

    const cleanEmail = email.trim().toLowerCase();
    if (!cleanEmail || !password) {
      setErrorMsg(t.loginErrorEmpty);
      return;
    }
    if (!USFQ_EMAIL_REGEX.test(cleanEmail)) {
      setErrorMsg(t.loginErrorDomain);
      return;
    }

    setLoading(true);
    try {
      const { error } = await supabase.auth.signInWithPassword({
        email: cleanEmail,
        password,
      });
      if (error) {
        setErrorMsg(error.message);
        return;
      }
      // Bienvenida: el fondo late una vez mientras carga el catálogo o el panel
      pulsarFondo();
      await onSignedIn();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : String(err));
    } finally {
      setLoading(false);
    }
  }

  async function handleReset(e: FormEvent) {
    e.preventDefault();
    setErrorMsg('');
    setSuccessMsg('');

    const cleanEmail = email.trim().toLowerCase();
    if (!USFQ_EMAIL_REGEX.test(cleanEmail)) {
      setErrorMsg(t.loginErrorDomain);
      return;
    }

    setLoading(true);
    try {
      const { error } = await supabase.auth.resetPasswordForEmail(cleanEmail, {
        redirectTo: window.location.origin,
      });
      if (error) {
        setErrorMsg(error.message);
        return;
      }
      setSuccessMsg(t.resetSent);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : String(err));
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
                <GlassButton
                  type="submit"
                  material="tinted"
                  size="lg"
                  className="boton-vidrio-primario"
                  disabled={loading}
                  icon={<LogIn aria-hidden="true" />}
                  iconPosition="start"
                >
                  {loading ? t.sending : t.loginButton}
                </GlassButton>

                <button type="button" className="btn btn-text" onClick={() => cambiarModo('reset')}>
                  {t.forgotPasswordLink}
                </button>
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

                <GlassButton
                  type="submit"
                  material="tinted"
                  size="lg"
                  className="boton-vidrio-primario"
                  disabled={loading}
                  icon={<KeyRound aria-hidden="true" />}
                  iconPosition="start"
                >
                  {loading ? t.sending : t.resetButton}
                </GlassButton>

                <button type="button" className="btn btn-text" onClick={() => cambiarModo('login')}>
                  {t.back}
                </button>
              </form>
            </section>
          </div>
        </GlassCard>
      </main>

      <Footer lang={lang} compacto />
    </div>
  );
}

