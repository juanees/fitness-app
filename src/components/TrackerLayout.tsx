import { NavLink, Outlet, useLocation } from "react-router-dom";
import { isDemoMode, trackerPath, type TrackerScope } from "../lib/demoMode";

const linkClass = ({ isActive }: { isActive: boolean }) =>
  "nav-link" + (isActive ? " nav-link-active" : "");

export default function TrackerLayout({ scope }: { scope: TrackerScope }) {
  const { search } = useLocation();
  const demo = isDemoMode();
  const p = (segment: string) => ({ pathname: trackerPath(scope, segment), search });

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
          {scope === "bear" ? (
            <span className="brand-mark" aria-hidden>
              🐻
            </span>
          ) : (
            <span className="brand-mark" aria-hidden>
              🏋️
            </span>
          )}
          <div>
            <div className="brand-title">{scope === "bear" ? "Bear-Mode" : "Gym Tracker"}</div>
            <div className="brand-sub">
              {scope === "bear" ? "Tracker · volumen con orden" : "Métricas · volumen y progreso"}
            </div>
          </div>
        </div>
        <nav className="app-nav" aria-label="Principal">
          <NavLink to={p("")} end className={linkClass}>
            Panel
          </NavLink>
          <NavLink to={p("workout")} className={linkClass}>
            Próximo entreno
          </NavLink>
          <NavLink to={p("daily")} className={linkClass}>
            Entreno diario
          </NavLink>
          <NavLink to={p("week")} className={linkClass}>
            Esta semana
          </NavLink>
          <NavLink to={p("log")} className={linkClass}>
            Registro semanal
          </NavLink>
          {scope === "bear" ? (
            <NavLink to={p("guide")} className={linkClass}>
              Camino Bear
            </NavLink>
          ) : null}
        </nav>
      </header>
      <main className="app-main">
        <Outlet />
      </main>
    </div>
  );
}
