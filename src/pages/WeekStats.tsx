import { Link } from "react-router-dom";
import { trackerDemoLink } from "../lib/demoMode";
import { WeekStatsCharts } from "../components/WeekStatsCharts";
import { buildCurrentWeekStats, buildWeekDaySeries } from "../lib/weekStats";
import { useAppData } from "../context/AppDataContext";

function fmtKg(n: number | null): string {
  if (n == null) return "—";
  return `${n.toFixed(1).replace(".", ",")} kg`;
}

function formatWeekRangeLabel(mondayIso: string, sundayIso: string): string {
  const parse = (iso: string) => {
    const [y, m, d] = iso.split("-").map(Number);
    return new Date(y!, m! - 1, d!, 12, 0, 0, 0);
  };
  const a = parse(mondayIso);
  const b = parse(sundayIso);
  const opt: Intl.DateTimeFormatOptions = { day: "numeric", month: "short" };
  return `${a.toLocaleDateString("es-ES", { ...opt, weekday: "short" })} — ${b.toLocaleDateString("es-ES", { ...opt, weekday: "short", year: "numeric" })}`;
}

export default function WeekStats() {
  const { ready, weeks, dailyWorkoutLogs, trackerScope } = useAppData();
  const stats = ready ? buildCurrentWeekStats(weeks, dailyWorkoutLogs) : null;

  if (!ready) {
    return <p className="muted">Cargando…</p>;
  }

  const rangeLabel = formatWeekRangeLabel(stats!.mondayIso, stats!.sundayIso);
  const close = stats!.weeklyClosesInWeek[stats!.weeklyClosesInWeek.length - 1] ?? null;
  const hasDaily = stats!.dailyLogsInWeek.length > 0;
  const hasClose = close != null;
  const weekPoints = buildWeekDaySeries(stats!.mondayIso, stats!.dailyLogsInWeek);

  return (
    <div className="page-dashboard">
      <h1 className="page-title">Esta semana</h1>
      <p className="muted intro">
        Semana calendario actual ({rangeLabel}): entrenos diarios y cierre semanal si ya lo
        guardaste con fecha en este rango.
      </p>

      <section className="card-grid">
        <article className="card card-highlight">
          <h2 className="card-label">Rango</h2>
          <p className="card-value" style={{ fontSize: "1rem" }}>
            {stats!.mondayIso} → {stats!.sundayIso}
          </p>
          <p className="card-meta">{rangeLabel}</p>
        </article>

        <article className="card">
          <h2 className="card-label">Entrenos registrados</h2>
          <p className="card-value">{stats!.dailyLogsInWeek.length}</p>
          <p className="card-meta">Filas en el diario (lun · mié · vie)</p>
        </article>

        <article className="card">
          <h2 className="card-label">Mejor kg en la semana</h2>
          <p className="card-value" style={{ fontSize: "0.95rem", lineHeight: 1.4 }}>
            Sent {fmtKg(stats!.maxKg.sentadilla)}
            <br />
            Banca {fmtKg(stats!.maxKg.banca)}
            <br />
            PM {fmtKg(stats!.maxKg.pm)}
          </p>
        </article>
      </section>

      <WeekStatsCharts weekPoints={weekPoints} weeklyClose={close} />

      {hasClose && (
        <section className="panel section-block">
          <h2 className="section-heading">Cierre semanal en esta semana</h2>
          <p className="mono-small">
            Semana índice {close!.week_index}
            {close!.week_ending_iso ? ` · cierre ${close!.week_ending_iso}` : ""}
          </p>
          <p className="mono-small">
            Peso {close!.peso.toFixed(1).replace(".", ",")} kg · Sueño{" "}
            {close!.sueno_media.toFixed(1).replace(".", ",")} h · Cardio {close!.cardio_min} min
          </p>
          <p className="mono-small">
            Sent {close!.sentadilla} · Banca {close!.banca} · PM {close!.pm} kg · Cintura{" "}
            {close!.cintura.toFixed(1).replace(".", ",")} cm
          </p>
        </section>
      )}

      {hasDaily && (
        <section className="panel section-block">
          <h2 className="section-heading">Detalle por día</h2>
          <ul style={{ listStyle: "none", padding: 0, margin: 0 }}>
            {stats!.dailyLogsInWeek.map((l) => (
              <li
                key={l.date_iso}
                className="mono-small"
                style={{ padding: "0.35rem 0", borderBottom: "1px solid #2c3038" }}
              >
                <strong>{l.date_iso}</strong>
                {l.session ? ` · sesión ${l.session}` : ""}
                {l.sentadilla != null ? ` · Sent ${l.sentadilla}` : ""}
                {l.banca != null ? ` · Banca ${l.banca}` : ""}
                {l.pm != null ? ` · PM ${l.pm}` : ""}
                {l.notas ? ` — ${l.notas}` : ""}
              </li>
            ))}
          </ul>
        </section>
      )}

      {!hasDaily && !hasClose && (
        <p className="muted section-block">
          Aún no hay datos esta semana. Anota entrenos en{" "}
          <Link to={trackerDemoLink(trackerScope, "daily")}>Entreno diario</Link> o el cierre del
          domingo en <Link to={trackerDemoLink(trackerScope, "log")}>Registro semanal</Link>.
        </p>
      )}

      <div className="cta-row">
        <Link to={trackerDemoLink(trackerScope, "daily")} className="button-link">
          Entreno diario
        </Link>
        <Link to={trackerDemoLink(trackerScope, "log")} className="button-link secondary">
          Registro semanal
        </Link>
        <Link to={trackerDemoLink(trackerScope, "")} className="button-link ghost">
          Panel
        </Link>
      </div>
    </div>
  );
}
