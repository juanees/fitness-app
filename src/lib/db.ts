import type { Database } from "sql.js";
import sqlWasmUrl from "sql.js/dist/sql-wasm.wasm?url";
import { isDemoMode } from "./demoMode";

async function loadSqlJs() {
  const mod = await import("sql.js");
  const init = (mod as { default?: unknown }).default ?? mod;
  if (typeof init !== "function") {
    throw new Error("sql.js: no se pudo cargar initSqlJs (import ESM/CJS).");
  }
  return init as (config?: { locateFile?: (file: string) => string }) => Promise<{
    Database: new (data?: ArrayLike<number> | null) => Database;
  }>;
}

const dbPromises = new Map<string, Promise<Database>>();

export async function getDb(storageKey: string): Promise<Database> {
  let p = dbPromises.get(storageKey);
  if (!p) {
    p = (async () => {
      const initSqlJs = await loadSqlJs();
      const SQL = await initSqlJs({ locateFile: () => sqlWasmUrl });
      const raw = localStorage.getItem(storageKey);
      const db = raw
        ? new SQL.Database(Uint8Array.from(atob(raw), (c) => c.charCodeAt(0)))
        : new SQL.Database();
      migrate(db);
      if (isDemoMode()) {
        const c = db.exec("SELECT COUNT(*) AS c FROM weeks");
        const n = Number(c[0]?.values[0]?.[0] ?? 0);
        if (n === 0) {
          const { seedDemoDatabase } = await import("./demo.js");
          seedDemoDatabase(db);
          persistDb(db, storageKey);
        } else {
          const d = db.exec("SELECT COUNT(*) AS c FROM daily_workout_logs");
          const nd = Number(d[0]?.values[0]?.[0] ?? 0);
          if (nd === 0) {
            const { seedDemoDailyLogsFromWeeks } = await import("./demo.js");
            seedDemoDailyLogsFromWeeks(db);
            persistDb(db, storageKey);
          }
        }
      }
      return db;
    })();
    dbPromises.set(storageKey, p);
  }
  return p;
}

function migrate(db: Database): void {
  db.run(`
    CREATE TABLE IF NOT EXISTS settings (
      id INTEGER PRIMARY KEY CHECK (id = 1),
      program_start_iso TEXT NOT NULL DEFAULT (date('now', '-7 days')),
      base_kcal INTEGER NOT NULL DEFAULT 2750,
      protein_g INTEGER NOT NULL DEFAULT 150,
      fat_g INTEGER NOT NULL DEFAULT 75,
      carb_g INTEGER NOT NULL DEFAULT 365
    );
  `);
  db.run(`
    CREATE TABLE IF NOT EXISTS weeks (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      week_index INTEGER NOT NULL UNIQUE,
      week_ending_iso TEXT,
      peso REAL NOT NULL,
      sueno_media REAL NOT NULL,
      sentadilla REAL NOT NULL,
      banca REAL NOT NULL,
      pm REAL NOT NULL,
      cintura REAL NOT NULL,
      brazo REAL NOT NULL,
      pecho REAL NOT NULL,
      cardio_min INTEGER NOT NULL,
      notas TEXT,
      fallo_sent INTEGER NOT NULL DEFAULT 0,
      fallo_banca INTEGER NOT NULL DEFAULT 0,
      fallo_pm INTEGER NOT NULL DEFAULT 0
    );
  `);
  const settingsCount = db.exec("SELECT COUNT(*) AS c FROM settings")[0]?.values[0]?.[0];
  if (settingsCount === 0) {
    db.run("INSERT INTO settings (id, program_start_iso) VALUES (1, date('now', '-7 days'))");
  }
  ensureWeekBioColumns(db);
  db.run(`
    CREATE TABLE IF NOT EXISTS daily_workout_logs (
      date_iso TEXT PRIMARY KEY,
      session TEXT,
      sentadilla REAL,
      banca REAL,
      pm REAL,
      notas TEXT
    );
  `);
}

function ensureWeekBioColumns(db: Database): void {
  const t = db.exec("PRAGMA table_info(weeks)");
  const cols = new Set<string>();
  const table = t[0];
  if (table) {
    for (const row of table.values as (string | number | null)[][]) {
      cols.add(String(row[1]));
    }
  }
  const additions: [string, string][] = [
    ["bio_grasa_pct", "REAL"],
    ["bio_musculo_kg", "REAL"],
    ["bio_agua_pct", "REAL"],
    ["bio_hueso_kg", "REAL"],
    ["bio_grasa_visceral", "REAL"],
    ["bio_tmb_kcal", "REAL"],
    ["bio_edad_metabolica", "REAL"],
  ];
  for (const [name, sqlType] of additions) {
    if (!cols.has(name)) {
      db.run(`ALTER TABLE weeks ADD COLUMN ${name} ${sqlType}`);
    }
  }
}

export function persistDb(db: Database, storageKey: string): void {
  const data = db.export();
  let binary = "";
  for (let i = 0; i < data.length; i++) binary += String.fromCharCode(data[i]!);
  localStorage.setItem(storageKey, btoa(binary));
}

export type SettingsRow = {
  program_start_iso: string;
  base_kcal: number;
  protein_g: number;
  fat_g: number;
  carb_g: number;
};

export function loadSettings(db: Database): SettingsRow {
  const r = db.exec("SELECT program_start_iso, base_kcal, protein_g, fat_g, carb_g FROM settings WHERE id = 1");
  const row = r[0]?.values[0];
  if (!row) throw new Error("settings missing");
  return {
    program_start_iso: String(row[0]),
    base_kcal: Number(row[1]),
    protein_g: Number(row[2]),
    fat_g: Number(row[3]),
    carb_g: Number(row[4]),
  };
}

export function saveSettings(db: Database, s: SettingsRow): void {
  db.run(
    `UPDATE settings SET program_start_iso = ?, base_kcal = ?, protein_g = ?, fat_g = ?, carb_g = ? WHERE id = 1`,
    [s.program_start_iso, s.base_kcal, s.protein_g, s.fat_g, s.carb_g]
  );
}

export type WeekRow = {
  id: number;
  week_index: number;
  week_ending_iso: string | null;
  peso: number;
  sueno_media: number;
  sentadilla: number;
  banca: number;
  pm: number;
  cintura: number;
  brazo: number;
  pecho: number;
  cardio_min: number;
  notas: string | null;
  fallo_sent: number;
  fallo_banca: number;
  fallo_pm: number;
  bio_grasa_pct: number | null;
  bio_musculo_kg: number | null;
  bio_agua_pct: number | null;
  bio_hueso_kg: number | null;
  bio_grasa_visceral: number | null;
  bio_tmb_kcal: number | null;
  bio_edad_metabolica: number | null;
};

export function loadAllWeeks(db: Database): WeekRow[] {
  const res = db.exec(
    `SELECT id, week_index, week_ending_iso, peso, sueno_media, sentadilla, banca, pm, cintura, brazo, pecho, cardio_min, notas, fallo_sent, fallo_banca, fallo_pm,
            bio_grasa_pct, bio_musculo_kg, bio_agua_pct, bio_hueso_kg, bio_grasa_visceral, bio_tmb_kcal, bio_edad_metabolica
     FROM weeks ORDER BY week_index ASC`
  );
  const table = res[0];
  if (!table) return [];
  type Row = (number | string | Uint8Array | null)[];
  return table.values.map((row: Row) => ({
    id: Number(row[0]),
    week_index: Number(row[1]),
    week_ending_iso: row[2] != null ? String(row[2]) : null,
    peso: Number(row[3]),
    sueno_media: Number(row[4]),
    sentadilla: Number(row[5]),
    banca: Number(row[6]),
    pm: Number(row[7]),
    cintura: Number(row[8]),
    brazo: Number(row[9]),
    pecho: Number(row[10]),
    cardio_min: Number(row[11]),
    notas: row[12] != null ? String(row[12]) : null,
    fallo_sent: Number(row[13]),
    fallo_banca: Number(row[14]),
    fallo_pm: Number(row[15]),
    bio_grasa_pct: row[16] != null ? Number(row[16]) : null,
    bio_musculo_kg: row[17] != null ? Number(row[17]) : null,
    bio_agua_pct: row[18] != null ? Number(row[18]) : null,
    bio_hueso_kg: row[19] != null ? Number(row[19]) : null,
    bio_grasa_visceral: row[20] != null ? Number(row[20]) : null,
    bio_tmb_kcal: row[21] != null ? Number(row[21]) : null,
    bio_edad_metabolica: row[22] != null ? Number(row[22]) : null,
  }));
}

export function nextWeekIndex(db: Database): number {
  const r = db.exec("SELECT COALESCE(MAX(week_index), 0) + 1 FROM weeks");
  return Number(r[0]?.values[0]?.[0] ?? 1);
}

export function insertWeek(
  db: Database,
  w: Omit<WeekRow, "id">
): void {
  db.run(
    `INSERT INTO weeks (week_index, week_ending_iso, peso, sueno_media, sentadilla, banca, pm, cintura, brazo, pecho, cardio_min, notas, fallo_sent, fallo_banca, fallo_pm,
                       bio_grasa_pct, bio_musculo_kg, bio_agua_pct, bio_hueso_kg, bio_grasa_visceral, bio_tmb_kcal, bio_edad_metabolica)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      w.week_index,
      w.week_ending_iso,
      w.peso,
      w.sueno_media,
      w.sentadilla,
      w.banca,
      w.pm,
      w.cintura,
      w.brazo,
      w.pecho,
      w.cardio_min,
      w.notas,
      w.fallo_sent,
      w.fallo_banca,
      w.fallo_pm,
      w.bio_grasa_pct,
      w.bio_musculo_kg,
      w.bio_agua_pct,
      w.bio_hueso_kg,
      w.bio_grasa_visceral,
      w.bio_tmb_kcal,
      w.bio_edad_metabolica,
    ]
  );
}

export function updateTargetsFromAnalysis(
  db: Database,
  kcal: number,
  p: number,
  g: number,
  c: number
): void {
  db.run(`UPDATE settings SET base_kcal = ?, protein_g = ?, fat_g = ?, carb_g = ? WHERE id = 1`, [
    Math.round(kcal),
    Math.round(p),
    Math.round(g),
    Math.round(c),
  ]);
}

export type DailyWorkoutLogRow = {
  date_iso: string;
  session: string | null;
  sentadilla: number | null;
  banca: number | null;
  pm: number | null;
  notas: string | null;
};

export function loadDailyWorkoutLog(db: Database, dateIso: string): DailyWorkoutLogRow | null {
  const stmt = db.prepare(
    `SELECT date_iso, session, sentadilla, banca, pm, notas FROM daily_workout_logs WHERE date_iso = ?`
  );
  stmt.bind([dateIso]);
  if (!stmt.step()) {
    stmt.free();
    return null;
  }
  const row = stmt.get() as (string | number | null)[];
  stmt.free();
  return {
    date_iso: String(row[0]),
    session: row[1] != null ? String(row[1]) : null,
    sentadilla: row[2] != null ? Number(row[2]) : null,
    banca: row[3] != null ? Number(row[3]) : null,
    pm: row[4] != null ? Number(row[4]) : null,
    notas: row[5] != null ? String(row[5]) : null,
  };
}

export function upsertDailyWorkoutLog(db: Database, log: DailyWorkoutLogRow): void {
  db.run(
    `INSERT OR REPLACE INTO daily_workout_logs (date_iso, session, sentadilla, banca, pm, notas)
     VALUES (?, ?, ?, ?, ?, ?)`,
    [
      log.date_iso,
      log.session,
      log.sentadilla,
      log.banca,
      log.pm,
      log.notas,
    ]
  );
}

export function loadAllDailyWorkoutLogs(db: Database): DailyWorkoutLogRow[] {
  const r = db.exec(
    `SELECT date_iso, session, sentadilla, banca, pm, notas FROM daily_workout_logs ORDER BY date_iso ASC`
  );
  const table = r[0];
  if (!table) return [];
  return table.values.map((row) => {
    const rowArr = row as (string | number | null)[];
    return {
      date_iso: String(rowArr[0]),
      session: rowArr[1] != null ? String(rowArr[1]) : null,
      sentadilla: rowArr[2] != null ? Number(rowArr[2]) : null,
      banca: rowArr[3] != null ? Number(rowArr[3]) : null,
      pm: rowArr[4] != null ? Number(rowArr[4]) : null,
      notas: rowArr[5] != null ? String(rowArr[5]) : null,
    };
  });
}
