import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import {
  Briefcase,
  Building2,
  ChevronRight,
  FileCode2,
  GraduationCap,
  History,
  LayoutDashboard,
  ListChecks,
  LogOut,
  Menu,
  Moon,
  PanelsTopLeft,
  Search,
  Sun,
  Users,
} from 'lucide-react';
import { logout } from '../lib/api.js';
import { fullName, ROLE_LABEL } from '../lib/format.js';
import { useHotkey } from '../lib/hooks.js';
import { useTheme } from '../lib/theme.js';
import Avatar from './Avatar.jsx';
import CommandPalette from './CommandPalette.jsx';

const NAV = {
  ADMIN: [
    { to: '/', label: 'Vue d’ensemble', icon: LayoutDashboard, end: true },
    { to: '/stages', label: 'Stages', icon: Briefcase },
    { to: '/etudiants', label: 'Étudiants', icon: GraduationCap },
    { to: '/enseignants', label: 'Enseignants', icon: Users },
    { to: '/entreprises', label: 'Entreprises', icon: Building2 },
  ],
  ENSEIGNANT: [
    { to: '/', label: 'À traiter', icon: ListChecks, end: true },
    { to: '/stages', label: 'Mes étudiants', icon: GraduationCap },
  ],
  ETUDIANT: [
    { to: '/', label: 'Mon stage', icon: Briefcase, end: true },
    { to: '/stages', label: 'Historique', icon: History },
  ],
};

// ---------------------------------------------------------------- breadcrumb title

const CrumbContext = createContext(() => {});

/** Lets a detail page name itself in the top bar breadcrumb (e.g. the stage subject). */
export function useCrumb(label) {
  const set = useContext(CrumbContext);
  useEffect(() => {
    set(label);
    return () => set(null);
  }, [label, set]);
}

function crumbsFor(pathname, role, detail) {
  const home = NAV[role][0];
  if (pathname === '/') return [{ label: home.label }];
  const section = NAV[role].find((n) => n.to !== '/' && pathname.startsWith(n.to));
  const trail = [{ label: home.label, to: '/' }];
  if (section) trail.push({ label: section.label, to: pathname === section.to ? undefined : section.to });
  if (detail && pathname !== section?.to) trail.push({ label: detail });
  return trail;
}

const isTyping = (e) => ['INPUT', 'TEXTAREA', 'SELECT'].includes(e.target.tagName) || e.target.isContentEditable;
const paletteKey = (e) => ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') || (e.key === '/' && !isTyping(e));

// ---------------------------------------------------------------- shell

export default function Shell({ me, onSignedOut, children }) {
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const [menuOpen, setMenuOpen] = useState(false);
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [detail, setDetail] = useState(null);
  const [theme, toggleTheme] = useTheme();
  const nav = NAV[me.role];
  const crumbs = useMemo(() => crumbsFor(pathname, me.role, detail), [pathname, me.role, detail]);
  const setCrumb = useCallback((label) => setDetail(label), []);

  useHotkey(paletteKey, () => setPaletteOpen(true));

  const signOut = async () => {
    await logout();
    onSignedOut();
    navigate('/');
  };

  return (
    <CrumbContext.Provider value={setCrumb}>
      <a className="skip-link" href="#contenu">
        Aller au contenu
      </a>
      <div className={`shell${menuOpen ? ' menu-open' : ''}`}>
        <aside className="sidebar">
          <Link className="brand" to="/">
            <span className="brand-mark" aria-hidden="true" />
            <span>
              StageFlow
              <small>Institut International de Technologie</small>
            </span>
          </Link>
          <button type="button" className="menu-toggle" aria-expanded={menuOpen} onClick={() => setMenuOpen((o) => !o)}>
            <Menu size={18} aria-hidden="true" /> Menu
          </button>
          <nav aria-label="Navigation principale" onClick={() => setMenuOpen(false)}>
            {nav.map((item) => (
              <NavLink key={item.to} to={item.to} end={item.end}>
                <item.icon size={18} aria-hidden="true" />
                {item.label}
              </NavLink>
            ))}
          </nav>
          <div className="sidebar-foot">
            <div className="who">
              <Avatar person={me} />
              <span>
                {fullName(me)}
                <small>{ROLE_LABEL[me.role]}</small>
              </span>
            </div>
            <a className="side-link" href="/">
              <PanelsTopLeft size={16} aria-hidden="true" /> Version serveur
            </a>
            <a className="side-link" href="/swagger-ui.html">
              <FileCode2 size={16} aria-hidden="true" /> API (Swagger)
            </a>
            <button type="button" className="side-link" onClick={signOut}>
              <LogOut size={16} aria-hidden="true" /> Se déconnecter
            </button>
          </div>
        </aside>

        <div className="main">
          <header className="topbar">
            <nav className="crumbs" aria-label="Fil d’Ariane">
              <ol>
                {crumbs.map((c, i) => (
                  <li key={`${c.label}-${i}`}>
                    {i > 0 && <ChevronRight size={14} aria-hidden="true" />}
                    {c.to ? (
                      <Link to={c.to}>{c.label}</Link>
                    ) : (
                      <span aria-current="page" className="ellipsis">
                        {c.label}
                      </span>
                    )}
                  </li>
                ))}
              </ol>
            </nav>
            <div className="topbar-tools">
              <button type="button" className="search-trigger" onClick={() => setPaletteOpen(true)}>
                <Search size={16} aria-hidden="true" />
                <span>Rechercher</span>
                <kbd>Ctrl K</kbd>
              </button>
              <button
                type="button"
                className="icon-btn"
                onClick={toggleTheme}
                aria-label={theme === 'dark' ? 'Passer au thème clair' : 'Passer au thème sombre'}
                title={theme === 'dark' ? 'Thème clair' : 'Thème sombre'}
              >
                {theme === 'dark' ? <Sun size={18} /> : <Moon size={18} />}
              </button>
            </div>
          </header>
          <main className="content" id="contenu" tabIndex={-1}>
            {children}
          </main>
        </div>
      </div>
      <CommandPalette open={paletteOpen} onClose={() => setPaletteOpen(false)} me={me} nav={nav} />
    </CrumbContext.Provider>
  );
}
