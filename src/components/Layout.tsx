import { NavLink, Outlet, useLocation } from "react-router-dom";
import { isDemoMode } from "../lib/demoMode";

const linkClass = ({ isActive }: { isActive: boolean }) =>
  "nav-link" + (isActive ? " nav-link-active" : "");

export default function Layout() {
  const { search } = useLocation();
  const demo = isDemoMode();

  return (
    <div className="app-shell">
      {demo && (
        <div className="demo-banner" role="status">
          <strong>Modo demo</strong> — datos de ejemplo en SQLite aparte (no toca tu base
          normal). URL: <code className="demo-banner-code">?demo=1</code>
        </div>
      )}
      <header className="app-header">
        <div className="brand">
          <span className="brand-mark" aria-hidden>
            🐻
          </span>
          <div>
            <div className="brand-title">Bear-Mode</div>
            <div className="brand-sub">Tracker · volumen con orden</div>
          </div>
        </div>
        <nav className="app-nav" aria-label="Principal">
          <NavLink to={{ pathname: "/", search }} end className={linkClass}>
            Panel
          </NavLink>
          <NavLink to={{ pathname: "/workout", search }} className={linkClass}>
            Próximo entreno
          </NavLink>
          <NavLink to={{ pathname: "/daily", search }} className={linkClass}>
            Entreno diario
          </NavLink>
          <NavLink to={{ pathname: "/week", search }} className={linkClass}>
            Esta semana
          </NavLink>
          <NavLink to={{ pathname: "/log", search }} className={linkClass}>
            Registro semanal
          </NavLink>
          <NavLink to={{ pathname: "/bear", search }} className={linkClass}>
            Camino Bear
          </NavLink>
        </nav>
      </header>
      <main className="app-main">
        <Outlet />
      </main>
    </div>
  );
}
