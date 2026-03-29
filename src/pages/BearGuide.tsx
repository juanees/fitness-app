import { Link } from "react-router-dom";
import { trackerDemoLink } from "../lib/demoMode";
import { targetWeeklyGainKg, weeksSinceProgramStart } from "../lib/bearMode";
import { useAppData } from "../context/AppDataContext";

export default function BearGuide() {
  const { ready, settings, trackerScope } = useAppData();

  if (!ready || !settings) {
    return <p className="muted">Cargando…</p>;
  }

  const w = weeksSinceProgramStart(settings.program_start_iso);
  const meta = targetWeeklyGainKg(settings.program_start_iso);
  const inBulkWindow = w < 13;

  const checklist = [
    { ok: inBulkWindow, text: "Estás en la ventana de ganancia rápida (≈ primeras 13 semanas)." },
    { ok: settings.base_kcal > 0, text: "Tienes un objetivo calórico definido en la app." },
    { ok: true, text: "Entrenas 3 días/semana (lun · mié · vie) con progresión lineal." },
    { ok: true, text: "Cada domingo registras peso, sueño, medidas y PRs de la semana." },
    { ok: true, text: "Cardio semanal ≤ 120 min si quieres priorizar masa (regla del tracker)." },
    { ok: true, text: "Sueño medio ≥ 6,5 h; si no, el tracker marca alerta roja." },
  ];

  return (
    <div className="page-bear">
      <h1 className="page-title">Camino a Bear Mode</h1>
      <p className="muted intro">
        Bear Mode no es un slogan: es <strong>superávit acotado</strong>,{" "}
        <strong>fuerza que sube</strong> y <strong>datos cada semana</strong>. Esta pantalla
        resume la ruta y lo que la app mide por ti.
      </p>

      <section className="panel section-block">
        <h2 className="section-heading">Tu situación ahora</h2>
        <ul className="stat-lines">
          <li>
            Semanas desde el inicio del programa: <strong>{w}</strong>
          </li>
          <li>
            Objetivo de ganancia de peso / semana (regla del coach):{" "}
            <strong>+{meta.toFixed(1).replace(".", ",")} kg</strong>
          </li>
          <li>
            Macros de trabajo:{" "}
            <strong>
              {settings.base_kcal} kcal · P {settings.protein_g} · G {settings.fat_g} · C{" "}
              {settings.carb_g}
            </strong>
          </li>
        </ul>
      </section>

      <section className="panel section-block">
        <h2 className="section-heading">Las 3 fases en una frase</h2>
        <ol className="phases-list">
          <li>
            <strong>Fase 1 — empuje (≈ meses 1–3):</strong> +0,5 kg/semana de objetivo, tres
            entrenos fuertes, domingo con registro. Prioridad: técnica y kilos en barra.
          </li>
          <li>
            <strong>Fase 2 — densidad:</strong> después de ~13 semanas el objetivo baja a +0,3
            kg/semana; afinas volumen y evitas subir cintura de más.
          </li>
          <li>
            <strong>Fase 3 — ajuste fino:</strong> el panel y las alertas te dicen si suben kcal,
            bajan grasa o haces deload; tú ejecutas.
          </li>
        </ol>
      </section>

      <section className="panel section-block">
        <h2 className="section-heading">Checklist Bear</h2>
        <ul className="bear-checklist">
          {checklist.map((c, i) => (
            <li key={i} className={c.ok ? "done" : ""}>
              <span className="check-icon" aria-hidden>
                {c.ok ? "✓" : "○"}
              </span>
              {c.text}
            </li>
          ))}
        </ul>
      </section>

      <section className="panel section-block muted-block">
        <h2 className="section-heading">Reglas que el tracker aplica solas</h2>
        <ul className="rules-list">
          <li>Dos semanas con ganancia &lt; 0,2 kg → +200 kcal y +50 g carbos.</li>
          <li>Mucho peso + cintura que dispara → –200 kcal y –25 g grasa.</li>
          <li>Mismo ejercicio en fallo dos semanas → deload 10 % en ese movimiento.</li>
          <li>Cardio &gt; 120 min/semana → –100 kcal.</li>
        </ul>
      </section>

      <div className="cta-row">
        <Link to={trackerDemoLink(trackerScope, "log")} className="button-link">
          Registrar semana
        </Link>
        <Link to={trackerDemoLink(trackerScope, "workout")} className="button-link secondary">
          Ver entreno de hoy
        </Link>
      </div>
    </div>
  );
}
