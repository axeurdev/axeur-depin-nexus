interface SparklineProps {
  data: readonly number[];
  id: string;
  stroke?: string;
  width?: number;
  height?: number;
  padding?: number;
  strokeWidth?: number;
  className?: string;
  showDot?: boolean;
}

function buildSmoothPath(points: ReadonlyArray<readonly [number, number]>): string {
  if (points.length === 0) return "";
  if (points.length === 1) return `M ${points[0][0]},${points[0][1]}`;
  let d = `M ${points[0][0]},${points[0][1]}`;
  for (let i = 0; i < points.length - 1; i++) {
    const p0 = points[i - 1] ?? points[i];
    const p1 = points[i];
    const p2 = points[i + 1];
    const p3 = points[i + 2] ?? p2;
    const c1x = p1[0] + (p2[0] - p0[0]) / 6;
    const c1y = p1[1] + (p2[1] - p0[1]) / 6;
    const c2x = p2[0] - (p3[0] - p1[0]) / 6;
    const c2y = p2[1] - (p3[1] - p1[1]) / 6;
    d += ` C ${c1x.toFixed(2)},${c1y.toFixed(2)} ${c2x.toFixed(2)},${c2y.toFixed(2)} ${p2[0].toFixed(2)},${p2[1].toFixed(2)}`;
  }
  return d;
}

export function Sparkline({
  data,
  id,
  stroke = "#22d3ee",
  width = 160,
  height = 52,
  padding = 5,
  strokeWidth = 1.6,
  className,
  showDot = false,
}: SparklineProps) {
  const values = data.length > 0 ? data : [0, 0];
  const min = Math.min(...values);
  const max = Math.max(...values);
  const span = max - min || 1;
  const low = min - span * 0.16;
  const high = max + span * 0.12;
  const range = high - low || 1;
  const innerW = width - padding * 2;
  const innerH = height - padding * 2;

  const points = values.map((value, index) => {
    const x = padding + (index / Math.max(1, values.length - 1)) * innerW;
    const y = padding + (1 - (value - low) / range) * innerH;
    return [x, y] as const;
  });

  const linePath = buildSmoothPath(points);
  const first = points[0];
  const last = points[points.length - 1];
  const areaPath = `${linePath} L ${last[0].toFixed(2)},${(height - padding * 0.4).toFixed(2)} L ${first[0].toFixed(2)},${(height - padding * 0.4).toFixed(2)} Z`;

  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      preserveAspectRatio="none"
      aria-hidden="true"
      className={className}
    >
      <defs>
        <linearGradient id={`${id}-fill`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={stroke} stopOpacity="0.3" />
          <stop offset="100%" stopColor={stroke} stopOpacity="0" />
        </linearGradient>
        <linearGradient id={`${id}-line`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor={stroke} stopOpacity="0.45" />
          <stop offset="55%" stopColor={stroke} stopOpacity="1" />
          <stop offset="100%" stopColor="#5eead4" stopOpacity="0.95" />
        </linearGradient>
      </defs>
      <path d={areaPath} fill={`url(#${id}-fill)`} />
      <path
        d={linePath}
        fill="none"
        stroke={`url(#${id}-line)`}
        strokeWidth={strokeWidth}
        strokeLinecap="round"
        strokeLinejoin="round"
        vectorEffect="non-scaling-stroke"
      />
      {showDot ? (
        <circle
          cx={last[0]}
          cy={last[1]}
          r={2.4}
          fill="#eaffff"
          stroke={stroke}
          strokeWidth={1.8}
          vectorEffect="non-scaling-stroke"
        />
      ) : null}
    </svg>
  );
}
