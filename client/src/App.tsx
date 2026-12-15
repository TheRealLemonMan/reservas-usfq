import { useCallback, useEffect, useState } from 'react';
import {
  AlertCircle,
  Boxes,
  CalendarDays,
  ClipboardList,
  FileSpreadsheet,
  Inbox,
  PackageCheck,
  Users,
} from 'lucide-react';
import { translations } from './i18n/translations';
import { api } from './lib/api.js';
import { supabase } from './lib/supabase.js';
import type { Language, MeResponse, NotificationItem } from './types';
import { AdminDashboard, type AdminTab } from './components/AdminDashboard';
import { Footer, type EnlacePie } from './components/Footer';
import { LoginView } from './components/LoginView';
import { StudentDashboard } from './components/StudentDashboard';
import { TopBar } from './components/TopBar';

export function App() {
  const [lang, setLang] = useState<Language>('es');
  const [me, setMe] = useState<MeResponse | null>(null);
  const [authChecking, setAuthChecking] = useState(true);
  const [authError, setAuthError] = useState('');
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);

  const [studentTab, setStudentTab] = useState<'catalog' | 'reservations'>('catalog');
  const [adminTab, setAdminTab] = useState<AdminTab>('inbox');
  // El carrito vive en StudentDashboard; la barra superior solo muestra cuántos ítems hay y lo abre
  const [cartCount, setCartCount] = useState(0);
  const [cartOpen, setCartOpen] = useState(false);

  const t = translations[lang];

  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);

  const loadNotifications = useCallback(async (userId: string) => {
    const { data, error } = await supabase
      .from('notifications')
      .select('*')
      .eq('user_id', userId)
      .order('created_at', { ascending: false })
      .limit(30);

    if (!error && data) {
      setNotifications(data as NotificationItem[]);
    }
  }, []);

  const loadMe = useCallback(async () => {
    setAuthError('');
    try {
      const { data: sessionData } = await supabase.auth.getSession();
      if (!sessionData?.session) {
        setMe(null);
        setNotifications([]);
        return;
      }

      const meData = (await api.get('/api/me')) as MeResponse;
      setMe(meData);
      await loadNotifications(meData.profile.id);
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : String(err));
      setMe(null);
    } finally {
      setAuthChecking(false);
    }
  }, [loadNotifications]);

  useEffect(() => {
    loadMe();
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      if (!session) {
        setMe(null);
        setNotifications([]);
        setAuthChecking(false);
      }
    });
    return () => subscription.unsubscribe();
  }, [loadMe]);

  async function handleMarkAllRead() {
    if (!me) return;
    try {
      await api.patch('/api/notifications/read-all', {});
      await loadNotifications(me.profile.id);
    } catch {
      // Keep non-blocking
    }
  }

  async function handleLogout() {
    await supabase.auth.signOut();
    setMe(null);
    setNotifications([]);
  }

  if (authChecking) {
    return (
      <div className="login-shell">
        <TopBar
          lang={lang}
          onToggleLang={() => setLang((prev) => (prev === 'es' ? 'en' : 'es'))}
          profile={null}
          isProfessor={false}
        />
        <main className="page-wrap">
          <div className="card skeleton" style={{ height: '160px' }} />
        </main>
      </div>
    );
  }

  if (!me) {
    return (
      <>
        {authError && (
          <div className="page-wrap" style={{ paddingBottom: 0 }}>
            <div className="banner banner-error" role="alert">
              <AlertCircle size={18} aria-hidden="true" />
              <span>{authError}</span>
            </div>
          </div>
        )}
        <LoginView
          lang={lang}
          onToggleLang={() => setLang((prev) => (prev === 'es' ? 'en' : 'es'))}
          onSignedIn={loadMe}
        />
      </>
    );
  }

  const isAdmin = me.profile.role === 'admin';

  // Logotipo y enlaces del pie: cambian de vista y suben al inicio
  function irAlInicio() {
    const reducido = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    window.scrollTo({ top: 0, behavior: reducido ? 'auto' : 'smooth' });
  }
  function irAEstudiante(tab: 'catalog' | 'reservations') {
    setStudentTab(tab);
    irAlInicio();
  }
  function irAAdmin(tab: AdminTab) {
    setAdminTab(tab);
    irAlInicio();
  }

  const enlacesPie: EnlacePie[] = isAdmin
    ? [
        { etiqueta: t.navAdminInbox, onSelect: () => irAAdmin('inbox') },
        { etiqueta: t.navAdminDeliveries, onSelect: () => irAAdmin('deliveries') },
        { etiqueta: t.navAdminInventory, onSelect: () => irAAdmin('inventory') },
      ]
    : [
        { etiqueta: t.footerCatalog, onSelect: () => irAEstudiante('catalog') },
        { etiqueta: t.footerMyReservations, onSelect: () => irAEstudiante('reservations') },
      ];

  return (
    <div>
      <TopBar
        lang={lang}
        onToggleLang={() => setLang((prev) => (prev === 'es' ? 'en' : 'es'))}
        profile={me.profile}
        isProfessor={me.isProfessor}
        notifications={notifications}
        onMarkAllRead={handleMarkAllRead}
        onLogout={handleLogout}
        cartCount={cartCount}
        onOpenCart={me.profile.role === 'admin' ? undefined : () => setCartOpen(true)}
        onHome={() => (isAdmin ? irAAdmin('inbox') : irAEstudiante('catalog'))}
      />

      <nav className="subnav" aria-label="Main navigation">
        <div className="subnav-inner">
          {isAdmin ? (
            <>
              <button
                type="button"
                className={`nav-tab ${adminTab === 'inbox' ? 'active' : ''}`}
                onClick={() => setAdminTab('inbox')}
              >
                <Inbox size={18} aria-hidden="true" />
                <span>{t.navAdminInbox}</span>
              </button>
              <button
                type="button"
                className={`nav-tab ${adminTab === 'deliveries' ? 'active' : ''}`}
                onClick={() => setAdminTab('deliveries')}
              >
                <PackageCheck size={18} aria-hidden="true" />
                <span>{t.navAdminDeliveries}</span>
              </button>
              <button
                type="button"
                className={`nav-tab ${adminTab === 'inventory' ? 'active' : ''}`}
                onClick={() => setAdminTab('inventory')}
              >
                <Boxes size={18} aria-hidden="true" />
                <span>{t.navAdminInventory}</span>
              </button>
              <button
                type="button"
                className={`nav-tab ${adminTab === 'users' ? 'active' : ''}`}
                onClick={() => setAdminTab('users')}
              >
                <Users size={18} aria-hidden="true" />
                <span>{t.navAdminUsers}</span>
              </button>
              <button
                type="button"
                className={`nav-tab ${adminTab === 'reports' ? 'active' : ''}`}
                onClick={() => setAdminTab('reports')}
              >
                <FileSpreadsheet size={18} aria-hidden="true" />
                <span>{t.navAdminReports}</span>
              </button>
            </>
          ) : (
            <>
              <button
                type="button"
                className={`nav-tab ${studentTab === 'catalog' ? 'active' : ''}`}
                onClick={() => setStudentTab('catalog')}
              >
                <CalendarDays size={18} aria-hidden="true" />
                <span>{t.navCatalog}</span>
              </button>
              <button
                type="button"
                className={`nav-tab ${studentTab === 'reservations' ? 'active' : ''}`}
                onClick={() => setStudentTab('reservations')}
              >
                <ClipboardList size={18} aria-hidden="true" />
                <span>{t.navMyReservations}</span>
              </button>
            </>
          )}
        </div>
      </nav>

      <main>
        {isAdmin ? (
          <AdminDashboard lang={lang} activeTab={adminTab} />
        ) : (
          <StudentDashboard
            lang={lang}
            profile={me.profile}
            isProfessor={me.isProfessor}
            isBlocked={me.isBlocked}
            activeTab={studentTab}
            onChangeTab={setStudentTab}
            cartOpen={cartOpen}
            onCartOpenChange={setCartOpen}
            onCartCountChange={setCartCount}
            notifications={notifications}
            onRefreshNotifications={() => loadNotifications(me.profile.id)}
          />
        )}
      </main>

      <Footer lang={lang} enlaces={enlacesPie} />
    </div>
  );
}

export default App;
