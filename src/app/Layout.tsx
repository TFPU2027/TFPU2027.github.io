import { useState } from 'react';
import { Link, NavLink, Outlet } from 'react-router-dom';
import {
  Box,
  MoreHorizontal,
  LogOut,
  PanelLeftClose,
  PanelLeftOpen,
  Sun,
  Moon,
  Pencil,
} from 'lucide-react';
import { useAuth } from './AuthProvider';
import { useTheme } from './ThemeProvider';
import { useCourseList } from '../hooks/useCourseList';
import { appName } from '../config/firebase';
import { primary, secondary, staffLinks, adminLinks } from './routes';
import { Modal } from '../components/ui/dialog';
import { Button } from '../components/ui/button';
import { useAction } from '../hooks/useAction';
import { ActionStatus } from '../components/ActionStatus';
export default function Layout() {
  const { profile, logout } = useAuth();
  const courses = useCourseList();
  const courseTitle =
    courses.data?.find((c) => c.id === 'p3dm-2026')?.title || courses.data?.[0]?.title || appName;
  const [more, setMore] = useState(false),
    [collapsed, setCollapsed] = useState(false);
  const { setTheme } = useTheme();
  const action = useAction();
  const navigation = (items: typeof primary) =>
    items.map(({ path, label, icon: Icon }) => (
      <NavLink
        key={path}
        to={path}
        end={path === '/'}
        onClick={() => setMore(false)}
        title={collapsed ? label : undefined}
      >
        <Icon size={19} />
        <span>{label}</span>
      </NavLink>
    ));
  return (
    <div className={`app-layout ${collapsed ? 'collapsed' : ''}`}>
      <a className="skip-link" href="#main">
        Preskoči na sadržaj
      </a>
      <aside className="sidebar">
        <div className="brand">
          <Box size={26} />
          <span>
            3D <span className="muted">/ kolegij</span>
          </span>
        </div>
        <p className="sidebar-caption">TFPU · UNIPU</p>
        <nav aria-label="Glavna navigacija">
          {navigation(primary)}
          <div className="nav-divider" />
          {navigation(secondary)}
          {profile?.role !== 'student' && (
            <>
              <div className="nav-divider" />
              {navigation(staffLinks)}
            </>
          )}
          {profile?.role === 'administrator' && navigation(adminLinks)}
        </nav>
        <div className="sidebar-bottom">
          <Button
            variant="ghost"
            onClick={() => setCollapsed(!collapsed)}
            aria-label={collapsed ? 'Proširi navigaciju' : 'Sažmi navigaciju'}
          >
            {collapsed ? <PanelLeftOpen size={18} /> : <PanelLeftClose size={18} />}
            <span>Sažmi</span>
          </Button>
          <Button variant="ghost" onClick={() => void action.run(logout, '')}>
            <LogOut size={18} />
            <span>Odjava</span>
          </Button>
        </div>
      </aside>
      <div className="workspace">
        <header className="topbar">
          <h1 className="topbar-title">
            <Link to="/">{courseTitle}</Link>
          </h1>
          <div className="topbar-actions">
            {profile?.role === 'administrator' && (
              <Button asChild variant="ghost" className="theme-toggle">
                <Link
                  to="/admin/courses"
                  aria-label="Uredi podatke predmeta"
                  title="Uredi podatke predmeta"
                >
                  <Pencil size={18} />
                </Link>
              </Button>
            )}
            <Button
              variant="ghost"
              className="theme-toggle"
              aria-label="Prebaci svijetlu ili tamnu temu"
              title="Promijeni temu"
              onClick={() =>
                void action.run(
                  () =>
                    setTheme(document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark'),
                  '',
                )
              }
            >
              <Moon className="theme-moon" size={20} aria-hidden="true" />
              <Sun className="theme-sun" size={20} aria-hidden="true" />
            </Button>
            <Link
              to="/profile"
              className="user-chip"
              aria-label={`Moj profil: ${profile?.firstName} ${profile?.lastName}`}
            >
              <span className="avatar" aria-hidden="true">
                {profile?.firstName[0]}
                {profile?.lastName[0]}
              </span>
              <span>
                {profile?.firstName} {profile?.lastName}
              </span>
            </Link>
          </div>
        </header>
        <main id="main" tabIndex={-1} className="page">
          <ActionStatus {...action} />
          <Outlet />
        </main>
      </div>
      <nav className="bottom-nav" aria-label="Mobilna navigacija">
        {navigation(primary.slice(0, 4))}
        <button onClick={() => setMore(true)}>
          <MoreHorizontal size={20} />
          <span>Više</span>
        </button>
      </nav>
      <Modal
        title="Vaš prostor"
        description="Navigacija kroz kolegij i postavke računa."
        open={more}
        onOpenChange={setMore}
      >
        <nav className="more-nav">
          {navigation([
            primary[4],
            ...secondary,
            ...(profile?.role !== 'student' ? staffLinks : []),
            ...(profile?.role === 'administrator' ? adminLinks : []),
          ])}
          <Button variant="ghost" onClick={() => void action.run(logout, '')}>
            Odjava
          </Button>
        </nav>
      </Modal>
    </div>
  );
}
