import { Link } from "react-router-dom";
import { trackerDemoLink } from "../lib/demoMode";
import { useBearAnalysis, useAppData } from "../context/AppDataContext";
import {
  buildSessionBlocks,
  nextTrainingSlot,
} from "../lib/nextWorkout";

function formatLongDate(d: Date): string {
  return d.toLocaleDateString("es-ES", {
    weekday: "long",
    day: "numeric",
    month: "long",
  });
}

export default function NextWorkout() {
  const { ready, weeks, trackerScope } = useAppData();
  const analysis = useBearAnalysis(false);
  const slot = nextTrainingSlot(new Date());

  if (!ready) {
    return <p className="muted">Cargando…</p>;
  }

  if (weeks.length === 0 || !analysis) {
    return (
      <div className="page-next">
        <h1 className="page-title">Próximo entreno</h1>
        <p className="muted">
          Necesitas al menos una semana registrada con pesos de sentadilla, banca y peso
          muerto.{" "}
          <Link to={trackerDemoLink(trackerScope, "log")}>Ir al registro semanal</Link>.
        </p>
      </div>
    );
  }

  const last = analysis.mergedLastWeek!;
  const { title, blocks } = buildSessionBlocks(slot.session, last, analysis.deload);

  const sleepAlert = last.sueno_media < 6.5;

  return (
    <div className="page-next">
      <h1 className="page-title">Próximo entreno</h1>
      <p className="muted intro">
        Calendario tipo 5×5: <strong>lunes, miércoles y viernes</strong>. Tres sesiones A · B ·
        C con los últimos números que registraste. Si el coach pidió deload, los kg ya van al
        90 % en ese movimiento.
      </p>

      <section className="card session-card">
        <p className="session-when">
          {slot.isToday ? (
            <>
              <span className="pill pill-today">Hoy</span> · {formatLongDate(slot.date)}
            </>
          ) : (
            <>
              Próximo día de entreno: <strong>{formatLongDate(slot.date)}</strong>
            </>
          )}
        </p>
        <h2 className="session-title">{title}</h2>
        <ol className="lift-list">
          {blocks.map((b) => (
            <li key={b.name + b.scheme}>
              <span className="lift-name">{b.name}</span>
              <span className="lift-scheme">{b.scheme}</span>
              <span className="lift-kg">
                {b.kg.toFixed(1).replace(".", ",")} kg
                {b.deload ? <span className="deload-tag">deload 10 %</span> : null}
              </span>
            </li>
          ))}
        </ol>
      </section>

      {sleepAlert && (
        <section className="panel alert-strip">
          <strong>Alerta sueño:</strong> la última semana &lt; 6,5 h media. No persigas PRs;
          cumple series con técnica o baja carga.
        </section>
      )}

      <section className="panel section-block">
        <h2 className="section-heading">Orden del coach (semana)</h2>
        <p className="coach-line">{analysis.coachOrder}</p>
      </section>

      <section className="bear-steps">
        <h2 className="section-heading">Checklist antes de salir</h2>
        <ul className="checklist">
          <li>Dormir lo más cerca posible de 7–8 h la noche anterior.</li>
          <li>Calentar: movilidad + series vacías subiendo hasta el peso de trabajo.</li>
          <li>Descansos 3–5 min en 5×5; una serie más limpia vale más que más kilos sucios.</li>
          <li>Domingo: pesa y registra en la app para ajustar kcal y ver si subes cargas.</li>
        </ul>
      </section>

      <div className="cta-row">
        <Link to={trackerDemoLink(trackerScope, "")} className="button-link ghost">
          Volver al panel
        </Link>
        <Link to={trackerDemoLink(trackerScope, "log")} className="button-link secondary">
          Registrar semana
        </Link>
      </div>
    </div>
  );
}
