import { useState } from 'react';
import { Bell, CheckCheck, Globe, LogOut, Mail, ShieldCheck, ShoppingBag, User } from 'lucide-react';
import { formatT, translations } from '../i18n/translations';
import { formatTimestamp } from '../lib/dateFormat';
import type { Language, NotificationItem, Profile } from '../types';
import { BotonVidrio } from './BotonVidrio';

interface TopBarProps {
  lang: Language;
  onToggleLang: () => void;
  profile: Profile | null;
  isProfessor: boolean;
  notifications?: NotificationItem[];
  onMarkAllRead?: () => void;
  onLogout?: () => void;
  /** Solo estudiantes y profesores: bolsa con el número de ítems de la reserva actual */
  cartCount?: number;
  onOpenCart?: () => void;
  /** Al tocar el logotipo: vuelve al inicio de la vista principal (catálogo o bandeja) */
  onHome?: () => void;
}

export function TopBar({
  lang,
  onToggleLang,
  profile,
  isProfessor,
  notifications = [],
  onMarkAllRead,
  onLogout,
  cartCount = 0,
  onOpenCart,
  onHome,
}: TopBarProps) {
  const t = translations[lang];
  const [bellOpen, setBellOpen] = useState(false);
  const unreadCount = notifications.filter((n) => !n.is_read).length;

  const roleLabel =
    profile?.role === 'admin'
      ? t.roleAdmin
      : isProfessor
        ? t.roleProfessor
        : t.roleStudent;

  return (
    <header className="topbar">
      <div className="topbar-inner">
        {/* Logotipo oficial en pastilla blanca: el rojo del dragón no puede ir sobre la barra roja */}
        <a
          className="marca-logo"
          href="/"
          onClick={(e) => {
            if (!onHome) return;
            e.preventDefault();
            onHome();
          }}
        >
          <img src="/LogoBodegaCOCOA2.png" alt={t.brandLogoAlt} width={591} height={112} decoding="async" />
        </a>

        <div className="topbar-actions">
          {profile && (
            <span className="role-chip">
              {profile.role === 'admin' ? (
                <ShieldCheck size={16} aria-hidden="true" />
              ) : (
                <User size={16} aria-hidden="true" />
              )}
              <span>
                {profile.full_name} · {roleLabel}
              </span>
            </span>
          )}

          {profile && (
            <div className="notif-wrapper">
              <BotonVidrio
                soloIcono
                icono={<Bell size={18} aria-hidden="true" />}
                aria-label={t.notificationsTitle}
                aria-expanded={bellOpen}
                onClick={() => setBellOpen((prev) => !prev)}
              >
                {unreadCount > 0 && <span className="badge-count">{unreadCount}</span>}
              </BotonVidrio>

              {bellOpen && (
                <div
                  className="notif-popover stack-sm"
                  role="dialog"
                  aria-label={t.notificationsTitle}
                >
                  <div className="row-between">
                    <h3>{t.notificationsTitle}</h3>
                    <div className="row-wrap">
                      {unreadCount > 0 && onMarkAllRead && (
                        <BotonVidrio
                          tamano="compacto"
                          icono={<CheckCheck size={16} aria-hidden="true" />}
                          onClick={onMarkAllRead}
                        >
                          {t.markAllRead}
                        </BotonVidrio>
                      )}
                      <BotonVidrio tamano="compacto" onClick={() => setBellOpen(false)}>
                        {t.close}
                      </BotonVidrio>
                    </div>
                  </div>

                  {notifications.length === 0 ? (
                    <p className="helper-text">{t.notificationsEmpty}</p>
                  ) : (
                    notifications.slice(0, 20).map((n) => (
                      <div
                        key={n.id}
                        className={`notif-item ${n.is_read ? '' : 'unread'}`}
                      >
                        <strong>{lang === 'en' ? n.title_en : n.title_es}</strong>
                        <p className="helper-text" style={{ color: 'var(--color-texto)' }}>
                          {lang === 'en' ? n.body_en : n.body_es}
                        </p>
                        <div className="row-between helper-text">
                          <span>{formatTimestamp(n.created_at, lang)}</span>
                          <span className="row-wrap" style={{ gap: 'var(--espacio-1)' }}>
                            <Mail size={12} aria-hidden="true" />
                            {n.email_sent ? t.emailBadgeSent : t.emailBadgeInApp}
                          </span>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              )}
            </div>
          )}

          {/* Bolsa del carrito: abre el panel lateral (hoja en el celular) y recibe el vuelo al agregar */}
          {profile && onOpenCart && (
            <BotonVidrio
              soloIcono
              icono={<ShoppingBag size={18} aria-hidden="true" />}
              data-carrito-destino
              aria-label={formatT(t.cartButtonLabel, { n: cartCount })}
              onClick={onOpenCart}
            >
              {cartCount > 0 && <span className="badge-count">{cartCount}</span>}
            </BotonVidrio>
          )}

          {/* En el celular solo queda «EN»/«ES» en un círculo de 44 px: la barra cabe en una fila */}
          <BotonVidrio
            tamano="compacto"
            className="topbar-boton-texto"
            icono={<Globe size={16} aria-hidden="true" />}
            onClick={onToggleLang}
            aria-label={`Switch language to ${t.langLabel}`}
          >
            {t.langLabel}
          </BotonVidrio>

          {profile && onLogout && (
            <BotonVidrio
              tamano="compacto"
              className="topbar-boton-texto topbar-salir"
              icono={<LogOut size={16} aria-hidden="true" />}
              aria-label={t.logout}
              onClick={onLogout}
            >
              <span className="topbar-etiqueta">{t.logout}</span>
            </BotonVidrio>
          )}
        </div>
      </div>
    </header>
  );
}

