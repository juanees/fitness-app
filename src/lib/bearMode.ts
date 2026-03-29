import type { DailyWorkoutLogRow, SettingsRow, WeekRow } from "./db";
import type { TrackerScope } from "./demoMode";
import { asciiStrengthBlock, asciiWeightChart } from "./charts";

export type Alert = {
  level: "roja" | "amarilla" | "info";
  text: string;
  action: string;
};

/** Last up to 8 weeks, aligned by `week_index` (for Recharts). */
export type BearChartSeries = {
  weight: { week: number; kg: number }[];
  strength: { week: number; sent: number; banca: number; pm: number }[];
  sleep: { week: number; h: number }[];
  cardio: { week: number; min: number }[];
  /** Delta vs previous week; empty if fewer than 2 weeks in window. */
  weeklyDeltaKg: { week: number; kg: number }[];
};

export function buildBearChartSeries(weeks: WeekRow[]): BearChartSeries {
  const w8 = weeks.slice(-8);
  const weight = w8.map((w) => ({ week: w.week_index, kg: w.peso }));
  const strength = w8.map((w) => ({
    week: w.week_index,
    sent: w.sentadilla,
    banca: w.banca,
    pm: w.pm,
  }));
  const sleep = w8.map((w) => ({ week: w.week_index, h: w.sueno_media }));
  const cardio = w8.map((w) => ({ week: w.week_index, min: w.cardio_min }));
  const weeklyDeltaKg: { week: number; kg: number }[] = [];
  for (let i = 1; i < w8.length; i++) {
    weeklyDeltaKg.push({
      week: w8[i]!.week_index,
      kg: w8[i]!.peso - w8[i - 1]!.peso,
    });
  }
  return { weight, strength, sleep, cardio, weeklyDeltaKg };
}

export type BearAnalysis = {
  summaryLines: string[];
  weightChart: string;
  strengthChart: string;
  chartSeries: BearChartSeries;
  deltaLine: string;
  kcalLine: string;
  alerts: Alert[];
  coachOrder: string;
  /** True when that lift needs a 10 % deload next session (2 failed weeks). */
  deload: { sent: boolean; banca: boolean; pm: boolean };
  /** Última fila semanal con sent/banca/pm fusionados con registros diarios (misma semana en DB). */
  mergedLastWeek: WeekRow | null;
  suggestedTargets: {
    kcal: number;
    protein_g: number;
    fat_g: number;
    carb_g: number;
  };
};

const WEEKS_BULK = 13;

function weeksSinceStart(programStartIso: string): number {
  const start = new Date(programStartIso + "T12:00:00");
  const now = new Date();
  const diff = (now.getTime() - start.getTime()) / (7 * 24 * 3600 * 1000);
  return Math.max(0, Math.floor(diff));
}

/** Whole weeks elapsed since program start (for Bear path / phases). */
export function weeksSinceProgramStart(programStartIso: string): number {
  return weeksSinceStart(programStartIso);
}

export function targetWeeklyGainKg(programStartIso: string): number {
  return weeksSinceStart(programStartIso) < WEEKS_BULK ? 0.5 : 0.3;
}

function lastNDeltas(weeks: WeekRow[], n: number): number[] {
  if (weeks.length < 2) return [];
  const deltas: number[] = [];
  for (let i = weeks.length - 1; i > 0 && deltas.length < n; i--) {
    deltas.push(weeks[i]!.peso - weeks[i - 1]!.peso);
  }
  return deltas;
}

/** Rolling average weekly gain over last `span` transitions (default 4). */
function avgWeeklyGain(weeks: WeekRow[], span = 4): number | null {
  if (weeks.length < 2) return null;
  const deltas: number[] = [];
  for (let i = 1; i < weeks.length; i++) {
    deltas.push(weeks[i]!.peso - weeks[i - 1]!.peso);
  }
  const slice = deltas.slice(-span);
  if (slice.length === 0) return null;
  return slice.reduce((a, b) => a + b, 0) / slice.length;
}

/**
 * Por cada movimiento, gana el valor con fecha más reciente: cierre semanal (`week_ending_iso`) vs cada registro diario con kg.
 */
export function mergeLastWeekStrengthWithDailyLogs(
  last: WeekRow,
  dailyLogs: DailyWorkoutLogRow[]
): WeekRow {
  if (dailyLogs.length === 0) return last;

  const pick = (lift: "sentadilla" | "banca" | "pm"): number => {
    const base = last[lift];
    const wDate = last.week_ending_iso ?? "";
    let bestVal = base;
    let bestDate = wDate;
    for (const d of dailyLogs) {
      const v = d[lift];
      if (v == null) continue;
      if (d.date_iso > bestDate) {
        bestDate = d.date_iso;
        bestVal = v;
      } else if (d.date_iso === bestDate) {
        bestVal = Math.max(bestVal, v);
      }
    }
    return bestVal;
  };

  return {
    ...last,
    sentadilla: pick("sentadilla"),
    banca: pick("banca"),
    pm: pick("pm"),
  };
}

export function analyzeBearMode(
  weeksIn: WeekRow[],
  settings: SettingsRow,
  opts?: {
    applyAdjustments?: boolean;
    dailyWorkoutLogs?: DailyWorkoutLogRow[];
    variant?: TrackerScope;
  }
): BearAnalysis {
  const apply = opts?.applyAdjustments !== false;
  const dailyLogs = opts?.dailyWorkoutLogs ?? [];
  const variant = opts?.variant ?? "bear";
  const weeks =
    weeksIn.length === 0
      ? weeksIn
      : [
          ...weeksIn.slice(0, -1),
          mergeLastWeekStrengthWithDailyLogs(weeksIn[weeksIn.length - 1]!, dailyLogs),
        ];

  const last = weeks[weeks.length - 1];
  const prev = weeks.length >= 2 ? weeks[weeks.length - 2] : null;
  const meta = targetWeeklyGainKg(settings.program_start_iso);
  const avg = avgWeeklyGain(weeks, 4);

  const pesos8 = weeks.slice(-8).map((w) => w.peso);
  const weightChart = asciiWeightChart(pesos8);
  const chartSeries = buildBearChartSeries(weeks);

  const take4 = <T,>(arr: T[]) => (arr.length <= 4 ? arr : arr.slice(-4));
  const s4 = take4(weeks.map((w) => w.sentadilla));
  const b4 = take4(weeks.map((w) => w.banca));
  const p4 = take4(weeks.map((w) => w.pm));
  const strengthChart = asciiStrengthBlock(s4, b4, p4);

  let kcal = settings.base_kcal;
  let p = settings.protein_g;
  let g = settings.fat_g;
  let c = settings.carb_g;

  const alerts: Alert[] = [];

  if (last && last.sueno_media < 6.5) {
    alerts.push({
      level: "roja",
      text: `Sueño medio ${last.sueno_media.toFixed(1).replace(".", ",")} h (< 6,5 h).`,
      action: "Suspende PRs y prioriza dormir 7–8 h antes de subir cargas.",
    });
  }

  if (last && last.cardio_min > 120) {
    alerts.push({
      level: "amarilla",
      text: `Cardio ${last.cardio_min} min/semana (> 120).`,
      action: "Quita 100 kcal del objetivo diario esta semana.",
    });
    if (apply) kcal -= 100;
  }

  const deltas2 = lastNDeltas(weeks, 2);
  if (deltas2.length >= 2 && deltas2[0]! < 0.2 && deltas2[1]! < 0.2) {
    alerts.push({
      level: "info",
      text: "Ganancia < 0,2 kg/semana dos semanas seguidas.",
      action: "+200 kcal; +50 g carbohidratos.",
    });
    if (apply) {
      kcal += 200;
      c += 50;
    }
  }

  if (prev && last) {
    const dw = last.peso - prev.peso;
    const dc = last.cintura - prev.cintura;
    if (dw > 1 && dc > 1.5) {
      alerts.push({
        level: "info",
        text: `Subida fuerte de peso (${dw.toFixed(1).replace(".", ",")} kg) y cintura (+${dc
          .toFixed(1)
          .replace(".", ",")} cm).`,
        action: "–200 kcal; –25 g grasa.",
      });
      if (apply) {
        kcal -= 200;
        g = Math.max(0, g - 25);
      }
    }
  }

  const deloadParts: string[] = [];
  let deloadSent = false;
  let deloadBanca = false;
  let deloadPm = false;
  if (weeks.length >= 2) {
    const a = weeks[weeks.length - 2]!;
    const b = weeks[weeks.length - 1]!;
    if (a.fallo_sent && b.fallo_sent) {
      deloadParts.push("sentadilla");
      deloadSent = true;
    }
    if (a.fallo_banca && b.fallo_banca) {
      deloadParts.push("banca");
      deloadBanca = true;
    }
    if (a.fallo_pm && b.fallo_pm) {
      deloadParts.push("peso muerto");
      deloadPm = true;
    }
  }
  if (deloadParts.length) {
    alerts.push({
      level: "info",
      text: `Mismo ejercicio marcado como fallo 2 semanas: ${deloadParts.join(", ")}.`,
      action: "Deload 10 % en esos movimientos el próximo entreno.",
    });
  }

  alerts.sort((x, y) => {
    const order = { roja: 0, amarilla: 1, info: 2 };
    return order[x.level] - order[y.level];
  });
  while (alerts.length > 3) alerts.pop();

  let deltaLine: string;
  if (avg == null) {
    deltaLine = "Delta meta: (necesitas al menos 2 semanas de peso)";
  } else {
    const diff = avg - meta;
    const tag =
      Math.abs(diff) <= 0.12
        ? "inside window"
        : diff < 0
          ? "por debajo de meta"
          : "por encima de meta";
    deltaLine = `Delta meta: ${avg >= 0 ? "+" : ""}${avg.toFixed(2).replace(".", ",")} kg/semana (obj. +${meta.toFixed(1).replace(".", ",")}) — ${tag}`;
  }

  const weekLabel = last ? last.week_index : 0;
  const vsPrev =
    prev && last
      ? `${last.peso >= prev.peso ? "+" : ""}${(last.peso - prev.peso).toFixed(1).replace(".", ",")} vs sem-${prev.week_index}`
      : "—";

  const totalGain =
    weeks.length >= 2
      ? last!.peso - weeks[0]!.peso
      : 0;
  const weeksSpan = Math.max(1, weeks.length - 1);
  const trendPerWeek = weeks.length >= 2 ? totalGain / weeksSpan : 0;

  const lastIn = weeksIn.length > 0 ? weeksIn[weeksIn.length - 1]! : null;
  const strengthFromDaily =
    lastIn &&
    last &&
    (lastIn.sentadilla !== last.sentadilla ||
      lastIn.banca !== last.banca ||
      lastIn.pm !== last.pm);

  const weekBanner =
    variant === "bear" ? `SEMANA ${weekLabel} – BEAR-MODE TRACKER` : `SEMANA ${weekLabel} – TRACKER GYM`;

  const summaryLines = [
    last ? weekBanner : "Sin registros aún.",
    last
      ? `Peso: ${last.peso.toFixed(1).replace(".", ",")} kg (${vsPrev}) │ Tendencia global: ${weeksSpan} sem ${totalGain >= 0 ? "+" : ""}${totalGain.toFixed(1).replace(".", ",")} kg (${trendPerWeek.toFixed(2).replace(".", ",")} kg/semana)`
      : "",
    last
      ? `Sueño: ${last.sueno_media.toFixed(1).replace(".", ",")} h │ Fuerza: Sent ${last.sentadilla} kg, Banca ${last.banca} kg, PM ${last.pm} kg${
          strengthFromDaily ? " (incluye kg de entreno diario posterior al cierre semanal)" : ""
        }`
      : "",
  ].filter(Boolean);

  const kcalLine = `Nuevas kcal: ${Math.round(kcal)} kcal │ P ${Math.round(p)} g │ G ${Math.round(g)} g │ C ${Math.round(c)} g`;

  let coachOrder: string;
  if (deloadParts.length) {
    coachOrder = `Deload 10 % en ${deloadParts.join(", ")} en el próximo entreno; no subas cargas hasta completar series con técnica limpia.`;
  } else if (last) {
    const bump = (x: number) => (x % 2.5 === 0 || x % 1 === 0 ? 2.5 : 2.5);
    const nextSent = last.sentadilla + bump(last.sentadilla);
    const nextBench = last.banca + 2.5;
    coachOrder = `Semana ${weekLabel + 1}: intenta ${nextSent.toFixed(1).replace(".", ",")} kg sentadilla 5×5; si completas con margen, sube banca hacia ${nextBench.toFixed(1).replace(".", ",")} kg 5×5.`;
  } else {
    coachOrder = "Registra la primera semana para recibir órdenes de progresión.";
  }

  return {
    summaryLines,
    weightChart,
    strengthChart,
    chartSeries,
    deltaLine,
    kcalLine,
    alerts,
    coachOrder,
    deload: { sent: deloadSent, banca: deloadBanca, pm: deloadPm },
    mergedLastWeek: last ?? null,
    suggestedTargets: {
      kcal: Math.round(kcal),
      protein_g: Math.round(p),
      fat_g: Math.round(g),
      carb_g: Math.round(c),
    },
  };
}
