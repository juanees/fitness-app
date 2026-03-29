import type { ReactNode } from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import type { WeekRow } from "../lib/db";
import type { WeekDayPoint } from "../lib/weekStats";

const GRID = "#2c3038";
const AXIS = "#8a8580";
const GOLD = "#c9a86a";
const MUTED = "#5c5852";
const GREEN = "#7ab87a";
const BLUE = "#7a9fc4";
const ROSE = "#c07070";

const tipStyle = {
  backgroundColor: "#252a32",
  border: "1px solid #3a4048",
  borderRadius: 8,
  fontSize: "0.8rem",
};

function fmt(n: number, d = 1): string {
  return n.toFixed(d).replace(".", ",");
}

function num(v: unknown): number {
  if (typeof v === "number" && !Number.isNaN(v)) return v;
  const n = Number(v);
  return Number.isFinite(n) ? n : 0;
}

function ChartBlock({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="chart-block">
      <h3 className="chart-title">{title}</h3>
      <div className="chart-canvas">{children}</div>
    </div>
  );
}

function hasAnyLift(points: WeekDayPoint[]): boolean {
  return points.some(
    (p) => p.sent != null || p.banca != null || p.pm != null
  );
}

export function WeekStatsCharts({
  weekPoints,
  weeklyClose,
}: {
  weekPoints: WeekDayPoint[];
  weeklyClose: WeekRow | null;
}) {
  const showStrength = hasAnyLift(weekPoints);
  const showCloseCharts = weeklyClose != null;

  if (!showStrength && !showCloseCharts) {
    return null;
  }

  return (
    <section className="section-block">
      <h2 className="section-heading">Gráficas</h2>
      <div className="charts-dashboard">
        {showStrength && (
          <ChartBlock title="Peso en barra (kg) — esta semana">
            <ResponsiveContainer width="100%" height={240}>
              <LineChart data={weekPoints} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
                <CartesianGrid stroke={GRID} strokeDasharray="3 3" />
                <XAxis
                  dataKey="label"
                  tick={{ fill: AXIS, fontSize: 10 }}
                  stroke={MUTED}
                  interval={0}
                  angle={-25}
                  textAnchor="end"
                  height={52}
                />
                <YAxis
                  tick={{ fill: AXIS, fontSize: 11 }}
                  width={40}
                  stroke={MUTED}
                  domain={["auto", "auto"]}
                  tickFormatter={(v) => fmt(num(v))}
                />
                <Tooltip
                  contentStyle={tipStyle}
                  formatter={(v, name) => {
                    if (v == null || v === "") return [null, name];
                    return [`${fmt(num(v))} kg`, String(name)];
                  }}
                  labelFormatter={(_, p) => {
                    const payload = (p as { payload?: { date_iso?: string } })?.payload;
                    return payload?.date_iso ?? "";
                  }}
                />
                <Legend wrapperStyle={{ fontSize: "0.75rem" }} />
                <Line
                  type="monotone"
                  dataKey="sent"
                  name="Sentadilla"
                  stroke={GOLD}
                  strokeWidth={2}
                  dot={{ r: 3 }}
                  connectNulls={false}
                />
                <Line
                  type="monotone"
                  dataKey="banca"
                  name="Banca"
                  stroke={GREEN}
                  strokeWidth={2}
                  dot={{ r: 3 }}
                  connectNulls={false}
                />
                <Line
                  type="monotone"
                  dataKey="pm"
                  name="Peso muerto"
                  stroke={BLUE}
                  strokeWidth={2}
                  dot={{ r: 3 }}
                  connectNulls={false}
                />
              </LineChart>
            </ResponsiveContainer>
          </ChartBlock>
        )}

        {showCloseCharts && weeklyClose && (
          <div className="charts-row charts-row-pair">
            <ChartBlock title="Sueño medio (cierre semanal)">
              <ResponsiveContainer width="100%" height={200}>
                <BarChart
                  data={[{ name: "Semana", h: weeklyClose.sueno_media }]}
                  margin={{ top: 8, right: 8, left: 0, bottom: 0 }}
                >
                  <CartesianGrid stroke={GRID} strokeDasharray="3 3" vertical={false} />
                  <XAxis dataKey="name" tick={{ fill: AXIS, fontSize: 11 }} stroke={MUTED} />
                  <YAxis
                    domain={[0, (dataMax: number) => Math.max(10, dataMax * 1.15)]}
                    tick={{ fill: AXIS, fontSize: 11 }}
                    width={36}
                    stroke={MUTED}
                    tickFormatter={(v) => fmt(v)}
                  />
                  <Tooltip
                    contentStyle={tipStyle}
                    formatter={(v) => [`${fmt(num(v))} h`, "Sueño"]}
                  />
                  <ReferenceLine y={6.5} stroke={ROSE} strokeDasharray="4 4" label={{ value: "6,5 h", fill: ROSE, fontSize: 10 }} />
                  <Bar dataKey="h" fill={BLUE} radius={[4, 4, 0, 0]} maxBarSize={48} />
                </BarChart>
              </ResponsiveContainer>
            </ChartBlock>

            <ChartBlock title="Cardio (cierre semanal, min)">
              <ResponsiveContainer width="100%" height={200}>
                <BarChart
                  data={[{ name: "Semana", min: weeklyClose.cardio_min }]}
                  margin={{ top: 8, right: 8, left: 0, bottom: 0 }}
                >
                  <CartesianGrid stroke={GRID} strokeDasharray="3 3" vertical={false} />
                  <XAxis dataKey="name" tick={{ fill: AXIS, fontSize: 11 }} stroke={MUTED} />
                  <YAxis
                    domain={[0, (dataMax: number) => Math.max(140, dataMax * 1.1)]}
                    tick={{ fill: AXIS, fontSize: 11 }}
                    width={36}
                    stroke={MUTED}
                  />
                  <Tooltip
                    contentStyle={tipStyle}
                    formatter={(v) => [`${Math.round(num(v))} min`, "Cardio"]}
                  />
                  <ReferenceLine y={120} stroke={GOLD} strokeDasharray="4 4" label={{ value: "120 min", fill: GOLD, fontSize: 10 }} />
                  <Bar dataKey="min" fill={GOLD} radius={[4, 4, 0, 0]} maxBarSize={48} />
                </BarChart>
              </ResponsiveContainer>
            </ChartBlock>
          </div>
        )}
      </div>
    </section>
  );
}
