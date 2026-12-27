const integerFormatter = new Intl.NumberFormat("en-US", {
  maximumFractionDigits: 0,
});

export function formatInteger(value: number): string {
  return integerFormatter.format(Math.round(value));
}

export function formatDecimal(value: number, digits = 1): string {
  return value.toLocaleString("en-US", {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  });
}

export function formatCompact(value: number): string {
  return new Intl.NumberFormat("en-US", {
    notation: "compact",
    maximumFractionDigits: 2,
  }).format(value);
}

export function formatUsdCompact(value: number): string {
  if (value >= 1_000_000_000) return `$${formatDecimal(value / 1_000_000_000, 2)}B`;
  if (value >= 1_000_000) return `$${formatDecimal(value / 1_000_000, 2)}M`;
  if (value >= 1_000) return `$${formatDecimal(value / 1_000, 1)}K`;
  return `$${formatDecimal(value, 2)}`;
}

export function formatUsd(value: number): string {
  return `$${value.toLocaleString("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

export function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

export function formatClock(date: Date): string {
  return date.toLocaleTimeString("en-GB", { hour12: false });
}

export function formatCoord(value: number, axis: "lat" | "lng"): string {
  const hemisphere =
    axis === "lat" ? (value >= 0 ? "N" : "S") : value >= 0 ? "E" : "W";
  return `${Math.abs(value).toFixed(4)}° ${hemisphere}`;
}
