import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  Cell,
  AreaChart,
  Area,
  CartesianGrid,
} from "recharts";
import type { Risk } from "../api";
import type { HistoryRecord } from "../context/RepoPilotContext";

export function getRiskBand(score: number | null) {
  if (score === null) {
    return { label: "Unscored", color: "#94a3b8", badge: "neutral" as const };
  }
  if (score >= 65) {
    return { label: "High", color: "#fb7185", badge: "rose" as const };
  }
  if (score >= 35) {
    return { label: "Moderate", color: "#fbbf24", badge: "amber" as const };
  }
  return { label: "Low", color: "#34d399", badge: "emerald" as const };
}

export function RiskGauge({
  score,
  size = 188,
}: {
  score: number | null;
  size?: number;
}) {
  const clamped = score === null ? 0 : Math.max(0, Math.min(100, score));
  const band = getRiskBand(score);
  const stroke = 12;
  const radius = (size - stroke * 2) / 2;
  const circumference = 2 * Math.PI * radius;
  const arcFraction = 0.75; // 270 deg precision gauge arc
  const arcLength = circumference * arcFraction;
  const offset = arcLength - (clamped / 100) * arcLength;

  return (
    <div
      className="relative inline-flex items-center justify-center shrink-0"
      style={{ width: size, height: size }}
    >
      <svg
        width={size}
        height={size}
        viewBox={`0 0 ${size} ${size}`}
        className="overflow-visible"
        aria-label={`Risk score ${score === null ? "unscored" : `${clamped} out of 100`}`}
      >
        <defs>
          <filter id="risk-glow" x="-30%" y="-30%" width="160%" height="160%">
            <feGaussianBlur stdDeviation="4" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        </defs>
        <g transform={`rotate(135 ${size / 2} ${size / 2})`}>
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="none"
            stroke="rgba(255,255,255,0.09)"
            strokeWidth={stroke}
            strokeLinecap="round"
            strokeDasharray={`${arcLength} ${circumference}`}
          />
          {score !== null && (
            <circle
              cx={size / 2}
              cy={size / 2}
              r={radius}
              fill="none"
              stroke={band.color}
              strokeWidth={stroke}
              strokeLinecap="round"
              strokeDasharray={`${arcLength} ${circumference}`}
              strokeDashoffset={offset}
              filter="url(#risk-glow)"
              style={{
                transition: "stroke-dashoffset 600ms cubic-bezier(0.22, 1, 0.36, 1), stroke 300ms ease",
              }}
            />
          )}
        </g>
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center text-center pt-1">
        <span className="font-mono text-4xl font-semibold tracking-tight text-white tabular-nums">
          {score === null ? "--" : clamped}
        </span>
        <span className="text-[11px] text-slate-400 tabular-nums mt-0.5">
          {score === null ? "Select module" : `${band.label} · / 100`}
        </span>
      </div>
    </div>
  );
}

export function RiskFactorsChart({ risk }: { risk: Risk }) {
  const data = risk.factors.map((f) => {
    const pct = f.max > 0 ? Math.round((f.score / f.max) * 100) : 0;
    return {
      name: f.name,
      score: f.score,
      max: f.max,
      pct,
      color: pct >= 70 ? "#fb7185" : pct >= 40 ? "#fbbf24" : pct > 0 ? "#38bdf8" : "#34d399",
    };
  });

  return (
    <div className="h-[230px] w-full">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart
          data={data}
          layout="vertical"
          margin={{ top: 4, right: 20, bottom: 4, left: 4 }}
        >
          <CartesianGrid
            strokeDasharray="3 3"
            horizontal={false}
            stroke="rgba(255,255,255,0.06)"
          />
          <XAxis
            type="number"
            domain={[0, 100]}
            tickFormatter={(v) => `${v}%`}
            tick={{ fill: "#94a3b8", fontSize: 11, fontFamily: "JetBrains Mono" }}
            axisLine={false}
            tickLine={false}
          />
          <YAxis
            type="category"
            dataKey="name"
            width={134}
            tick={{ fill: "#cbd5e1", fontSize: 12 }}
            axisLine={false}
            tickLine={false}
          />
          <Tooltip
            cursor={{ fill: "rgba(255,255,255,0.04)" }}
            contentStyle={{
              backgroundColor: "rgba(11, 17, 32, 0.92)",
              border: "1px solid rgba(255,255,255,0.16)",
              borderRadius: "12px",
              backdropFilter: "blur(16px)",
              fontSize: "12px",
              color: "#f1f5f9",
            }}
            formatter={(_val: any, _name: any, item: any) => [
              `${item.payload.score} / ${item.payload.max} pts (${item.payload.pct}%)`,
              "Contribution",
            ]}
          />
          <Bar dataKey="pct" radius={[0, 8, 8, 0]} barSize={18}>
            {data.map((entry) => (
              <Cell key={entry.name} fill={entry.color} />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

export function HistorySparkArea({ history }: { history: HistoryRecord[] }) {
  const chartData = [...history]
    .slice(0, 10)
    .reverse()
    .map((h, i) => ({
      run: `#${i + 1}`,
      modules: h.file_count ?? 0,
      edges: h.graph?.edges?.length ?? 0,
      source: h.source.replace(/\\/g, "/").split("/").pop() || h.source,
    }));

  if (chartData.length === 0) {
    return (
      <div className="h-[180px] flex items-center justify-center text-xs text-slate-400">
        No analysis runs recorded yet.
      </div>
    );
  }

  return (
    <div className="space-y-3">
      <div className="flex items-center gap-4 text-[11px] text-slate-400">
        <span className="inline-flex items-center gap-1.5">
          <span className="h-0.5 w-3.5 rounded-full bg-sky-400" />
          Import edges
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-0.5 w-3.5 rounded-full bg-emerald-400" />
          Modules
        </span>
      </div>
      <div className="h-[190px] w-full">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={chartData} margin={{ top: 8, right: 12, left: -16, bottom: 0 }}>
            <defs>
              <linearGradient id="edgeFill" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#38bdf8" stopOpacity={0.3} />
                <stop offset="100%" stopColor="#38bdf8" stopOpacity={0} />
              </linearGradient>
              <linearGradient id="modFill" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#34d399" stopOpacity={0.22} />
                <stop offset="100%" stopColor="#34d399" stopOpacity={0} />
              </linearGradient>
            </defs>
            <CartesianGrid
              strokeDasharray="3 3"
              vertical={false}
              stroke="rgba(255,255,255,0.06)"
            />
            <XAxis
              dataKey="run"
              tick={{ fill: "#94a3b8", fontSize: 11, fontFamily: "JetBrains Mono" }}
              axisLine={false}
              tickLine={false}
            />
            <YAxis
              allowDecimals={false}
              domain={[0, (dataMax: number) => Math.max(8, dataMax + 3)]}
              tick={{ fill: "#94a3b8", fontSize: 11, fontFamily: "JetBrains Mono" }}
              axisLine={false}
              tickLine={false}
            />
            <Tooltip
              contentStyle={{
                backgroundColor: "rgba(11, 17, 32, 0.92)",
                border: "1px solid rgba(255,255,255,0.16)",
                borderRadius: "12px",
                backdropFilter: "blur(16px)",
                fontSize: "12px",
                color: "#f1f5f9",
              }}
            />
            <Area
              type="monotone"
              dataKey="edges"
              name="Edges"
              stroke="#38bdf8"
              strokeWidth={2}
              strokeDasharray="5 4"
              fill="url(#edgeFill)"
            />
            <Area
              type="monotone"
              dataKey="modules"
              name="Modules"
              stroke="#34d399"
              strokeWidth={2}
              fill="url(#modFill)"
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
