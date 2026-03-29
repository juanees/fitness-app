import type { Database } from "sql.js";
import {
  insertWeek,
  loadAllWeeks,
  upsertDailyWorkoutLog,
  type DailyWorkoutLogRow,
  type SettingsRow,
  type WeekRow,
} from "./db";
import { workingWeight } from "./nextWorkout";

export { demoSearchSuffix, isDemoMode } from "./demoMode";

type WeekInsert = Omit<WeekRow, "id">;

/** Lun · mié · vie — alineado con `sessionForWeekday` (A / B / C). */
const DEMO_MWF_ISO: [string, string, string][] = [
  ["2026-02-02", "2026-02-04", "2026-02-06"],
  ["2026-02-09", "2026-02-11", "2026-02-13"],
  ["2026-02-16", "2026-02-18", "2026-02-20"],
  ["2026-02-23", "2026-02-25", "2026-02-27"],
  ["2026-03-02", "2026-03-04", "2026-03-06"],
  ["2026-03-09", "2026-03-11", "2026-03-13"],
  ["2026-03-16", "2026-03-18", "2026-03-20"],
  ["2026-03-23", "2026-03-25", "2026-03-27"],
];

/** Rellena `daily_workout_logs` desde las semanas ya guardadas (p. ej. demo antigua sin diarios). */
export function seedDemoDailyLogsFromWeeks(db: Database): void {
  const weeks = loadAllWeeks(db);
  if (weeks.length === 0) return;
  const inserts: WeekInsert[] = weeks.map((w) => {
    const { id: _id, ...rest } = w;
    return rest;
  });
  seedDemoDailyLogs(db, inserts);
}

function seedDemoDailyLogs(db: Database, weekRows: WeekInsert[]): void {
  db.run("DELETE FROM daily_workout_logs");
  for (let wi = 0; wi < weekRows.length; wi++) {
    const r = weekRows[wi]!;
    const mwf = DEMO_MWF_ISO[wi];
    if (!mwf) continue;
    const deloadSent = wi === weekRows.length - 1;
    const sW = workingWeight(r.sentadilla, deloadSent);
    const bW = workingWeight(r.banca, false);
    const pW = workingWeight(r.pm, false);

    const [mon, wed, fri] = mwf;
    const logs: DailyWorkoutLogRow[] = [
      { date_iso: mon, session: "A", sentadilla: sW, banca: bW, pm: null, notas: null },
      { date_iso: wed, session: "B", pm: pW, sentadilla: sW, banca: null, notas: null },
      {
        date_iso: fri,
        session: "C",
        banca: bW,
        pm: pW,
        sentadilla: null,
        notas: wi === weekRows.length - 1 ? "Demo: deload 10 % en sentadilla (2× fallo)." : null,
      },
    ];
    for (const log of logs) {
      upsertDailyWorkoutLog(db, log);
    }
  }
}

/** Rich fake history: charts (8 semanas), alerta roja (sueño), amarilla (cardio), deload sentadilla, fase bulk. */
export function seedDemoDatabase(db: Database): void {
  const settings: SettingsRow = {
    program_start_iso: "2026-01-06",
    base_kcal: 2750,
    protein_g: 150,
    fat_g: 75,
    carb_g: 365,
  };
  db.run(
    `UPDATE settings SET program_start_iso = ?, base_kcal = ?, protein_g = ?, fat_g = ?, carb_g = ? WHERE id = 1`,
    [settings.program_start_iso, settings.base_kcal, settings.protein_g, settings.fat_g, settings.carb_g]
  );
  db.run("DELETE FROM weeks");

  const rows: WeekInsert[] = [
    {
      week_index: 1,
      week_ending_iso: "2026-02-09",
      peso: 70.0,
      sueno_media: 7.2,
      sentadilla: 100,
      banca: 80,
      pm: 130,
      cintura: 82.0,
      brazo: 34.0,
      pecho: 99.0,
      cardio_min: 45,
      notas: "Semana 1 — línea base.",
      fallo_sent: 0,
      fallo_banca: 0,
      fallo_pm: 0,
      bio_grasa_pct: null,
      bio_musculo_kg: null,
      bio_agua_pct: null,
      bio_hueso_kg: null,
      bio_grasa_visceral: null,
      bio_tmb_kcal: null,
      bio_edad_metabolica: null,
    },
    {
      week_index: 2,
      week_ending_iso: "2026-02-16",
      peso: 70.5,
      sueno_media: 7.0,
      sentadilla: 102.5,
      banca: 80,
      pm: 132.5,
      cintura: 82.5,
      brazo: 34.2,
      pecho: 99.5,
      cardio_min: 50,
      notas: null,
      fallo_sent: 0,
      fallo_banca: 0,
      fallo_pm: 0,
      bio_grasa_pct: null,
      bio_musculo_kg: null,
      bio_agua_pct: null,
      bio_hueso_kg: null,
      bio_grasa_visceral: null,
      bio_tmb_kcal: null,
      bio_edad_metabolica: null,
    },
    {
      week_index: 3,
      week_ending_iso: "2026-02-23",
      peso: 70.9,
      sueno_media: 7.1,
      sentadilla: 105,
      banca: 82.5,
      pm: 135,
      cintura: 83.0,
      brazo: 34.5,
      pecho: 100.0,
      cardio_min: 55,
      notas: null,
      fallo_sent: 0,
      fallo_banca: 0,
      fallo_pm: 0,
      bio_grasa_pct: null,
      bio_musculo_kg: null,
      bio_agua_pct: null,
      bio_hueso_kg: null,
      bio_grasa_visceral: null,
      bio_tmb_kcal: null,
      bio_edad_metabolica: null,
    },
    {
      week_index: 4,
      week_ending_iso: "2026-03-02",
      peso: 71.3,
      sueno_media: 7.0,
      sentadilla: 107.5,
      banca: 85,
      pm: 135,
      cintura: 83.5,
      brazo: 34.8,
      pecho: 100.5,
      cardio_min: 60,
      notas: null,
      fallo_sent: 0,
      fallo_banca: 0,
      fallo_pm: 0,
      bio_grasa_pct: null,
      bio_musculo_kg: null,
      bio_agua_pct: null,
      bio_hueso_kg: null,
      bio_grasa_visceral: null,
      bio_tmb_kcal: null,
      bio_edad_metabolica: null,
    },
    {
      week_index: 5,
      week_ending_iso: "2026-03-09",
      peso: 71.8,
      sueno_media: 6.9,
      sentadilla: 110,
      banca: 85,
      pm: 140,
      cintura: 84.0,
      brazo: 35.0,
      pecho: 101.0,
      cardio_min: 70,
      notas: null,
      fallo_sent: 0,
      fallo_banca: 0,
      fallo_pm: 0,
      bio_grasa_pct: null,
      bio_musculo_kg: null,
      bio_agua_pct: null,
      bio_hueso_kg: null,
      bio_grasa_visceral: null,
      bio_tmb_kcal: null,
      bio_edad_metabolica: null,
    },
    {
      week_index: 6,
      week_ending_iso: "2026-03-16",
      peso: 72.0,
      sueno_media: 6.8,
      sentadilla: 110,
      banca: 87.5,
      pm: 140,
      cintura: 84.5,
      brazo: 35.2,
      pecho: 101.5,
      cardio_min: 90,
      notas: null,
      fallo_sent: 0,
      fallo_banca: 0,
      fallo_pm: 0,
      bio_grasa_pct: null,
      bio_musculo_kg: null,
      bio_agua_pct: null,
      bio_hueso_kg: null,
      bio_grasa_visceral: null,
      bio_tmb_kcal: null,
      bio_edad_metabolica: null,
    },
    {
      week_index: 7,
      week_ending_iso: "2026-03-23",
      peso: 72.0,
      sueno_media: 6.7,
      sentadilla: 110,
      banca: 87.5,
      pm: 140,
      cintura: 85.0,
      brazo: 35.3,
      pecho: 101.8,
      cardio_min: 100,
      notas: "Fallo en última serie sentadilla.",
      fallo_sent: 1,
      fallo_banca: 0,
      fallo_pm: 0,
      bio_grasa_pct: null,
      bio_musculo_kg: null,
      bio_agua_pct: null,
      bio_hueso_kg: null,
      bio_grasa_visceral: null,
      bio_tmb_kcal: null,
      bio_edad_metabolica: null,
    },
    {
      week_index: 8,
      week_ending_iso: "2026-03-29",
      peso: 72.1,
      sueno_media: 6.0,
      sentadilla: 110,
      banca: 87.5,
      pm: 140,
      cintura: 85.5,
      brazo: 35.5,
      pecho: 102.0,
      cardio_min: 150,
      notas: "Demo: sueño bajo + cardio alto + fallo sentadilla otra vez → alertas y deload.",
      fallo_sent: 1,
      fallo_banca: 0,
      fallo_pm: 0,
      bio_grasa_pct: 18.2,
      bio_musculo_kg: 33.1,
      bio_agua_pct: 56.0,
      bio_hueso_kg: 3.4,
      bio_grasa_visceral: 9,
      bio_tmb_kcal: 1780,
      bio_edad_metabolica: 28,
    },
  ];

  for (const w of rows) {
    insertWeek(db, w);
  }
  seedDemoDailyLogs(db, rows);
}
