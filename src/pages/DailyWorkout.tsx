import { useCallback, useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { demoLink } from "../lib/demoMode";
import { useAppData, useBearAnalysis } from "../context/AppDataContext";
import {
  buildSessionBlocks,
  nextTrainingSlot,
  sessionForWeekday,
  type LiftBlock,
} from "../lib/nextWorkout";
import {
  getDb,
  loadDailyWorkoutLog,
  persistDb,
  upsertDailyWorkoutLog,
  type DailyWorkoutLogRow,
} from "../lib/db";

function todayIsoLocal(d = new Date()): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

function formatLongDate(d: Date): string {
  return d.toLocaleDateString("es-ES", {
    weekday: "long",
    day: "numeric",
    month: "long",
  });
}

function parseOptNum(s: string): number | null {
  const t = s.replace(",", ".").trim();
  if (t === "") return null;
  const n = Number(t);
  return Number.isFinite(n) ? n : null;
}

function liftField(name: string): "sentadilla" | "banca" | "pm" | null {
  if (name === "Sentadilla") return "sentadilla";
  if (name === "Banca") return "banca";
  if (name === "Peso muerto") return "pm";
  return null;
}

function formatKgInput(n: number): string {
  return n.toFixed(1).replace(".", ",");
}

export default function DailyWorkout() {
  const { ready, weeks, refresh } = useAppData();
  const analysis = useBearAnalysis(false);
  const today = useMemo(() => new Date(), []);
  const todayIso = todayIsoLocal(today);
  const dowSession = sessionForWeekday(today.getDay());

  const mergedLast = analysis?.mergedLastWeek ?? null;
  const sessionPlan = useMemo(() => {
    if (!mergedLast || !analysis || !dowSession) return null;
    return buildSessionBlocks(dowSession, mergedLast, analysis.deload);
  }, [mergedLast, analysis, dowSession]);

  const [weights, setWeights] = useState<Record<"sentadilla" | "banca" | "pm", string>>({
    sentadilla: "",
    banca: "",
    pm: "",
  });
  const [notas, setNotas] = useState("");
  const [saveStatus, setSaveStatus] = useState<"idle" | "saved" | "error">("idle");

  const loadForm = useCallback(async () => {
    if (!sessionPlan || !dowSession) return;
    const db = await getDb();
    const log = loadDailyWorkoutLog(db, todayIso);
    const next: Record<"sentadilla" | "banca" | "pm", string> = {
      sentadilla: "",
      banca: "",
      pm: "",
    };
    for (const b of sessionPlan.blocks) {
      const k = liftField(b.name);
      if (!k) continue;
      const saved = log ? log[k] : null;
      next[k] = saved != null ? formatKgInput(saved) : formatKgInput(b.kg);
    }
    setWeights(next);
    setNotas(log?.notas ?? "");
    setSaveStatus("idle");
  }, [sessionPlan, dowSession, todayIso]);

  useEffect(() => {
    void loadForm();
  }, [loadForm]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!dowSession || !sessionPlan) return;
    setSaveStatus("idle");
    try {
      const row: DailyWorkoutLogRow = {
        date_iso: todayIso,
        session: dowSession,
        sentadilla: null,
        banca: null,
        pm: null,
        notas: notas.trim() || null,
      };
      for (const b of sessionPlan.blocks) {
        const k = liftField(b.name);
        if (!k) continue;
        row[k] = parseOptNum(weights[k] ?? "");
      }
      const db = await getDb();
      upsertDailyWorkoutLog(db, row);
      persistDb(db);
      await refresh();
      setSaveStatus("saved");
    } catch {
      setSaveStatus("error");
    }
  };

  if (!ready) {
    return <p className="muted">Cargando…</p>;
  }

  if (weeks.length === 0 || !analysis) {
    return (
      <div className="page-next">
        <h1 className="page-title">Entreno diario</h1>
        <p className="muted">
          Necesitas al menos una semana registrada con pesos base.{" "}
          <Link to={demoLink("/log")}>Ir al registro semanal</Link>.
        </p>
      </div>
    );
  }

  if (!dowSession || !sessionPlan) {
    const slot = nextTrainingSlot(today);
    return (
      <div className="page-next">
        <h1 className="page-title">Entreno diario</h1>
        <p className="muted intro">
          Hoy no es día de gimnasio en el calendario <strong>lun · mié · vie</strong>. Descansa o
          movilidad suave.
        </p>
        <section className="card session-card">
          <p className="session-when">
            Próximo entreno: <strong>{formatLongDate(slot.date)}</strong>
            {slot.isToday ? (
              <>
                {" "}
                <span className="pill pill-today">Hoy</span>
              </>
            ) : null}
          </p>
          <p className="muted" style={{ margin: 0 }}>
            Puedes ver cargas previstas en{" "}
            <Link to={demoLink("/workout")}>Próximo entreno</Link>.
          </p>
        </section>
      </div>
    );
  }

  const sleepAlert = mergedLast!.sueno_media < 6.5;

  return (
    <div className="page-next">
      <h1 className="page-title">Entreno diario</h1>
      <p className="muted intro">
        Plan de <strong>{formatLongDate(today)}</strong>: misma lógica que el calendario A · B · C.
        Anota los kilos que usaste en la barra al terminar.
      </p>

      <section className="card session-card">
        <p className="session-when">
          <span className="pill pill-today">Hoy</span> · sesión {dowSession}
        </p>
        <h2 className="session-title">{sessionPlan.title}</h2>
        <ol className="lift-list">
          {sessionPlan.blocks.map((b: LiftBlock) => (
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
          <strong>Alerta sueño:</strong> la última semana &lt; 6,5 h media. No persigas PRs.
        </section>
      )}

      <section className="card daily-log-card">
        <h2 className="section-heading">Registro de cargas</h2>
        <p className="muted flat" style={{ fontSize: "0.88rem" }}>
          Objetivo de trabajo arriba; aquí guardas lo que hiciste (kg en barra). Usa coma o punto.
        </p>
        <form className="daily-log-form" onSubmit={handleSave}>
          {sessionPlan.blocks.map((b) => {
            const k = liftField(b.name);
            if (!k) return null;
            return (
              <div className="daily-log-row" key={b.name}>
                <label htmlFor={`w-${k}`}>
                  {b.name} · {b.scheme} — kg hechos
                </label>
                <input
                  id={`w-${k}`}
                  type="text"
                  inputMode="decimal"
                  autoComplete="off"
                  value={weights[k]}
                  onChange={(ev) =>
                    setWeights((prev) => ({ ...prev, [k]: ev.target.value }))
                  }
                />
                <span className="daily-log-hint">
                  Objetivo: {b.kg.toFixed(1).replace(".", ",")} kg
                </span>
              </div>
            );
          })}
          <div className="daily-log-row">
            <label htmlFor="daily-notas">Notas (opcional)</label>
            <textarea
              id="daily-notas"
              rows={2}
              value={notas}
              onChange={(ev) => setNotas(ev.target.value)}
              placeholder="Sensaciones, series incompletas, etc."
            />
          </div>
          <div className="cta-row" style={{ marginTop: "0.5rem" }}>
            <button type="submit" className="button-link">
              Guardar registro del día
            </button>
          </div>
          {saveStatus === "saved" && (
            <p className="daily-save-ok" role="status">
              Guardado en este dispositivo.
            </p>
          )}
          {saveStatus === "error" && (
            <p className="daily-save-err" role="alert">
              No se pudo guardar. Inténtalo de nuevo.
            </p>
          )}
        </form>
      </section>

      <div className="cta-row">
        <Link to={demoLink("/workout")} className="button-link ghost">
          Próximo entreno
        </Link>
        <Link to={demoLink("/")} className="button-link secondary">
          Panel
        </Link>
      </div>
    </div>
  );
}
