import type { CSSProperties } from "react";

interface Slice {
  label: string;
  value: number;
  color: string;
}

export function DonutChart({ slices, centerLabel }: { slices: Slice[]; centerLabel: string }) {
  const total = slices.reduce((sum, s) => sum + s.value, 0) || 1;
  const r = 42;
  const c = 2 * Math.PI * r;
  let offset = 0;

  return (
    <div className="flex items-center gap-5" style={{ flexWrap: "wrap" }}>
      <svg width="132" height="132" viewBox="0 0 132 132" aria-hidden="true">
        <circle cx="66" cy="66" r={r} fill="none" stroke="var(--color-bg-hover)" strokeWidth="14" />
        {slices.map((slice) => {
          const len = (slice.value / total) * c;
          const dash = `${len} ${c - len}`;
          const el = (
            <circle
              key={slice.label}
              cx="66"
              cy="66"
              r={r}
              fill="none"
              stroke={slice.color}
              strokeWidth="14"
              strokeDasharray={dash}
              strokeDashoffset={-offset}
              strokeLinecap="butt"
              transform="rotate(-90 66 66)"
            />
          );
          offset += len;
          return el;
        })}
        <text x="66" y="62" textAnchor="middle" fill="var(--color-text-primary)" fontSize="18" fontWeight="700">
          {centerLabel}
        </text>
        <text x="66" y="80" textAnchor="middle" fill="var(--color-text-muted)" fontSize="10">
          orders
        </text>
      </svg>
      <div className="space-y-2">
        {slices.map((slice) => (
          <div key={slice.label} className="flex items-center gap-2 text-sm">
            <span className="legend-dot" style={{ background: slice.color }} />
            <span className="text-secondary">{slice.label}</span>
            <span className="font-semibold tabular-nums ml-auto">{slice.value}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

export function LineChart({
  points,
}: {
  points: { label: string; value: number }[];
}) {
  const width = 520;
  const height = 180;
  const pad = 28;
  const max = Math.max(...points.map((p) => p.value), 1);
  const step = points.length > 1 ? (width - pad * 2) / (points.length - 1) : 0;
  const coords = points.map((p, i) => {
    const x = pad + i * step;
    const y = height - pad - (p.value / max) * (height - pad * 2);
    return { ...p, x, y };
  });
  const path = coords.map((p, i) => `${i === 0 ? "M" : "L"} ${p.x} ${p.y}`).join(" ");
  const area = `${path} L ${coords.at(-1)?.x ?? pad} ${height - pad} L ${pad} ${height - pad} Z`;

  if (points.length === 0) {
    return <p className="text-sm text-muted">No order activity to chart yet.</p>;
  }

  return (
    <svg viewBox={`0 0 ${width} ${height}`} className="chart-wrap" role="img" aria-label="Order activity over time">
      <defs>
        <linearGradient id="lineFill" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#5eead4" stopOpacity="0.28" />
          <stop offset="100%" stopColor="#5eead4" stopOpacity="0" />
        </linearGradient>
      </defs>
      {[0.25, 0.5, 0.75, 1].map((t) => (
        <line
          key={t}
          x1={pad}
          x2={width - pad}
          y1={height - pad - t * (height - pad * 2)}
          y2={height - pad - t * (height - pad * 2)}
          stroke="var(--color-border)"
        />
      ))}
      <path d={area} fill="url(#lineFill)" />
      <path d={path} fill="none" stroke="#5eead4" strokeWidth="2.5" />
      {coords.map((p) => (
        <g key={p.label}>
          <circle cx={p.x} cy={p.y} r="3.5" fill="#5eead4" />
          <text x={p.x} y={height - 8} textAnchor="middle" fill="var(--color-text-muted)" fontSize="10">
            {p.label}
          </text>
        </g>
      ))}
    </svg>
  );
}

export function HorizontalBars({
  items,
}: {
  items: { label: string; value: number; meta?: string; color?: string }[];
}) {
  const max = Math.max(...items.map((i) => i.value), 1);
  if (items.length === 0) {
    return <p className="text-sm text-muted">No product sales yet.</p>;
  }
  return (
    <div className="space-y-4">
      {items.map((item, idx) => {
        const width = `${Math.max(6, (item.value / max) * 100)}%`;
        const style: CSSProperties = {
          width,
          background: item.color || ["#e8c37a", "#5eead4", "#60a5fa", "#a78bfa", "#f472b6"][idx % 5],
        };
        return (
          <div key={item.label}>
            <div className="flex justify-between text-sm mb-2">
              <span className="text-primary truncate" style={{ maxWidth: "70%" }}>{item.label}</span>
              <span className="text-muted tabular-nums">{item.meta ?? item.value}</span>
            </div>
            <div className="bar-track">
              <div className="bar-fill" style={style} />
            </div>
          </div>
        );
      })}
    </div>
  );
}
