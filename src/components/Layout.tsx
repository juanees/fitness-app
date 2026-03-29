import { NavLink, Outlet } from "react-router-dom";

const linkClass = ({ isActive }: { isActive: boolean }) =>
  "nav-link" + (isActive ? " nav-link-active" : "");

export default function Layout() {
  return (
    <div className="app-shell">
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
          <NavLink to="/" end className={linkClass}>
            Panel
          </NavLink>
          <NavLink to="/workout" className={linkClass}>
            Próximo entreno
          </NavLink>
          <NavLink to="/log" className={linkClass}>
            Registro semanal
          </NavLink>
          <NavLink to="/bear" className={linkClass}>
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
