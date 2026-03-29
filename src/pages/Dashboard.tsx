import { Link } from "react-router-dom";
import { targetWeeklyGainKg, weeksSinceProgramStart } from "../lib/bearMode";
import { useAppData, useBearAnalysis } from "../context/AppDataContext";

export default function Dashboard() {
  const { ready, weeks, settings } = useAppData();
  const analysis = useBearAnalysis(false);

  if (!ready) {
    return <p className="muted">Cargando SQLite…</p>;
  }

  if (!settings) {
    return <p className="muted">Sin configuración.</p>;
  }

  const last = weeks.length ? weeks[weeks.length - 1]! : null;
  const phaseWeeks = weeksSinceProgramStart(settings.program_start_iso);
  const bulkPhase = phaseWeeks < 13;
  const metaGain = targetWeeklyGainKg(settings.program_start_iso);
  const phaseLabel = bulkPhase
    ? `Fase volumen (+0,5 kg/sem objetivo) · semana ~${phaseWeeks + 1} de 13`
    : `Fase mantenimiento de masa (+0,3 kg/sem) · ${phaseWeeks} sem desde el inicio`;

  return (
    <div className="page-dashboard">
      <h1 className="page-title">Panel</h1>
      <p className="muted intro">
        Vista rápida de tu rumbo a Bear Mode: peso, fuerza y números de la semana.
      </p>

      <section className="card-grid">
        <article className="card card-highlight">
          <h2 className="card-label">Fase actual</h2>
          <p className="card-value">{bulkPhase ? "Bulk inicial" : "Consolidación"}</p>
          <p className="card-meta">{phaseLabel}</p>
        </article>

        <article className="card">
          <h2 className="card-label">Objetivo ganancia / semana</h2>
          <p className="card-value">+{metaGain.toFixed(1).replace(".", ",")} kg</p>
          <p className="card-meta">Meta según tiempo desde inicio del programa</p>
        </article>

        <article className="card">
          <h2 className="card-label">Macros actuales</h2>
          <p className="card-value">
            {settings.base_kcal} kcal
          </p>
          <p className="card-meta">
            P {settings.protein_g} · G {settings.fat_g} · C {settings.carb_g}
          </p>
        </article>
      </section>

      {last && (
        <section className="panel section-block">
          <h2 className="section-heading">Última semana registrada</h2>
          <p className="mono-small">
            Semana {last.week_index} · Peso {last.peso.toFixed(1).replace(".", ",")} kg ·
            Sueño {last.sueno_media.toFixed(1).replace(".", ",")} h
          </p>
          <p className="mono-small">
            Sent {last.sentadilla} · Banca {last.banca} · PM {last.pm} kg
          </p>
        </section>
      )}

      {analysis && (
        <>
          <section className="panel section-block">
            <h2 className="section-heading">Resumen del coach</h2>
            <div className="panel out flat">{analysis.summaryLines.join("\n")}</div>
          </section>

          <section className="panel section-block">
            <h2 className="section-heading">Delta vs meta</h2>
            <p className="coach-line">{analysis.deltaLine}</p>
          </section>

          <section className="panel section-block">
            <h2 className="section-heading">Orden inmediata</h2>
            <p className="coach-line">{analysis.coachOrder}</p>
          </section>

          {analysis.alerts.length > 0 && (
            <section className="panel section-block alerts-box">
              <h2 className="section-heading">Alertas</h2>
              <ul className="alert-list">
                {analysis.alerts.map((a, i) => (
                  <li
                    key={i}
                    className={
                      a.level === "roja"
                        ? "alert-red"
                        : a.level === "amarilla"
                          ? "alert-yellow"
                          : "muted"
                    }
                  >
                    [{a.level}] {a.text} → {a.action}
                  </li>
                ))}
              </ul>
            </section>
          )}

          <section className="section-block">
            <h2 className="section-heading">Gráficas</h2>
            <div className="charts-row">
              <div>
                <h3 className="chart-title">Peso (8 sem)</h3>
                <pre className="chart">{analysis.weightChart}</pre>
              </div>
              <div>
                <h3 className="chart-title">Fuerza (3 ejes)</h3>
                <pre className="chart">{analysis.strengthChart}</pre>
              </div>
            </div>
          </section>
        </>
      )}

      {!last && (
        <p className="muted section-block">
          Aún no hay semanas.{" "}
          <Link to="/log">Registra la primera semana</Link> para ver métricas y gráficas.
        </p>
      )}

      <div className="cta-row">
        <Link to="/workout" className="button-link">
          Ver próximo entreno
        </Link>
        <Link to="/log" className="button-link secondary">
          Registrar domingo
        </Link>
        <Link to="/bear" className="button-link ghost">
          Camino Bear
        </Link>
      </div>
    </div>
  );
}
