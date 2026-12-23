import { Suspense, lazy, useCallback, useEffect, useState } from 'react';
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
import { mensajeError, translations } from './i18n/translations';
import { api } from './lib/api.js';
import { supabase } from './lib/supabase.js';
import type { Language, MeResponse, NotificationItem } from './types';
import type { AdminTab } from './components/AdminDashboard';
import { Footer, type EnlacePie } from './components/Footer';
import { LoginView } from './components/LoginView';

// Los paneles van en chunks aparte: el login (la primera vista) no los descarga. El del estudiante se pide en
// segundo plano mientras se ve el login, así al entrar ya está; el del administrador, al entrar como admin.
const cargarPanelEstudiante = () => import('./components/StudentDashboard');
const StudentDashboard = lazy(() => cargarPanelEstudiante().then((m) => ({ default: m.StudentDashboard })));
const AdminDashboard = lazy(() => import('./components/AdminDashboard').then((m) => ({ default: m.AdminDashboard })));

/** Esqueleto mientras llega el chunk del panel (el mismo que muestran los paneles al cargar datos). */
function EsqueletoPanel() {
  return (
    <div className="page-wrap stack-md" aria-busy="true">
      <div className="card skeleton" style={{ height: '140px' }} />
      <div className="card skeleton" style={{ height: '200px' }} />
    </div>
  );
}
import { TopBar } from './components/TopBar';
import { BotonVidrio } from './components/BotonVidrio';

export function App() {
  const [lang, setLang] = useState<Language>('es');
  const [me, setMe] = useState<MeResponse | null>(null);
  const [authChecking, setAuthChecking] = useState(true);
  // Sin traducir: se traduce al mostrarlo, así sigue el cambio de idioma
  const [authError, setAuthError] = useState<unknown>(null);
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
    try {
      const { data: sessionData } = await supabase.auth.getSession();
      // El error anterior se limpia al tener respuesta (no de forma síncrona dentro del efecto de montaje)
      setAuthError(null);
      if (!sessionData?.session) {
        setMe(null);
        setNotifications([]);
        return;
      }

      const meData = (await api.get('/api/me')) as MeResponse;
      setMe(meData);
      await loadNotifications(meData.profile.id);
    } catch (err) {
      setAuthError(err);
      setMe(null);
    } finally {
      setAuthChecking(false);
    }
  }, [loadNotifications]);

  useEffect(() => {
    // Los cargadores son async: se inician desde una promesa para que ningún setState corra dentro del cuerpo
    // del efecto (react-hooks/set-state-in-effect).
    void Promise.resolve().then(loadMe);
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

  // En el login se adelanta la descarga del panel del estudiante, pero sin competir con el formulario:
  // 2,5 s después de llegar y en un momento libre del hilo. Si en ese momento se está escribiendo en el login,
  // no se carga nada y se vuelve a programar al salir del campo.
  const enLogin = !authChecking && !me;
  useEffect(() => {
    if (!enLogin) return;
    const escribiendo = () => {
      const activo = document.activeElement;
      return activo instanceof HTMLElement && activo.matches('.login-card :is(input, textarea, select)');
    };
    let temporizador = 0;
    let ocioso = 0;
    let hecho = false;
    const cancelar = () => {
      clearTimeout(temporizador);
      // Safari no tiene requestIdleCallback
      if (ocioso && typeof window.cancelIdleCallback === 'function') window.cancelIdleCallback(ocioso);
      temporizador = ocioso = 0;
    };
    const adelantar = () => {
      ocioso = 0;
      if (hecho || escribiendo()) return; // lo reintenta el focusout
      hecho = true;
      void cargarPanelEstudiante();
    };
    const programar = () => {
      if (hecho) return;
      cancelar();
      temporizador = setTimeout(() => {
        temporizador = 0;
        if (typeof window.requestIdleCallback === 'function') ocioso = window.requestIdleCallback(adelantar, { timeout: 2000 });
        else adelantar();
      }, 2500);
    };
    // Empezar a escribir cancela la espera; salir del campo la vuelve a programar
    const alEntrar = () => {
      if (escribiendo()) cancelar();
    };
    document.addEventListener('focusin', alEntrar);
    document.addEventListener('focusout', programar);
    programar();
    return () => {
      cancelar();
      document.removeEventListener('focusin', alEntrar);
      document.removeEventListener('focusout', programar);
    };
  }, [enLogin]);

  // En el celular la tira de pestañas se desliza: la elegida queda centrada y entera (antes quedaba cortada
  // contra el borde). Se mueve solo la tira, nunca la página.
  useEffect(() => {
    const activa = document.querySelector<HTMLElement>('.subnav-inner [aria-current="page"]');
    const tira = activa?.closest<HTMLElement>('.subnav-inner');
    if (!activa || !tira || tira.scrollWidth <= tira.clientWidth) return;
    const a = activa.getBoundingClientRect();
    const t = tira.getBoundingClientRect();
    const destino = tira.scrollLeft + a.left - t.left - (t.width - a.width) / 2;
    const suave = !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    tira.scrollTo({ left: Math.max(0, destino), behavior: suave ? 'smooth' : 'auto' });
  }, [adminTab, studentTab, me]);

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
        {Boolean(authError) && (
          <div className="page-wrap" style={{ paddingBottom: 0 }}>
            <div className="banner banner-error" role="alert">
              <AlertCircle size={18} aria-hidden="true" />
              <span>{mensajeError(authError, lang)}</span>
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

      <nav className="subnav" aria-label={t.mainNavLabel}>
        <div className="subnav-inner">
          {isAdmin ? (
            <>
              <BotonVidrio
                className="subnav-tab"
                activo={adminTab === 'inbox'}
                aria-current={adminTab === 'inbox' ? 'page' : undefined}
                icono={<Inbox size={18} aria-hidden="true" />}
                onClick={() => setAdminTab('inbox')}
              >
                {t.navAdminInbox}
              </BotonVidrio>
              <BotonVidrio
                className="subnav-tab"
                activo={adminTab === 'deliveries'}
                aria-current={adminTab === 'deliveries' ? 'page' : undefined}
                icono={<PackageCheck size={18} aria-hidden="true" />}
                onClick={() => setAdminTab('deliveries')}
              >
                {t.navAdminDeliveries}
              </BotonVidrio>
              <BotonVidrio
                className="subnav-tab"
                activo={adminTab === 'inventory'}
                aria-current={adminTab === 'inventory' ? 'page' : undefined}
                icono={<Boxes size={18} aria-hidden="true" />}
                onClick={() => setAdminTab('inventory')}
              >
                {t.navAdminInventory}
              </BotonVidrio>
              <BotonVidrio
                className="subnav-tab"
                activo={adminTab === 'users'}
                aria-current={adminTab === 'users' ? 'page' : undefined}
                icono={<Users size={18} aria-hidden="true" />}
                onClick={() => setAdminTab('users')}
              >
                {t.navAdminUsers}
              </BotonVidrio>
              <BotonVidrio
                className="subnav-tab"
                activo={adminTab === 'reports'}
                aria-current={adminTab === 'reports' ? 'page' : undefined}
                icono={<FileSpreadsheet size={18} aria-hidden="true" />}
                onClick={() => setAdminTab('reports')}
              >
                {t.navAdminReports}
              </BotonVidrio>
            </>
          ) : (
            <>
              <BotonVidrio
                className="subnav-tab"
                activo={studentTab === 'catalog'}
                aria-current={studentTab === 'catalog' ? 'page' : undefined}
                icono={<CalendarDays size={18} aria-hidden="true" />}
                onClick={() => setStudentTab('catalog')}
              >
                {t.navCatalog}
              </BotonVidrio>
              <BotonVidrio
                className="subnav-tab"
                activo={studentTab === 'reservations'}
                aria-current={studentTab === 'reservations' ? 'page' : undefined}
                icono={<ClipboardList size={18} aria-hidden="true" />}
                onClick={() => setStudentTab('reservations')}
              >
                {t.navMyReservations}
              </BotonVidrio>
            </>
          )}
        </div>
      </nav>

      <main>
        <Suspense fallback={<EsqueletoPanel />}>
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
        </Suspense>
      </main>

      <Footer lang={lang} enlaces={enlacesPie} />
    </div>
  );
}

export default App;
