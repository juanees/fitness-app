import { useCallback, useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { trackerDemoLink } from "../lib/demoMode";
import { BearChartsPanel } from "../components/FitnessCharts";
import { analyzeBearMode } from "../lib/bearMode";
import { useAppData } from "../context/AppDataContext";
import {
  getDb,
  insertWeek,
  loadAllDailyWorkoutLogs,
  loadAllWeeks,
  loadSettings,
  nextWeekIndex,
  persistDb,
  saveSettings,
  updateTargetsFromAnalysis,
  type WeekRow,
} from "../lib/db";

function parseNum(s: string, fallback = 0): number {
  const t = s.replace(",", ".").trim();
  const n = Number(t);
  return Number.isFinite(n) ? n : fallback;
}

function parseOptNum(s: string): number | null {
  const t = s.replace(",", ".").trim();
  if (t === "") return null;
  const n = Number(t);
  return Number.isFinite(n) ? n : null;
}

function nextWeekIndexSync(w: WeekRow[]): number {
  if (w.length === 0) return 1;
  return Math.max(...w.map((x) => x.week_index)) + 1;
}

function isoDateDaysAgo(days: number): string {
  const d = new Date();
  d.setDate(d.getDate() - days);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

export default function LogWeek() {
  const { ready, weeks, settings, refresh, dailyWorkoutLogs, storageKey, trackerScope } =
    useAppData();

  const [programStart, setProgramStart] = useState(() => isoDateDaysAgo(7));
  const [peso, setPeso] = useState("");
  const [sueno, setSueno] = useState("");
  const [sent, setSent] = useState("");
  const [banca, setBanca] = useState("");
  const [pm, setPm] = useState("");
  const [cintura, setCintura] = useState("");
  const [brazo, setBrazo] = useState("");
  const [pecho, setPecho] = useState("");
  const [cardio, setCardio] = useState("");
  const [bioGrasa, setBioGrasa] = useState("");
  const [bioMusculo, setBioMusculo] = useState("");
  const [bioAgua, setBioAgua] = useState("");
  const [bioHueso, setBioHueso] = useState("");
  const [bioVisceral, setBioVisceral] = useState("");
  const [bioTmb, setBioTmb] = useState("");
  const [bioEdadMet, setBioEdadMet] = useState("");
  const [notas, setNotas] = useState("");
  const [falloSent, setFalloSent] = useState(false);
  const [falloBanca, setFalloBanca] = useState(false);
  const [falloPm, setFalloPm] = useState(false);
  const [weekEnding, setWeekEnding] = useState(() =>
    new Date().toISOString().slice(0, 10)
  );

  useEffect(() => {
    if (settings) {
      setProgramStart(settings.program_start_iso.slice(0, 10));
    }
  }, [settings]);

  const analysis = useMemo(() => {
    if (!settings || weeks.length === 0) return null;
    return analyzeBearMode(weeks, settings, {
      applyAdjustments: false,
      dailyWorkoutLogs,
      variant: trackerScope,
    });
  }, [weeks, settings, dailyWorkoutLogs, trackerScope]);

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
      bio_grasa_pct: parseOptNum(bioGrasa),
      bio_musculo_kg: parseOptNum(bioMusculo),
      bio_agua_pct: parseOptNum(bioAgua),
      bio_hueso_kg: parseOptNum(bioHueso),
      bio_grasa_visceral: parseOptNum(bioVisceral),
      bio_tmb_kcal: parseOptNum(bioTmb),
      bio_edad_metabolica: parseOptNum(bioEdadMet),
    };
    const merged = [...weeks, fakeWeek];
    return analyzeBearMode(merged, settings, { applyAdjustments: false, variant: trackerScope });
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
    trackerScope,
    weekEnding,
    falloSent,
    falloBanca,
    falloPm,
    bioGrasa,
    bioMusculo,
    bioAgua,
    bioHueso,
    bioVisceral,
    bioTmb,
    bioEdadMet,
  ]);

  const display = livePreview ?? analysis;

  const handleSaveWeek = useCallback(
    async (e: React.FormEvent) => {
      e.preventDefault();
      const db = await getDb(storageKey);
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
        bio_grasa_pct: parseOptNum(bioGrasa),
        bio_musculo_kg: parseOptNum(bioMusculo),
        bio_agua_pct: parseOptNum(bioAgua),
        bio_hueso_kg: parseOptNum(bioHueso),
        bio_grasa_visceral: parseOptNum(bioVisceral),
        bio_tmb_kcal: parseOptNum(bioTmb),
        bio_edad_metabolica: parseOptNum(bioEdadMet),
      });

      const updatedWeeks = loadAllWeeks(db);
      const nextSettings = loadSettings(db);
      const dailyLogs = loadAllDailyWorkoutLogs(db);
      const next = analyzeBearMode(updatedWeeks, nextSettings, {
        applyAdjustments: true,
        dailyWorkoutLogs: dailyLogs,
        variant: trackerScope,
      });
      updateTargetsFromAnalysis(
        db,
        next.suggestedTargets.kcal,
        next.suggestedTargets.protein_g,
        next.suggestedTargets.fat_g,
        next.suggestedTargets.carb_g
      );
      persistDb(db, storageKey);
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
      setBioGrasa("");
      setBioMusculo("");
      setBioAgua("");
      setBioHueso("");
      setBioVisceral("");
      setBioTmb("");
      setBioEdadMet("");
    },
    [
      programStart,
      weekEnding,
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
      falloSent,
      falloBanca,
      falloPm,
      bioGrasa,
      bioMusculo,
      bioAgua,
      bioHueso,
      bioVisceral,
      bioTmb,
      bioEdadMet,
      refresh,
      storageKey,
      trackerScope,
    ]
  );

  if (!ready || !settings) {
    return <p className="muted">Cargando…</p>;
  }

  return (
    <div className="page-log">
      <h1 className="page-title">Registro semanal</h1>
      <p className="muted intro">
        Entrada tipo domingo. Los datos viven en SQLite del navegador (localStorage).{" "}
        <Link to={trackerDemoLink(trackerScope, "")}>Volver al panel</Link>.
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
      <form onSubmit={handleSaveWeek} className="week-form">
        <fieldset className="form-section">
          <legend className="form-section-title">Cuerpo y sueño</legend>
          <div className="form-grid">
            <div>
              <label htmlFor="wk-peso">Peso (kg)</label>
              <input
                id="wk-peso"
                inputMode="decimal"
                autoComplete="off"
                value={peso}
                onChange={(e) => setPeso(e.target.value)}
                required
              />
            </div>
            <div>
              <label htmlFor="wk-sueno">Sueño medio (h)</label>
              <input
                id="wk-sueno"
                inputMode="decimal"
                autoComplete="off"
                value={sueno}
                onChange={(e) => setSueno(e.target.value)}
                required
              />
            </div>
          </div>
        </fieldset>

        <fieldset className="form-section">
          <legend className="form-section-title">Báscula (bioimpedancia)</legend>
          <p className="muted form-section-hint">
            Opcional: copia lo que muestre tu báscula. Deja en blanco lo que no tengas.
          </p>
          <div className="form-grid form-grid--bio">
            <div>
              <label htmlFor="wk-bio-grasa">Grasa corporal (%)</label>
              <input
                id="wk-bio-grasa"
                inputMode="decimal"
                autoComplete="off"
                value={bioGrasa}
                onChange={(e) => setBioGrasa(e.target.value)}
              />
            </div>
            <div>
              <label htmlFor="wk-bio-musculo">Masa muscular (kg)</label>
              <input
                id="wk-bio-musculo"
                inputMode="decimal"
                autoComplete="off"
                value={bioMusculo}
                onChange={(e) => setBioMusculo(e.target.value)}
              />
            </div>
            <div>
              <label htmlFor="wk-bio-agua">Agua corporal (%)</label>
              <input
                id="wk-bio-agua"
                inputMode="decimal"
                autoComplete="off"
                value={bioAgua}
                onChange={(e) => setBioAgua(e.target.value)}
              />
            </div>
            <div>
              <label htmlFor="wk-bio-hueso">Masa ósea (kg)</label>
              <input
                id="wk-bio-hueso"
                inputMode="decimal"
                autoComplete="off"
                value={bioHueso}
                onChange={(e) => setBioHueso(e.target.value)}
              />
            </div>
            <div>
              <label htmlFor="wk-bio-visceral">Grasa visceral (índice)</label>
              <input
                id="wk-bio-visceral"
                inputMode="decimal"
                autoComplete="off"
                value={bioVisceral}
                onChange={(e) => setBioVisceral(e.target.value)}
              />
            </div>
            <div>
              <label htmlFor="wk-bio-tmb">TMB (kcal)</label>
              <input
                id="wk-bio-tmb"
                inputMode="numeric"
                autoComplete="off"
                value={bioTmb}
                onChange={(e) => setBioTmb(e.target.value)}
              />
            </div>
            <div>
              <label htmlFor="wk-bio-edad">Edad metabólica (años)</label>
              <input
                id="wk-bio-edad"
                inputMode="numeric"
                autoComplete="off"
                value={bioEdadMet}
                onChange={(e) => setBioEdadMet(e.target.value)}
              />
            </div>
          </div>
        </fieldset>

        <fieldset className="form-section">
          <legend className="form-section-title">Fuerza (kg en barra)</legend>
          <div className="form-grid form-grid--lifts">
            <div>
              <label htmlFor="wk-sent">Sentadilla 5×5</label>
              <input
                id="wk-sent"
                inputMode="decimal"
                autoComplete="off"
                value={sent}
                onChange={(e) => setSent(e.target.value)}
                required
              />
            </div>
            <div>
              <label htmlFor="wk-banca">Banca 5×5</label>
              <input
                id="wk-banca"
                inputMode="decimal"
                autoComplete="off"
                value={banca}
                onChange={(e) => setBanca(e.target.value)}
                required
              />
            </div>
            <div>
              <label htmlFor="wk-pm">Peso muerto 1×5</label>
              <input
                id="wk-pm"
                inputMode="decimal"
                autoComplete="off"
                value={pm}
                onChange={(e) => setPm(e.target.value)}
                required
              />
            </div>
          </div>
        </fieldset>

        <fieldset className="form-section">
          <legend className="form-section-title">Medidas y cardio</legend>
          <div className="form-grid">
            <div>
              <label htmlFor="wk-cintura">Cintura (cm)</label>
              <input
                id="wk-cintura"
                inputMode="decimal"
                autoComplete="off"
                value={cintura}
                onChange={(e) => setCintura(e.target.value)}
                required
              />
            </div>
            <div>
              <label htmlFor="wk-brazo">Brazo flex (cm)</label>
              <input
                id="wk-brazo"
                inputMode="decimal"
                autoComplete="off"
                value={brazo}
                onChange={(e) => setBrazo(e.target.value)}
                required
              />
            </div>
            <div>
              <label htmlFor="wk-pecho">Pecho (cm)</label>
              <input
                id="wk-pecho"
                inputMode="decimal"
                autoComplete="off"
                value={pecho}
                onChange={(e) => setPecho(e.target.value)}
                required
              />
            </div>
            <div>
              <label htmlFor="wk-cardio">Cardio (min)</label>
              <input
                id="wk-cardio"
                inputMode="numeric"
                autoComplete="off"
                value={cardio}
                onChange={(e) => setCardio(e.target.value)}
                required
              />
            </div>
          </div>
        </fieldset>

        <fieldset className="form-section">
          <legend className="form-section-title">Notas</legend>
          <textarea
            id="wk-notas"
            value={notas}
            onChange={(e) => setNotas(e.target.value)}
            placeholder="Opcional"
            aria-label="Notas de la semana"
          />
        </fieldset>

        <fieldset className="form-section">
          <legend className="form-section-title">Fallos en el último día de cada lift</legend>
          <div className="checkbox-list">
            <label className="checkbox-row">
              <input
                type="checkbox"
                checked={falloSent}
                onChange={(e) => setFalloSent(e.target.checked)}
              />
              <span className="checkbox-label-text">Fallo sentadilla (esta semana)</span>
            </label>
            <label className="checkbox-row">
              <input
                type="checkbox"
                checked={falloBanca}
                onChange={(e) => setFalloBanca(e.target.checked)}
              />
              <span className="checkbox-label-text">Fallo banca</span>
            </label>
            <label className="checkbox-row">
              <input
                type="checkbox"
                checked={falloPm}
                onChange={(e) => setFalloPm(e.target.checked)}
              />
              <span className="checkbox-label-text">Fallo peso muerto</span>
            </label>
          </div>
        </fieldset>

        <button type="submit" disabled={!ready}>
          Guardar semana y actualizar macros
        </button>
      </form>

      <p className="muted" style={{ marginTop: "1rem" }}>
        Objetivos actuales: {settings.base_kcal} kcal · P {settings.protein_g} · G{" "}
        {settings.fat_g} · C {settings.carb_g}
      </p>

      {display && ready && (
        <section className="log-analysis">
          <h2>1. Resumen semanal</h2>
          <div className="panel out">{display.summaryLines.join("\n")}</div>

          <h2>2. Gráficas (peso, fuerza, sueño, cardio, delta)</h2>
          <BearChartsPanel
            series={display.chartSeries}
            asciiFallback={{ weight: display.weightChart, strength: display.strengthChart }}
          />

          <h2>3. Delta velocidad ganancia vs meta</h2>
          <div className="panel out">{display.deltaLine}</div>

          <h2>4. NUEVAS kcal y macros (vista / tras guardar se aplican)</h2>
          <div className="panel out">{display.kcalLine}</div>

          <h2>5. Alertas (0–3)</h2>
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

          <h2>6. Orden del coach</h2>
          <div className="panel out">{display.coachOrder}</div>
        </section>
      )}
    </div>
  );
}
