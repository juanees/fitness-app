import type { Database } from "sql.js";
import sqlWasmUrl from "sql.js/dist/sql-wasm.wasm?url";

const STORAGE_KEY = "fitness-app-sqlite-v1";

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

let dbPromise: Promise<Database> | null = null;

export async function getDb(): Promise<Database> {
  if (!dbPromise) {
    dbPromise = (async () => {
      const initSqlJs = await loadSqlJs();
      const SQL = await initSqlJs({ locateFile: () => sqlWasmUrl });
      const raw = localStorage.getItem(STORAGE_KEY);
      const db = raw
        ? new SQL.Database(Uint8Array.from(atob(raw), (c) => c.charCodeAt(0)))
        : new SQL.Database();
      migrate(db);
      return db;
    })();
  }
  return dbPromise;
}

function migrate(db: Database): void {
  db.run(`
    CREATE TABLE IF NOT EXISTS settings (
      id INTEGER PRIMARY KEY CHECK (id = 1),
      program_start_iso TEXT NOT NULL DEFAULT (date('now')),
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
    db.run("INSERT INTO settings (id) VALUES (1)");
  }
}

export function persistDb(db: Database): void {
  const data = db.export();
  let binary = "";
  for (let i = 0; i < data.length; i++) binary += String.fromCharCode(data[i]!);
  localStorage.setItem(STORAGE_KEY, btoa(binary));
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
};

export function loadAllWeeks(db: Database): WeekRow[] {
  const res = db.exec(
    `SELECT id, week_index, week_ending_iso, peso, sueno_media, sentadilla, banca, pm, cintura, brazo, pecho, cardio_min, notas, fallo_sent, fallo_banca, fallo_pm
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
    `INSERT INTO weeks (week_index, week_ending_iso, peso, sueno_media, sentadilla, banca, pm, cintura, brazo, pecho, cardio_min, notas, fallo_sent, fallo_banca, fallo_pm)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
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
