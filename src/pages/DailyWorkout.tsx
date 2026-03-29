import { useCallback, useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { trackerDemoLink } from "../lib/demoMode";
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

function formatShortDate(d: Date): string {
  return d.toLocaleDateString("es-ES", {
    weekday: "short",
    day: "numeric",
    month: "short",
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

const REST_PRESETS_SEC = [180, 240, 300] as const;

function formatMmSs(totalSec: number): string {
  const m = Math.floor(totalSec / 60);
  const s = totalSec % 60;
  return `${m}:${String(s).padStart(2, "0")}`;
}

function signalRestComplete(): void {
  try {
    if (typeof navigator !== "undefined" && navigator.vibrate) {
      navigator.vibrate([100, 60, 100]);
    }
  } catch {
    /* ignore */
  }
  try {
    const ctx = new AudioContext();
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = "sine";
    o.frequency.value = 880;
    o.connect(g);
    g.connect(ctx.destination);
    g.gain.setValueAtTime(0.06, ctx.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.25);
    o.start(ctx.currentTime);
    o.stop(ctx.currentTime + 0.25);
    window.setTimeout(() => {
      void ctx.close();
    }, 400);
  } catch {
    /* ignore */
  }
}

function RestTimer() {
  const [durationSec, setDurationSec] = useState(180);
  const [remainingSec, setRemainingSec] = useState<number | null>(null);
  const [running, setRunning] = useState(false);

  useEffect(() => {
    if (!running) return;
    const id = window.setInterval(() => {
      setRemainingSec((prev) => {
        if (prev === null || prev <= 0) return prev;
        const next = prev - 1;
        if (next === 0) {
          setRunning(false);
          signalRestComplete();
        }
        return next;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [running]);

  const idle = remainingSec === null;
  const done = remainingSec === 0 && !running;
  const displaySec = remainingSec === null ? durationSec : remainingSec;

  return (
    <section className="card rest-timer-card" aria-label="Temporizador de descanso">
      <h2 className="section-heading">Descanso entre series</h2>
      <p className="muted flat" style={{ fontSize: "0.88rem" }}>
        3–5 min en 5×5. Elige tiempo e inicia al terminar una serie.
      </p>
      <div className="rest-timer-display" aria-live="polite">
        {done ? "¡Listo!" : formatMmSs(Math.max(0, displaySec))}
      </div>
      <div className="rest-timer-presets">
        {REST_PRESETS_SEC.map((sec) => (
          <button
            key={sec}
            type="button"
            className="button-link secondary rest-timer-preset"
            disabled={running}
            onClick={() => {
              setDurationSec(sec);
              if (!running && remainingSec !== null) {
                setRemainingSec(sec);
              }
            }}
          >
            {sec / 60} min
          </button>
        ))}
      </div>
      <div className="rest-timer-actions cta-row" style={{ marginTop: "0.5rem" }}>
        {idle ? (
          <button
            type="button"
            className="button-link"
            onClick={() => {
              setRemainingSec(durationSec);
              setRunning(true);
            }}
          >
            Iniciar
          </button>
        ) : done ? (
          <button
            type="button"
            className="button-link"
            onClick={() => {
              setRemainingSec(null);
              setRunning(false);
            }}
          >
            Nuevo descanso
          </button>
        ) : (
          <>
            <button
              type="button"
              className="button-link"
              onClick={() => setRunning((r) => !r)}
            >
              {running ? "Pausa" : "Continuar"}
            </button>
            <button
              type="button"
              className="button-link secondary"
              onClick={() => {
                setRemainingSec(null);
                setRunning(false);
              }}
            >
              Reiniciar
            </button>
          </>
        )}
      </div>
    </section>
  );
}

export default function DailyWorkout() {
  const { storageKey, trackerScope, ready, weeks, refresh } = useAppData();
  const analysis = useBearAnalysis(false);
  const [selectedDateIso, setSelectedDateIso] = useState(() => todayIsoLocal());

  const workoutDate = useMemo(() => {
    const parts = selectedDateIso.split("-").map(Number);
    const y = parts[0];
    const m = parts[1];
    const d = parts[2];
    if (!y || !m || !d) return new Date();
    return new Date(y, m - 1, d, 12, 0, 0, 0);
  }, [selectedDateIso]);

  const todayIso = todayIsoLocal(new Date());
  const isSelectedToday = selectedDateIso === todayIso;
  const dowSession = sessionForWeekday(workoutDate.getDay());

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
    const db = await getDb(storageKey);
    const log = loadDailyWorkoutLog(db, selectedDateIso);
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
  }, [sessionPlan, dowSession, selectedDateIso, storageKey]);

  useEffect(() => {
    void loadForm();
  }, [loadForm]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!dowSession || !sessionPlan) return;
    setSaveStatus("idle");
    try {
      const row: DailyWorkoutLogRow = {
        date_iso: selectedDateIso,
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
      const db = await getDb(storageKey);
      upsertDailyWorkoutLog(db, row);
      persistDb(db, storageKey);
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
          <Link to={trackerDemoLink(trackerScope, "log")}>Ir al registro semanal</Link>.
        </p>
      </div>
    );
  }

  if (!dowSession || !sessionPlan) {
    const slot = nextTrainingSlot(workoutDate);
    return (
      <div className="page-next">
        <h1 className="page-title">Entreno diario</h1>
        <section className="card daily-date-card">
          <label className="daily-date-label" htmlFor="daily-workout-date">
            Fecha del entreno
          </label>
          <input
            id="daily-workout-date"
            className="daily-date-input"
            type="date"
            value={selectedDateIso}
            max={todayIso}
            onChange={(e) => setSelectedDateIso(e.target.value)}
          />
          {!isSelectedToday ? (
            <p className="muted flat" style={{ fontSize: "0.88rem", margin: "0.5rem 0 0" }}>
              Estás anotando un entreno que olvidaste registrar. Elige un lunes, miércoles o viernes.
            </p>
          ) : null}
        </section>
        <p className="muted intro">
          {isSelectedToday ? (
            <>
              Hoy no es día de gimnasio en el calendario <strong>lun · mié · vie</strong>. Descansa o
              movilidad suave.
            </>
          ) : (
            <>
              El <strong>{formatLongDate(workoutDate)}</strong> no es día de gimnasio (
              <strong>lun · mié · vie</strong>). Cambia la fecha si quieres registrar un entreno
              pasado.
            </>
          )}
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
            <Link to={trackerDemoLink(trackerScope, "workout")}>Próximo entreno</Link>.
          </p>
        </section>
      </div>
    );
  }

  const sleepAlert = mergedLast!.sueno_media < 6.5;

  return (
    <div className="page-next">
      <h1 className="page-title">Entreno diario</h1>
      <section className="card daily-date-card">
        <label className="daily-date-label" htmlFor="daily-workout-date">
          Fecha del entreno
        </label>
        <input
          id="daily-workout-date"
          className="daily-date-input"
          type="date"
          value={selectedDateIso}
          max={todayIso}
          onChange={(e) => setSelectedDateIso(e.target.value)}
        />
        {!isSelectedToday ? (
          <p className="muted flat" style={{ fontSize: "0.88rem", margin: "0.5rem 0 0" }}>
            Registrando un día pasado — se guardará con esa fecha.
          </p>
        ) : null}
      </section>
      <p className="muted intro">
        Plan de <strong>{formatLongDate(workoutDate)}</strong>: misma lógica que el calendario A · B
        · C. Anota los kilos que usaste en la barra al terminar.
      </p>

      <section className="card session-card">
        <p className="session-when">
          {isSelectedToday ? (
            <span className="pill pill-today">Hoy</span>
          ) : (
            <span className="pill pill-past-day">{formatShortDate(workoutDate)}</span>
          )}{" "}
          · sesión {dowSession}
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

      <RestTimer />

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
              {isSelectedToday ? "Guardar registro del día" : "Guardar registro de esta fecha"}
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
        <Link to={trackerDemoLink(trackerScope, "workout")} className="button-link ghost">
          Próximo entreno
        </Link>
        <Link to={trackerDemoLink(trackerScope, "")} className="button-link secondary">
          Panel
        </Link>
      </div>
    </div>
  );
}
