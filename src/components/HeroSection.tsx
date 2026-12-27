"use client";

import { motion, useReducedMotion } from "framer-motion";
import {
  Activity,
  ArrowRight,
  Coins,
  Globe2,
  ShieldCheck,
  Sparkles,
  Zap,
} from "lucide-react";
import { useMemo } from "react";
import {
  BASE_NODES,
  EPOCH,
  SPIKE_DURATION_MS,
  TOKEN_CHANGE_PCT,
  TOKEN_PRICE,
} from "@/data/network";
import { clamp, formatDecimal, formatInteger } from "@/lib/format";
import type { HubNode } from "@/types/network";
import { AnimatedNumber } from "./AnimatedNumber";
import { KpiGrid } from "./KpiGrid";

interface HeroSectionProps {
  visibleNodes: HubNode[];
  blockHeight: number;
  isSpiking: boolean;
  spikeRemaining: number;
  onSpike: () => void;
}

const TOTAL_HUBS = BASE_NODES.length;
const TOTAL_PHYSICAL_NODES = BASE_NODES.reduce(
  (sum, node) => sum + node.nodeCount,
  0,
);
const SPIKE_SECONDS = SPIKE_DURATION_MS / 1000;
const formatUptimePct = (value: number) => `${formatDecimal(value, 3)}%`;

export function HeroSection({
  visibleNodes,
  blockHeight,
  isSpiking,
  spikeRemaining,
  onSpike,
}: HeroSectionProps) {
  const reduceMotion = useReducedMotion();

  const stats = useMemo(() => {
    const totalNodes = visibleNodes.reduce(
      (sum, node) => sum + node.nodeCount,
      0,
    );
    const bandwidth = visibleNodes.reduce(
      (sum, node) => sum + node.throughputGbps,
      0,
    );
    const latency =
      totalNodes > 0
        ? visibleNodes.reduce(
            (sum, node) => sum + node.latencyMs * node.nodeCount,
            0,
          ) / totalNodes
        : 0;
    const uptime =
      totalNodes > 0
        ? visibleNodes.reduce(
            (sum, node) => sum + node.uptimePct * node.nodeCount,
            0,
          ) / totalNodes
        : 0;
    const activeHubs = visibleNodes.filter(
      (node) => node.status === "active",
    ).length;
    return {
      totalNodes,
      bandwidth,
      latency,
      uptime,
      activeHubs,
      syncingHubs: visibleNodes.length - activeHubs,
    };
  }, [visibleNodes]);

  const hasVisible = visibleNodes.length > 0;
  const syncingOnly = hasVisible && stats.activeHubs === 0;
  const healthLabel = isSpiking
    ? "Stress test"
    : !hasVisible
      ? "No hubs in view"
      : syncingOnly
        ? "Syncing coverage"
        : stats.syncingHubs > 0
          ? "Operational"
          : "All hubs active";
  const warningTone = isSpiking || syncingOnly;
  const badgeClass = warningTone
    ? "border-amber-300/25 bg-amber-300/[0.09] text-amber-200"
    : !hasVisible
      ? "border-white/[0.08] bg-white/[0.03] text-slate-400"
      : "border-emerald-300/20 bg-emerald-300/[0.07] text-emerald-200";
  const dotClass = warningTone
    ? "bg-amber-400"
    : !hasVisible
      ? "bg-slate-500"
      : "bg-emerald-400";

  const latencyBar = hasVisible
    ? clamp((stats.latency / 48) * 100, 6, 100)
    : 0;
  const throughputBar = hasVisible
    ? clamp((stats.bandwidth / 1340) * 100, 4, 100)
    : 0;
  const coverageBar = hasVisible
    ? (stats.activeHubs / visibleNodes.length) * 100
    : 0;

  return (
    <section
      id="overview"
      aria-labelledby="hero-title"
      className="scroll-mt-24"
    >
      <motion.div
        initial={reduceMotion ? false : { opacity: 0, y: 18 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.65, ease: [0.16, 1, 0.3, 1] }}
        className="glass-panel relative overflow-hidden rounded-[28px] p-6 sm:p-8 lg:p-10"
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-24 -top-28 h-[380px] w-[380px] rounded-full bg-cyan-400/[0.11] blur-[110px]"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-32 left-1/4 h-[320px] w-[420px] rounded-full bg-emerald-400/[0.075] blur-[110px]"
        />

        <div className="relative z-10 grid gap-9 lg:grid-cols-12 lg:items-center lg:gap-8">
          <div className="lg:col-span-7 xl:col-span-8">
            <div className="inline-flex flex-wrap items-center gap-2 rounded-full border border-cyan-300/20 bg-cyan-300/[0.055] px-3 py-1.5 font-mono text-[9.5px] uppercase tracking-[0.17em] text-cyan-50/90 shadow-[0_0_34px_-18px_rgba(0,240,255,0.85)]">
              <span className="relative flex h-1.5 w-1.5">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-cyan-300 opacity-65" />
                <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-cyan-300" />
              </span>
              Live mesh
              <span className="h-3 w-px bg-white/10" />
              <span className="text-slate-400">
                {TOTAL_HUBS} hubs · {formatInteger(TOTAL_PHYSICAL_NODES)} nodes
              </span>
            </div>

            <h1
              id="hero-title"
              className="mt-5 max-w-[820px] font-display text-[40px] font-medium leading-[1.02] tracking-[-0.045em] text-white sm:text-[54px] lg:text-[58px] xl:text-[66px]"
            >
              The physical internet,
              <span className="block text-gradient">
                measured in real time.
              </span>
            </h1>

            <p className="mt-5 max-w-2xl text-[13.5px] leading-relaxed text-slate-400 sm:text-[14.5px]">
              AXEUR turns real-world infrastructure into verifiable on-chain
              capacity. Monitor {formatInteger(TOTAL_PHYSICAL_NODES)} nodes
              across {TOTAL_HUBS} global hubs, model delegation yield, and
              stress-test the mesh from one institutional terminal.
            </p>

            <div className="mt-7 flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center">
              <button
                type="button"
                onClick={onSpike}
                disabled={isSpiking}
                title={
                  isSpiking
                    ? "A synthetic stress test is already running"
                    : `Inject a ${SPIKE_SECONDS}-second synthetic traffic spike across every hub`
                }
                className={`group relative inline-flex h-12 w-full items-center justify-center gap-2 overflow-hidden rounded-xl px-5 text-[13.5px] font-semibold transition sm:w-auto sm:min-w-[246px] ${
                  isSpiking
                    ? "cursor-not-allowed border border-amber-300/35 bg-amber-300/[0.09] text-amber-100 shadow-[0_0_46px_-22px_rgba(245,165,36,0.85)]"
                    : "bg-gradient-to-r from-cyan-300 via-cyan-400 to-emerald-400 text-[#021014] shadow-[0_18px_48px_-18px_rgba(0,240,255,0.85)] hover:brightness-110 active:scale-[0.995]"
                }`}
              >
                {isSpiking ? (
                  <Activity
                    size={16}
                    aria-hidden="true"
                    className="animate-pulse"
                  />
                ) : (
                  <Zap size={16} aria-hidden="true" />
                )}
                <span className="tabular-nums">
                  {isSpiking
                    ? `Spike active · ${spikeRemaining}s`
                    : "Simulate Network Spike"}
                </span>
                {!isSpiking ? (
                  <>
                    <ArrowRight
                      size={15}
                      aria-hidden="true"
                      className="transition-transform group-hover:translate-x-0.5"
                    />
                    <span
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-y-0 -left-1/3 w-1/3 -skew-x-12 bg-white/25 opacity-0 transition-all duration-600 group-hover:left-[115%] group-hover:opacity-100"
                    />
                  </>
                ) : null}
              </button>

              <a
                href="#nodes"
                className="inline-flex h-12 items-center justify-center gap-2 rounded-xl border border-white/[0.1] bg-white/[0.03] px-5 text-[13px] font-medium text-slate-200 transition-colors hover:border-cyan-300/30 hover:bg-cyan-300/[0.06] hover:text-cyan-50"
              >
                <Globe2
                  size={15}
                  aria-hidden="true"
                  className="text-cyan-300/80"
                />
                Explore hub matrix
              </a>
            </div>

            <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-[11px] text-slate-500">
              <span className="inline-flex items-center gap-1.5">
                <ShieldCheck
                  size={12}
                  aria-hidden="true"
                  className="text-emerald-300/75"
                />
                Simulated mainnet · no real funds
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Activity
                  size={12}
                  aria-hidden="true"
                  className="text-cyan-300/70"
                />
                {SPIKE_SECONDS}s synthetic stress burst
              </span>
            </div>

            <div className="mt-6 flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-2 rounded-xl border border-white/[0.08] bg-white/[0.03] px-3 py-2 font-mono text-[10.5px] text-slate-400">
                <span className="relative flex h-1.5 w-1.5">
                  <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-cyan-300 opacity-50" />
                  <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-cyan-300" />
                </span>
                Block
                <span className="font-medium text-white tabular-nums">
                  #{formatInteger(blockHeight)}
                </span>
              </span>
              <span className="inline-flex items-center gap-2 rounded-xl border border-white/[0.08] bg-white/[0.03] px-3 py-2 font-mono text-[10.5px] text-slate-400">
                <Coins
                  size={12}
                  aria-hidden="true"
                  className="text-amber-300/80"
                />
                AXEUR
                <span className="font-medium text-white tabular-nums">
                  ${formatDecimal(TOKEN_PRICE, 2)}
                </span>
                <span className="text-emerald-300 tabular-nums">
                  +{formatDecimal(TOKEN_CHANGE_PCT, 2)}%
                </span>
              </span>
              <span className="inline-flex items-center gap-2 rounded-xl border border-white/[0.08] bg-white/[0.03] px-3 py-2 font-mono text-[10.5px] text-slate-400">
                <Sparkles
                  size={12}
                  aria-hidden="true"
                  className="text-cyan-300/80"
                />
                Epoch
                <span className="font-medium text-white tabular-nums">
                  {EPOCH}
                </span>
              </span>
            </div>
          </div>

          <div className="lg:col-span-5 xl:col-span-4">
            <div className="glass-inset relative overflow-hidden rounded-2xl p-5 sm:p-6">
              <div
                aria-hidden="true"
                className={`pointer-events-none absolute -right-16 -top-20 h-48 w-48 rounded-full blur-[70px] ${
                  warningTone ? "bg-amber-400/[0.12]" : "bg-cyan-400/[0.12]"
                }`}
              />

              <div className="relative z-10 flex items-center justify-between gap-3">
                <div className="flex items-center gap-2 font-mono text-[9.5px] uppercase tracking-[0.18em] text-slate-400">
                  <Activity
                    size={13}
                    aria-hidden="true"
                    className={
                      warningTone ? "text-amber-300" : "text-cyan-300"
                    }
                  />
                  Mesh health
                </div>
                <span
                  className={`inline-flex items-center gap-1.5 rounded-full border px-2 py-0.5 font-mono text-[9px] uppercase tracking-[0.12em] ${badgeClass}`}
                >
                  <span
                    className={`h-1.5 w-1.5 rounded-full ${dotClass} ${
                      isSpiking ? "soft-pulse" : ""
                    }`}
                  />
                  {healthLabel}
                </span>
              </div>

              <div className="relative z-10 mt-5">
                <p className="font-mono text-[9px] uppercase tracking-[0.16em] text-slate-500">
                  Weighted uptime · 30d
                </p>
                <div className="mt-1.5 flex items-baseline gap-2">
                  {hasVisible ? (
                    <AnimatedNumber
                      value={stats.uptime}
                      format={formatUptimePct}
                      className="font-display text-[40px] font-medium leading-none tracking-[-0.045em] text-white tabular-nums"
                    />
                  ) : (
                    <span className="font-display text-[40px] font-medium leading-none tracking-[-0.045em] text-slate-600">
                      —
                    </span>
                  )}
                </div>
                <p className="mt-2 text-[11px] text-slate-500">
                  {hasVisible
                    ? `${visibleNodes.length} hub${
                        visibleNodes.length === 1 ? "" : "s"
                      } in view · ${formatInteger(stats.totalNodes)} physical nodes`
                    : "No hubs match the active region and status filters"}
                </p>
              </div>

              <div className="relative z-10 mt-5 space-y-3.5">
                <div>
                  <div className="flex items-center justify-between gap-3 text-[11px]">
                    <span className="text-slate-400">Avg latency</span>
                    <span
                      className={`font-mono text-[11.5px] tabular-nums ${
                        isSpiking ? "text-amber-200" : "text-slate-100"
                      }`}
                    >
                      {hasVisible
                        ? `${formatDecimal(stats.latency, 1)} ms`
                        : "—"}
                    </span>
                  </div>
                  <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-white/[0.055]">
                    <div
                      className={`h-full rounded-full transition-[width] duration-700 ${
                        isSpiking
                          ? "bg-gradient-to-r from-amber-500 to-amber-300"
                          : "bg-gradient-to-r from-cyan-400 to-emerald-400"
                      }`}
                      style={{ width: `${latencyBar}%` }}
                    />
                  </div>
                </div>

                <div>
                  <div className="flex items-center justify-between gap-3 text-[11px]">
                    <span className="text-slate-400">Global throughput</span>
                    <span className="font-mono text-[11.5px] text-slate-100 tabular-nums">
                      {hasVisible
                        ? `${formatDecimal(stats.bandwidth, 1)} Gbps`
                        : "—"}
                    </span>
                  </div>
                  <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-white/[0.055]">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-sky-400 to-cyan-300 transition-[width] duration-700"
                      style={{ width: `${throughputBar}%` }}
                    />
                  </div>
                </div>

                <div>
                  <div className="flex items-center justify-between gap-3 text-[11px]">
                    <span className="text-slate-400">
                      Active hub coverage
                    </span>
                    <span className="font-mono text-[11.5px] text-slate-100 tabular-nums">
                      {hasVisible
                        ? `${stats.activeHubs}/${visibleNodes.length} hubs`
                        : "—"}
                    </span>
                  </div>
                  <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-white/[0.055]">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-emerald-400 to-cyan-300 transition-[width] duration-700"
                      style={{ width: `${coverageBar}%` }}
                    />
                  </div>
                </div>
              </div>

              <div className="relative z-10 mt-5 flex items-center justify-between gap-3 border-t border-white/[0.06] pt-3.5 font-mono text-[9px] uppercase tracking-[0.14em] text-slate-600">
                <span className="inline-flex items-center gap-1.5">
                  <span
                    className={`soft-pulse h-1.5 w-1.5 rounded-full ${
                      warningTone ? "bg-amber-400" : "bg-cyan-400"
                    }`}
                  />
                  Live telemetry
                </span>
                <span>2s refresh · Epoch {EPOCH}</span>
              </div>
            </div>
          </div>
        </div>
      </motion.div>

      <div className="mt-4 sm:mt-5">
        <KpiGrid nodes={visibleNodes} isSpiking={isSpiking} />
      </div>
    </section>
  );
}
