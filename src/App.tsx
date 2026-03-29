import { useCallback, useEffect, useMemo, useState } from "react";
import { analyzeBearMode } from "./lib/bearMode";
import {
  getDb,
  insertWeek,
  loadAllWeeks,
  loadSettings,
  nextWeekIndex,
  persistDb,
  saveSettings,
  updateTargetsFromAnalysis,
  type SettingsRow,
  type WeekRow,
} from "./lib/db";

function parseNum(s: string, fallback = 0): number {
  const t = s.replace(",", ".").trim();
  const n = Number(t);
  return Number.isFinite(n) ? n : fallback;
}

export default function App() {
  const [ready, setReady] = useState(false);
  const [weeks, setWeeks] = useState<Awaited<ReturnType<typeof loadAllWeeks>>>([]);
  const [settings, setSettings] = useState<SettingsRow | null>(null);

  const [programStart, setProgramStart] = useState("");
  const [peso, setPeso] = useState("");
  const [sueno, setSueno] = useState("");
  const [sent, setSent] = useState("");
  const [banca, setBanca] = useState("");
  const [pm, setPm] = useState("");
  const [cintura, setCintura] = useState("");
  const [brazo, setBrazo] = useState("");
  const [pecho, setPecho] = useState("");
  const [cardio, setCardio] = useState("");
  const [notas, setNotas] = useState("");
  const [falloSent, setFalloSent] = useState(false);
  const [falloBanca, setFalloBanca] = useState(false);
  const [falloPm, setFalloPm] = useState(false);
  const [weekEnding, setWeekEnding] = useState(() =>
    new Date().toISOString().slice(0, 10)
  );

  const refresh = useCallback(async () => {
    const db = await getDb();
    setWeeks(loadAllWeeks(db));
    const s = loadSettings(db);
    setSettings(s);
    setProgramStart(s.program_start_iso.slice(0, 10));
    setReady(true);
  }, []);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const analysis = useMemo(() => {
    if (!settings || weeks.length === 0) return null;
    return analyzeBearMode(weeks, settings, { applyAdjustments: false });
  }, [weeks, settings]);

  const livePreview = useMemo(() => {
    if (!settings) return null;
    if (!peso || !sueno) return null;
    const wk = parseNum(peso);
    const fakeWeek: WeekRow = {
      id: -1,
      week_index: nextWeekIndexSync(weeks),
      week_ending_iso: weekEnding,
      peso: wk,
      sueno_media: parseNum(sueno),
      sentadilla: parseNum(sent),
      banca: parseNum(banca),
      pm: parseNum(pm),
      cintura: parseNum(cintura),
      brazo: parseNum(brazo),
      pecho: parseNum(pecho),
      cardio_min: Math.round(parseNum(cardio)),
      notas: notas || null,
      fallo_sent: falloSent ? 1 : 0,
      fallo_banca: falloBanca ? 1 : 0,
      fallo_pm: falloPm ? 1 : 0,
    };
    const merged = [...weeks, fakeWeek];
    return analyzeBearMode(merged, settings, { applyAdjustments: false });
  }, [
    settings,
    weeks,
    peso,
    sueno,
    sent,
    banca,
    pm,
    cintura,
    brazo,
    pecho,
    cardio,
    notas,
    weekEnding,
    falloSent,
    falloBanca,
    falloPm,
  ]);

  function nextWeekIndexSync(w: typeof weeks): number {
    if (w.length === 0) return 1;
    return Math.max(...w.map((x) => x.week_index)) + 1;
  }

  async function handleSaveWeek(e: React.FormEvent) {
    e.preventDefault();
    const db = await getDb();
    const s = loadSettings(db);
    saveSettings(db, { ...s, program_start_iso: programStart });

    const idx = nextWeekIndex(db);
    insertWeek(db, {
      week_index: idx,
      week_ending_iso: weekEnding,
      peso: parseNum(peso),
      sueno_media: parseNum(sueno),
      sentadilla: parseNum(sent),
      banca: parseNum(banca),
      pm: parseNum(pm),
      cintura: parseNum(cintura),
      brazo: parseNum(brazo),
      pecho: parseNum(pecho),
      cardio_min: Math.round(parseNum(cardio)),
      notas: notas || null,
      fallo_sent: falloSent ? 1 : 0,
      fallo_banca: falloBanca ? 1 : 0,
      fallo_pm: falloPm ? 1 : 0,
    });

    const updatedWeeks = loadAllWeeks(db);
    const nextSettings = loadSettings(db);
    const next = analyzeBearMode(updatedWeeks, nextSettings, { applyAdjustments: true });
    updateTargetsFromAnalysis(
      db,
      next.suggestedTargets.kcal,
      next.suggestedTargets.protein_g,
      next.suggestedTargets.fat_g,
      next.suggestedTargets.carb_g
    );
    persistDb(db);
    await refresh();
    setPeso("");
    setSueno("");
    setSent("");
    setBanca("");
    setPm("");
    setCintura("");
    setBrazo("");
    setPecho("");
    setCardio("");
    setNotas("");
    setFalloSent(false);
    setFalloBanca(false);
    setFalloPm(false);
  }

  const display = livePreview ?? analysis;

  return (
    <>
      <h1>Bear-Mode Tracker</h1>
      <p className="muted">
        Entrada semanal (domingo). Datos en SQLite del navegador (localStorage).
      </p>

      <h2>Programa</h2>
      <div className="grid grid-2">
        <div>
          <label htmlFor="start">Inicio programa</label>
          <input
            id="start"
            type="date"
            value={programStart}
            onChange={(e) => setProgramStart(e.target.value)}
          />
        </div>
        <div>
          <label htmlFor="weekend">Fin de semana (registro)</label>
          <input
            id="weekend"
            type="date"
            value={weekEnding}
            onChange={(e) => setWeekEnding(e.target.value)}
          />
        </div>
      </div>

      <h2>Nueva semana</h2>
      <form onSubmit={handleSaveWeek} className="grid">
        <div className="grid grid-2">
          <div>
            <label>PESO (kg)</label>
            <input value={peso} onChange={(e) => setPeso(e.target.value)} required />
          </div>
          <div>
            <label>SUEÑO_MEDIA (h)</label>
            <input value={sueno} onChange={(e) => setSueno(e.target.value)} required />
          </div>
          <div>
            <label>SENTADILLA 5×5 (kg)</label>
            <input value={sent} onChange={(e) => setSent(e.target.value)} required />
          </div>
          <div>
            <label>BANCA 5×5 (kg)</label>
            <input value={banca} onChange={(e) => setBanca(e.target.value)} required />
          </div>
          <div>
            <label>PESO MUERTO 1×5 (kg)</label>
            <input value={pm} onChange={(e) => setPm(e.target.value)} required />
          </div>
          <div>
            <label>CINTURA (cm)</label>
            <input value={cintura} onChange={(e) => setCintura(e.target.value)} required />
          </div>
          <div>
            <label>BRAZO_FLEX (cm)</label>
            <input value={brazo} onChange={(e) => setBrazo(e.target.value)} required />
          </div>
          <div>
            <label>PECHO (cm)</label>
            <input value={pecho} onChange={(e) => setPecho(e.target.value)} required />
          </div>
          <div>
            <label>CARDIO_MIN</label>
            <input value={cardio} onChange={(e) => setCardio(e.target.value)} required />
          </div>
        </div>
        <div>
          <label>NOTAS</label>
          <textarea value={notas} onChange={(e) => setNotas(e.target.value)} />
        </div>
        <div className="grid grid-2">
          <label style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
            <input
              type="checkbox"
              checked={falloSent}
              onChange={(e) => setFalloSent(e.target.checked)}
            />
            Fallo sentadilla (esta semana)
          </label>
          <label style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
            <input
              type="checkbox"
              checked={falloBanca}
              onChange={(e) => setFalloBanca(e.target.checked)}
            />
            Fallo banca
          </label>
          <label style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
            <input
              type="checkbox"
              checked={falloPm}
              onChange={(e) => setFalloPm(e.target.checked)}
            />
            Fallo peso muerto
          </label>
        </div>
        <button type="submit" disabled={!ready}>
          Guardar semana y actualizar macros
        </button>
      </form>

      {settings && (
        <p className="muted" style={{ marginTop: "1rem" }}>
          Objetivos actuales: {settings.base_kcal} kcal · P {settings.protein_g} · G{" "}
          {settings.fat_g} · C {settings.carb_g}
        </p>
      )}

      {display && ready && (
        <section>
          <h2>1. Resumen semanal</h2>
          <div className="panel out">{display.summaryLines.join("\n")}</div>

          <h2>2. Gráfica peso (últimas 8 semanas)</h2>
          <pre className="chart">{display.weightChart}</pre>

          <h2>3. Gráfica fuerza (3 ejes)</h2>
          <pre className="chart">{display.strengthChart}</pre>

          <h2>4. Delta velocidad ganancia vs meta</h2>
          <div className="panel out">{display.deltaLine}</div>

          <h2>5. NUEVAS kcal y macros (vista / tras guardar se aplican)</h2>
          <div className="panel out">{display.kcalLine}</div>

          <h2>6. Alertas (0–3)</h2>
          <div className="panel out">
            {display.alerts.length === 0
              ? "0"
              : display.alerts.map((a, i) => (
                  <div
                    key={i}
                    className={
                      a.level === "roja"
                        ? "alert-red"
                        : a.level === "amarilla"
                          ? "alert-yellow"
                          : ""
                    }
                  >
                    [{a.level.toUpperCase()}] {a.text} → {a.action}
                  </div>
                ))}
          </div>

          <h2>7. Orden del coach</h2>
          <div className="panel out">{display.coachOrder}</div>
        </section>
      )}
    </>
  );
}
