/** Mon / Wed / Fri — 3× semana, sesiones A B C en rotación fija. */
export type SessionId = "A" | "B" | "C";

const TRAINING_DAYS: readonly number[] = [1, 3, 5]; // Mon, Wed, Fri

export function sessionForWeekday(day: number): SessionId | null {
  if (day === 1) return "A";
  if (day === 3) return "B";
  if (day === 5) return "C";
  return null;
}

export function nextTrainingSlot(from: Date = new Date()): {
  date: Date;
  session: SessionId;
  isToday: boolean;
} {
  const cursor = new Date(from);
  cursor.setHours(12, 0, 0, 0);
  for (let i = 0; i < 14; i++) {
    const dow = cursor.getDay();
    const s = sessionForWeekday(dow);
    if (s) {
      const isToday =
        cursor.getFullYear() === from.getFullYear() &&
        cursor.getMonth() === from.getMonth() &&
        cursor.getDate() === from.getDate();
      return { date: new Date(cursor), session: s, isToday };
    }
    cursor.setDate(cursor.getDate() + 1);
  }
  const d = new Date(from);
  d.setDate(d.getDate() + 1);
  return { date: d, session: "A", isToday: false };
}

export function isTrainingDay(d: Date): boolean {
  return TRAINING_DAYS.includes(d.getDay());
}

function roundToHalfKg(kg: number): number {
  return Math.round(kg * 2) / 2;
}

export function workingWeight(
  kg: number,
  deload: boolean
): number {
  const w = deload ? kg * 0.9 : kg;
  return roundToHalfKg(w);
}

export type LiftBlock = {
  name: string;
  scheme: string;
  kg: number;
  deload: boolean;
};

export function buildSessionBlocks(
  session: SessionId,
  last: { sentadilla: number; banca: number; pm: number },
  deload: { sent: boolean; banca: boolean; pm: boolean }
): { title: string; blocks: LiftBlock[] } {
  if (session === "A") {
    return {
      title: "Sesión A — base fuerza",
      blocks: [
        {
          name: "Sentadilla",
          scheme: "5×5",
          kg: workingWeight(last.sentadilla, deload.sent),
          deload: deload.sent,
        },
        {
          name: "Banca",
          scheme: "5×5",
          kg: workingWeight(last.banca, deload.banca),
          deload: deload.banca,
        },
      ],
    };
  }
  if (session === "B") {
    return {
      title: "Sesión B — tirón + pierna",
      blocks: [
        {
          name: "Peso muerto",
          scheme: "1×5",
          kg: workingWeight(last.pm, deload.pm),
          deload: deload.pm,
        },
        {
          name: "Sentadilla",
          scheme: "5×5",
          kg: workingWeight(last.sentadilla, deload.sent),
          deload: deload.sent,
        },
      ],
    };
  }
  return {
    title: "Sesión C — empuje + tirón",
    blocks: [
      {
        name: "Banca",
        scheme: "5×5",
        kg: workingWeight(last.banca, deload.banca),
        deload: deload.banca,
      },
      {
        name: "Peso muerto",
        scheme: "1×5",
        kg: workingWeight(last.pm, deload.pm),
        deload: deload.pm,
      },
    ],
  };
}
