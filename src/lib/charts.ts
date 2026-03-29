/** ASCII sparkline: last `values` plotted top-to-bottom by row. */
export function asciiWeightChart(values: number[], rows = 5): string {
  if (values.length === 0) return "(sin datos)";
  const v = values.slice(-8);
  const min = Math.min(...v);
  const max = Math.max(...v);
  const span = max - min || 1;
  const cols = v.length;
  const grid: string[][] = Array.from({ length: rows }, () =>
    Array.from({ length: cols }, () => " ")
  );
  for (let c = 0; c < cols; c++) {
    const t = (v[c]! - min) / span;
    const r = Math.round((rows - 1) * (1 - t));
    const safeR = Math.max(0, Math.min(rows - 1, r));
    grid[safeR]![c] = "●";
  }
  const lines: string[] = [];
  for (let r = 0; r < rows; r++) {
    const label = (max - (span * r) / (rows - 1)).toFixed(1).replace(".", ",");
    lines.push(`${label.padStart(4)} ┤${grid[r]!.join("")}`);
  }
  lines.push(`     ${"─".repeat(cols)}`);
  lines.push(`     min ${min.toFixed(1).replace(".", ",")} · max ${max.toFixed(1).replace(".", ",")} kg`);
  return lines.join("\n");
}

export function asciiStrengthBlock(
  sent: number[],
  banca: number[],
  pm: number[]
): string {
  const fmt = (n: number) =>
    Number.isInteger(n) ? String(n) : String(n).replace(".", ",");
  const line = (name: string, arr: number[]) =>
    `${name} ${arr.map(fmt).join(" ")}`;
  return [line("Sent", sent), line("Banca", banca), line("PM", pm)].join("\n");
}
