import type { DailyWorkoutLogRow, WeekRow } from "./db";

/** Lunes a domingo (local), alineado con semanas ISO habituales en ES. */
export function calendarWeekBounds(ref = new Date()): { mondayIso: string; sundayIso: string } {
  const noon = new Date(ref.getFullYear(), ref.getMonth(), ref.getDate(), 12, 0, 0, 0);
  const dow = noon.getDay();
  const offsetToMonday = dow === 0 ? -6 : 1 - dow;
  const monday = new Date(noon);
  monday.setDate(noon.getDate() + offsetToMonday);
  const sunday = new Date(monday.getFullYear(), monday.getMonth(), monday.getDate() + 6, 12, 0, 0, 0);
  return { mondayIso: toIsoLocal(monday), sundayIso: toIsoLocal(sunday) };
}

function toIsoLocal(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

function dateIsoInRange(iso: string, from: string, to: string): boolean {
  return iso >= from && iso <= to;
}

export type CurrentWeekStats = {
  mondayIso: string;
  sundayIso: string;
  dailyLogsInWeek: DailyWorkoutLogRow[];
  /** Máx. kg registrados en la semana (solo días con valor). */
  maxKg: { sentadilla: number | null; banca: number | null; pm: number | null };
  /** Filas semanales cuyo cierre (`week_ending_iso`) cae en esta semana calendario. */
  weeklyClosesInWeek: WeekRow[];
};

export function buildCurrentWeekStats(
  weeks: WeekRow[],
  dailyLogs: DailyWorkoutLogRow[],
  ref = new Date()
): CurrentWeekStats {
  const { mondayIso, sundayIso } = calendarWeekBounds(ref);
  const dailyLogsInWeek = dailyLogs
    .filter((l) => dateIsoInRange(l.date_iso, mondayIso, sundayIso))
    .sort((a, b) => a.date_iso.localeCompare(b.date_iso));

  const maxKg = { sentadilla: null as number | null, banca: null as number | null, pm: null as number | null };
  const bump = (key: "sentadilla" | "banca" | "pm", v: number | null) => {
    if (v == null) return;
    if (maxKg[key] == null || v > maxKg[key]!) maxKg[key] = v;
  };
  for (const l of dailyLogsInWeek) {
    bump("sentadilla", l.sentadilla);
    bump("banca", l.banca);
    bump("pm", l.pm);
  }

  const weeklyClosesInWeek = weeks.filter((w) => {
    const end = w.week_ending_iso;
    if (!end) return false;
    return dateIsoInRange(end, mondayIso, sundayIso);
  });

  return { mondayIso, sundayIso, dailyLogsInWeek, maxKg, weeklyClosesInWeek };
}

/** Un punto por día (lun–dom) para gráficas; rellena desde registros diarios de esa semana. */
export type WeekDayPoint = {
  label: string;
  date_iso: string;
  sent: number | null;
  banca: number | null;
  pm: number | null;
};

export function buildWeekDaySeries(mondayIso: string, logsInWeek: DailyWorkoutLogRow[]): WeekDayPoint[] {
  const [y, m, d] = mondayIso.split("-").map(Number);
  const start = new Date(y!, m! - 1, d!, 12, 0, 0, 0);
  const byDate = new Map(logsInWeek.map((l) => [l.date_iso, l]));
  const points: WeekDayPoint[] = [];
  for (let i = 0; i < 7; i++) {
    const dt = new Date(start.getFullYear(), start.getMonth(), start.getDate() + i, 12, 0, 0, 0);
    const iso = toIsoLocal(dt);
    const log = byDate.get(iso);
    points.push({
      label: dt.toLocaleDateString("es-ES", { weekday: "short", day: "numeric" }),
      date_iso: iso,
      sent: log?.sentadilla ?? null,
      banca: log?.banca ?? null,
      pm: log?.pm ?? null,
    });
  }
  return points;
}
