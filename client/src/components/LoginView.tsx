import { useState, type FormEvent } from 'react';
import { AlertCircle, CheckCircle2, KeyRound, LogIn } from 'lucide-react';
import { translations } from '../i18n/translations';
import { supabase } from '../lib/supabase.js';
import type { Language } from '../types';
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
        <div className="card login-card stack-md">
          <div className="stack-sm">
            <h1>{mode === 'login' ? t.loginTitle : t.resetTitle}</h1>
            <p className="helper-text">
              {mode === 'login' ? t.loginSubtitle : t.resetSubtitle}
            </p>
          </div>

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

          {mode === 'login' ? (
            <form onSubmit={handleLogin} className="stack-md" noValidate>
              <div className="field">
                <label className="field-label" htmlFor="login-email">
                  {t.emailLabel}
                </label>
                <input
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

              {/* Single primary crimson button per screen (DESIGN.md) */}
              <button type="submit" className="btn btn-primary" disabled={loading}>
                <LogIn size={18} aria-hidden="true" />
                <span>{loading ? t.sending : t.loginButton}</span>
              </button>

              <button
                type="button"
                className="btn btn-text"
                onClick={() => {
                  setErrorMsg('');
                  setSuccessMsg('');
                  setMode('reset');
                }}
              >
                {t.forgotPasswordLink}
              </button>
            </form>
          ) : (
            <form onSubmit={handleReset} className="stack-md" noValidate>
              <div className="field">
                <label className="field-label" htmlFor="reset-email">
                  {t.emailLabel}
                </label>
                <input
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

              <button type="submit" className="btn btn-primary" disabled={loading}>
                <KeyRound size={18} aria-hidden="true" />
                <span>{loading ? t.sending : t.resetButton}</span>
              </button>

              <button
                type="button"
                className="btn btn-text"
                onClick={() => {
                  setErrorMsg('');
                  setSuccessMsg('');
                  setMode('login');
                }}
              >
                {t.back}
              </button>
            </form>
          )}
        </div>
      </main>
    </div>
  );
}

