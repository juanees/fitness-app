import type { ReactNode } from "react";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Line,
  LineChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import type { BearChartSeries } from "../lib/bearMode";

const GRID = "#2c3038";
const AXIS = "#8a8580";
const GOLD = "#c9a86a";
const MUTED = "#5c5852";
const GREEN = "#7ab87a";
const BLUE = "#7a9fc4";
const ROSE = "#c07070";

function fmt(n: number, d = 1): string {
  return n.toFixed(d).replace(".", ",");
}

function num(v: unknown): number {
  if (typeof v === "number" && !Number.isNaN(v)) return v;
  const n = Number(v);
  return Number.isFinite(n) ? n : 0;
}

const tipStyle = {
  backgroundColor: "#252a32",
  border: "1px solid #3a4048",
  borderRadius: 8,
  fontSize: "0.8rem",
};

function ChartBlock({
  title,
  children,
  wide,
}: {
  title: string;
  children: ReactNode;
  wide?: boolean;
}) {
  return (
    <div className={wide ? "chart-block chart-block-wide" : "chart-block"}>
      <h3 className="chart-title">{title}</h3>
      <div className="chart-canvas">{children}</div>
    </div>
  );
}

export function BearChartsPanel({
  series,
  asciiFallback,
}: {
  series: BearChartSeries;
  asciiFallback?: { weight: string; strength: string };
}) {
  const hasWeight = series.weight.length > 0;
  const hasDelta = series.weeklyDeltaKg.length > 0;

  return (
    <div className="charts-dashboard">
      <div className="charts-row charts-row-pair">
        <ChartBlock title="Peso (últimas 8 semanas)">
          {hasWeight ? (
            <ResponsiveContainer width="100%" height={220}>
              <AreaChart data={series.weight} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
                <defs>
                  <linearGradient id="fillWeight" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor={GOLD} stopOpacity={0.35} />
                    <stop offset="100%" stopColor={GOLD} stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid stroke={GRID} strokeDasharray="3 3" vertical={false} />
                <XAxis
                  dataKey="week"
                  tick={{ fill: AXIS, fontSize: 11 }}
                  tickFormatter={(w) => `S${w}`}
                  stroke={MUTED}
                />
                <YAxis
                  tick={{ fill: AXIS, fontSize: 11 }}
                  tickFormatter={(v) => fmt(v)}
                  width={40}
                  stroke={MUTED}
                  domain={["dataMin - 0.5", "dataMax + 0.5"]}
                />
                <Tooltip
                  contentStyle={tipStyle}
                  formatter={(v) => [`${fmt(num(v))} kg`, "Peso"]}
                  labelFormatter={(w) => `Semana ${w}`}
                />
                <Area
                  type="monotone"
                  dataKey="kg"
                  stroke={GOLD}
                  strokeWidth={2}
                  fill="url(#fillWeight)"
                />
              </AreaChart>
            </ResponsiveContainer>
          ) : (
            <p className="muted chart-empty">Sin datos</p>
          )}
        </ChartBlock>

        <ChartBlock title="Fuerza (kg)">
          {hasWeight ? (
            <ResponsiveContainer width="100%" height={220}>
              <LineChart data={series.strength} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
                <CartesianGrid stroke={GRID} strokeDasharray="3 3" />
                <XAxis
                  dataKey="week"
                  tick={{ fill: AXIS, fontSize: 11 }}
                  tickFormatter={(w) => `S${w}`}
                  stroke={MUTED}
                />
                <YAxis tick={{ fill: AXIS, fontSize: 11 }} width={36} stroke={MUTED} />
                <Tooltip contentStyle={tipStyle} labelFormatter={(w) => `Semana ${w}`} />
                <Legend wrapperStyle={{ fontSize: "0.75rem" }} />
                <Line type="monotone" dataKey="sent" name="Sentadilla" stroke={GOLD} dot={false} strokeWidth={2} />
                <Line type="monotone" dataKey="banca" name="Banca" stroke={GREEN} dot={false} strokeWidth={2} />
                <Line type="monotone" dataKey="pm" name="Peso muerto" stroke={BLUE} dot={false} strokeWidth={2} />
              </LineChart>
            </ResponsiveContainer>
          ) : (
            <p className="muted chart-empty">Sin datos</p>
          )}
        </ChartBlock>
      </div>

      <div className="charts-row charts-row-pair">
        <ChartBlock title="Sueño medio (h)">
          {hasWeight ? (
            <ResponsiveContainer width="100%" height={200}>
              <LineChart data={series.sleep} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
                <CartesianGrid stroke={GRID} strokeDasharray="3 3" vertical={false} />
                <XAxis
                  dataKey="week"
                  tick={{ fill: AXIS, fontSize: 11 }}
                  tickFormatter={(w) => `S${w}`}
                  stroke={MUTED}
                />
                <YAxis
                  domain={[0, "auto"]}
                  tick={{ fill: AXIS, fontSize: 11 }}
                  tickFormatter={(v) => fmt(v)}
                  width={36}
                  stroke={MUTED}
                />
                <Tooltip
                  contentStyle={tipStyle}
                  formatter={(v) => [`${fmt(num(v))} h`, "Sueño"]}
                  labelFormatter={(w) => `Semana ${w}`}
                />
                <ReferenceLine y={6.5} stroke={ROSE} strokeDasharray="4 4" />
                <Line type="monotone" dataKey="h" stroke={BLUE} strokeWidth={2} dot />
              </LineChart>
            </ResponsiveContainer>
          ) : (
            <p className="muted chart-empty">Sin datos</p>
          )}
        </ChartBlock>

        <ChartBlock title="Cardio (min / semana)">
          {hasWeight ? (
            <ResponsiveContainer width="100%" height={200}>
              <BarChart data={series.cardio} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
                <CartesianGrid stroke={GRID} strokeDasharray="3 3" vertical={false} />
                <XAxis
                  dataKey="week"
                  tick={{ fill: AXIS, fontSize: 11 }}
                  tickFormatter={(w) => `S${w}`}
                  stroke={MUTED}
                />
                <YAxis tick={{ fill: AXIS, fontSize: 11 }} width={36} stroke={MUTED} />
                <Tooltip
                  contentStyle={tipStyle}
                  formatter={(v) => [`${Math.round(num(v))} min`, "Cardio"]}
                  labelFormatter={(w) => `Semana ${w}`}
                />
                <Bar dataKey="min" fill={GOLD} radius={[4, 4, 0, 0]} maxBarSize={48} />
              </BarChart>
            </ResponsiveContainer>
          ) : (
            <p className="muted chart-empty">Sin datos</p>
          )}
        </ChartBlock>
      </div>

      <ChartBlock title="Δ peso semanal (kg vs semana anterior)" wide>
        {hasDelta ? (
          <ResponsiveContainer width="100%" height={200}>
            <BarChart data={series.weeklyDeltaKg} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
              <CartesianGrid stroke={GRID} strokeDasharray="3 3" vertical={false} />
              <XAxis
                dataKey="week"
                tick={{ fill: AXIS, fontSize: 11 }}
                tickFormatter={(w) => `S${w}`}
                stroke={MUTED}
              />
              <YAxis tick={{ fill: AXIS, fontSize: 11 }} width={40} stroke={MUTED} />
              <Tooltip
                contentStyle={tipStyle}
                formatter={(v) => {
                  const x = num(v);
                  return [`${x >= 0 ? "+" : ""}${fmt(x)} kg`, "Δ"];
                }}
                labelFormatter={(w) => `Semana ${w}`}
              />
              <ReferenceLine y={0} stroke={MUTED} />
              <Bar dataKey="kg" maxBarSize={56}>
                {series.weeklyDeltaKg.map((e, i) => (
                  <Cell key={i} fill={e.kg >= 0 ? GREEN : ROSE} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        ) : (
          <p className="muted chart-empty">Necesitas al menos 2 semanas en la ventana para ver el delta.</p>
        )}
      </ChartBlock>

      {asciiFallback && (
        <details className="ascii-charts-fallback">
          <summary>Vista texto (ASCII)</summary>
          <div className="charts-row">
            <div>
              <h3 className="chart-title">Peso</h3>
              <pre className="chart">{asciiFallback.weight}</pre>
            </div>
            <div>
              <h3 className="chart-title">Fuerza</h3>
              <pre className="chart">{asciiFallback.strength}</pre>
            </div>
          </div>
        </details>
      )}
    </div>
  );
}
