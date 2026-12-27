"use client";

import { motion, useReducedMotion } from "framer-motion";
import {
  Activity,
  Cpu,
  Gauge,
  Landmark,
  TrendingDown,
  TrendingUp,
  Wifi,
} from "lucide-react";
import type { CSSProperties } from "react";
import { KPI_SERIES, TOKEN_PRICE } from "@/data/network";
import {
  formatDecimal,
  formatInteger,
  formatUsdCompact,
} from "@/lib/format";
import type { HubNode } from "@/types/network";
import { AnimatedNumber } from "./AnimatedNumber";
import { Sparkline } from "./Sparkline";

interface KpiGridProps {
  nodes: HubNode[];
  isSpiking: boolean;
}

const formatBandwidth = (value: number) => formatDecimal(value, 1);
const formatLatency = (value: number) => formatDecimal(value, 1);
const formatNodes = (value: number) => formatInteger(value);
const formatTvl = (value: number) => formatUsdCompact(value);

const SPIKE_LATENCY_SERIES = [
  16.8, 17.1, 16.9, 17.4, 17.2, 17.8, 17.5, 18.2, 18.0, 18.6, 18.4, 19.1, 18.8,
  19.8, 19.4, 20.6, 20.2, 21.8, 21.4, 23.6, 24.2, 22.8, 25.1, 24.6,
];

type DeltaTone = "positive" | "warning";

interface KpiCardModel {
  id: string;
  index: string;
  label: string;
  unit: string;
  value: number;
  format: (value: number) => string;
  accent: string;
  icon: React.ReactNode;
  delta: string;
  deltaLabel: string;
  deltaTone: DeltaTone;
  deltaIcon: React.ReactNode;
  sub: string;
  series: readonly number[];
}

export function KpiGrid({ nodes, isSpiking }: KpiGridProps) {
  const reduceMotion = useReducedMotion();

  const totalNodes = nodes.reduce((sum, node) => sum + node.nodeCount, 0);
  const totalBandwidth = nodes.reduce(
    (sum, node) => sum + node.throughputGbps,
    0,
  );
  const totalStaked = nodes.reduce((sum, node) => sum + node.stakedTokens, 0);
  const tvl = totalStaked * TOKEN_PRICE;
  const weightedLatency =
    totalNodes > 0
      ? nodes.reduce((sum, node) => sum + node.latencyMs * node.nodeCount, 0) /
        totalNodes
      : 0;
  const activeHubs = nodes.filter((node) => node.status === "active").length;
  const syncingHubs = nodes.length - activeHubs;

  const cards: KpiCardModel[] = [
    {
      id: "nodes",
      index: "01",
      label: "Total Active Nodes",
      unit: "NODES",
      value: totalNodes,
      format: formatNodes,
      accent: "#22d3ee",
      icon: <Cpu size={18} strokeWidth={1.7} aria-hidden="true" />,
      delta: "+1.8%",
      deltaLabel: "24h",
      deltaTone: "positive",
      deltaIcon: <TrendingUp size={12} aria-hidden="true" />,
      sub:
        nodes.length > 0
          ? `${activeHubs} active hub${activeHubs === 1 ? "" : "s"} · ${syncingHubs} syncing`
          : "No hubs in current view",
      series: KPI_SERIES.nodes,
    },
    {
      id: "bandwidth",
      index: "02",
      label: "Global Bandwidth",
      unit: "Gbps",
      value: totalBandwidth,
      format: formatBandwidth,
      accent: "#38bdf8",
      icon: <Wifi size={18} strokeWidth={1.7} aria-hidden="true" />,
      delta: "+4.2%",
      deltaLabel: "24h",
      deltaTone: "positive",
      deltaIcon: <TrendingUp size={12} aria-hidden="true" />,
      sub:
        totalBandwidth > 0
          ? `Ingress ${formatDecimal(totalBandwidth * 0.57, 1)} · Egress ${formatDecimal(totalBandwidth * 0.43, 1)} Gbps`
          : "No throughput in current view",
      series: KPI_SERIES.bandwidth,
    },
    {
      id: "latency",
      index: "03",
      label: "Avg Latency",
      unit: "ms",
      value: weightedLatency,
      format: formatLatency,
      accent: isSpiking ? "#f5a524" : "#34d399",
      icon: <Gauge size={18} strokeWidth={1.7} aria-hidden="true" />,
      delta: isSpiking ? "+24.6%" : "-3.1%",
      deltaLabel: isSpiking ? "stress test" : "24h",
      deltaTone: isSpiking ? "warning" : "positive",
      deltaIcon: isSpiking ? (
        <Activity size={12} aria-hidden="true" />
      ) : (
        <TrendingDown size={12} aria-hidden="true" />
      ),
      sub:
        totalNodes > 0
          ? `P50 ${formatDecimal(weightedLatency * 0.87, 1)} ms · P99 ${formatDecimal(weightedLatency * 1.62, 1)} ms`
          : "Adjust filters to restore telemetry",
      series: isSpiking ? SPIKE_LATENCY_SERIES : KPI_SERIES.latency,
    },
    {
      id: "tvl",
      index: "04",
      label: "Network TVL",
      unit: "USD",
      value: tvl,
      format: formatTvl,
      accent: "#34d399",
      icon: <Landmark size={18} strokeWidth={1.7} aria-hidden="true" />,
      delta: "+6.8%",
      deltaLabel: "24h",
      deltaTone: "positive",
      deltaIcon: <TrendingUp size={12} aria-hidden="true" />,
      sub:
        totalStaked > 0
          ? `${formatDecimal(totalStaked / 1_000_000, 2)}M AXEUR staked · $${formatDecimal(TOKEN_PRICE, 2)}`
          : "$0.00 staked in current view",
      series: KPI_SERIES.tvl,
    },
  ];

  return (
    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
      {cards.map((card, index) => (
        <motion.article
          key={card.id}
          initial={reduceMotion ? false : { opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{
            duration: 0.55,
            delay: 0.06 + index * 0.06,
            ease: [0.16, 1, 0.3, 1],
          }}
          style={{ "--accent": card.accent } as CSSProperties}
          className="accent-card glass-panel group relative flex min-w-0 flex-col overflow-hidden rounded-2xl p-5 transition-[transform,border-color] duration-300 hover:-translate-y-0.5 hover:border-white/[0.14]"
        >
          <div className="relative z-10 flex items-start justify-between gap-3">
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h3 className="font-mono text-[10px] font-medium uppercase tracking-[0.18em] text-slate-400">
                  {card.label}
                </h3>
                <span className="font-mono text-[9px] text-slate-600">
                  {card.index}
                </span>
              </div>
              <div className="mt-3.5 flex flex-wrap items-baseline gap-x-2 gap-y-1">
                <AnimatedNumber
                  value={card.value}
                  format={card.format}
                  className="font-display text-[34px] font-medium leading-none tracking-[-0.04em] text-white tabular-nums sm:text-[36px]"
                />
                <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-slate-500">
                  {card.unit}
                </span>
              </div>
            </div>
            <span
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border"
              style={{
                color: card.accent,
                borderColor: `${card.accent}2e`,
                backgroundColor: `${card.accent}12`,
                boxShadow: `0 0 28px -14px ${card.accent}`,
              }}
            >
              {card.icon}
            </span>
          </div>

          <div className="relative z-10 mt-5 flex items-end justify-between gap-3">
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <span
                  className={`inline-flex items-center gap-1 rounded-md border px-1.5 py-0.5 font-mono text-[10px] font-medium ${
                    card.deltaTone === "warning"
                      ? "border-amber-300/25 bg-amber-300/[0.08] text-amber-200"
                      : "border-emerald-300/15 bg-emerald-300/[0.07] text-emerald-200"
                  }`}
                >
                  {card.deltaIcon}
                  {card.delta}
                </span>
                <span className="font-mono text-[9px] uppercase tracking-[0.12em] text-slate-600">
                  {card.deltaLabel}
                </span>
              </div>
              <p
                className="mt-2 truncate text-[11px] text-slate-500"
                title={card.sub}
              >
                {card.sub}
              </p>
            </div>
            <Sparkline
              id={`kpi-${card.id}`}
              data={card.series}
              stroke={card.accent}
              width={128}
              height={48}
              className="h-11 w-[104px] shrink-0 opacity-95 sm:w-[112px]"
            />
          </div>
        </motion.article>
      ))}
    </div>
  );
}
