"use client";

import {
  Activity,
  Coins,
  Radio,
  RadioTower,
  RotateCcw,
  ScanLine,
  ShieldCheck,
  TrendingDown,
  TrendingUp,
} from "lucide-react";
import { clamp, formatCoord, formatDecimal, formatInteger } from "@/lib/format";
import type { HubNode } from "@/types/network";
import { AnimatedNumber } from "./AnimatedNumber";
import { Sparkline } from "./Sparkline";

interface TelemetryInspectorProps {
  node: HubNode | null;
  isSpiking: boolean;
  onDelegate: (id: string) => void;
  onPing: (id: string) => void;
  onResetFilters: () => void;
}

const formatOne = (value: number) => formatDecimal(value, 1);
const formatUptime = (value: number) => formatDecimal(value, 3);
const formatRewards = (value: number) => formatInteger(value);

export function TelemetryInspector({
  node,
  isSpiking,
  onDelegate,
  onPing,
  onResetFilters,
}: TelemetryInspectorProps) {
  if (!node) {
    return (
      <aside className="glass-panel flex h-full min-h-[420px] flex-col overflow-hidden rounded-2xl">
        <div className="relative z-10 flex items-center justify-between border-b border-white/[0.06] px-5 py-4">
          <div className="flex items-center gap-2 font-mono text-[10px] uppercase tracking-[0.2em] text-slate-400">
            <ScanLine size={13} aria-hidden="true" className="text-cyan-300" />
            Telemetry inspector
          </div>
          <span className="font-mono text-[9px] uppercase tracking-[0.16em] text-slate-600">
            Standby
          </span>
        </div>
        <div className="relative z-10 flex flex-1 flex-col items-center justify-center px-6 py-10 text-center">
          <div className="flex h-16 w-16 items-center justify-center rounded-2xl border border-cyan-300/15 bg-cyan-300/[0.05] shadow-[0_0_46px_-20px_rgba(0,240,255,0.7)]">
            <ScanLine size={24} aria-hidden="true" className="text-cyan-200/75" />
          </div>
          <h2 className="mt-4 font-display text-[20px] font-medium tracking-[-0.02em] text-white">
            Inspector idle
          </h2>
          <p className="mt-1.5 max-w-xs text-xs leading-relaxed text-slate-500">
            No hub is visible under the current filters. Reset the matrix to
            bring live telemetry back into view.
          </p>
          <button
            type="button"
            onClick={onResetFilters}
            className="mt-5 inline-flex h-9 items-center gap-2 rounded-lg border border-cyan-300/25 bg-cyan-300/[0.08] px-3.5 text-xs font-medium text-cyan-100 transition-colors hover:border-cyan-300/45 hover:bg-cyan-300/[0.14]"
          >
            <RotateCcw size={13} aria-hidden="true" />
            Reset filters
          </button>
        </div>
      </aside>
    );
  }

  const isActive = node.status === "active";
  const baseline = node.latencyHistory[0] ?? node.latencyMs;
  const deltaPct =
    baseline > 0 ? ((node.latencyMs - baseline) / baseline) * 100 : 0;
  const worsening = isSpiking || deltaPct > 1.5;
  const latencyBarPct = clamp((node.latencyMs / 40) * 100, 8, 100);

  return (
    <aside
      aria-labelledby="inspector-title"
      className="glass-panel flex h-full flex-col overflow-hidden rounded-2xl"
    >
      <div
        aria-hidden="true"
        className={`pointer-events-none absolute -right-24 -top-28 h-60 w-60 rounded-full blur-[76px] ${
          isActive ? "bg-cyan-400/[0.13]" : "bg-amber-400/[0.12]"
        }`}
      />

      <div className="relative z-10 flex items-center justify-between gap-3 border-b border-white/[0.06] px-5 py-4">
        <div className="flex items-center gap-2 font-mono text-[10px] uppercase tracking-[0.2em] text-slate-400">
          <ScanLine size={13} aria-hidden="true" className="text-cyan-300" />
          Telemetry inspector
        </div>
        <span className="inline-flex items-center gap-1.5 font-mono text-[9px] uppercase tracking-[0.16em] text-slate-500">
          <span className="relative flex h-1.5 w-1.5">
            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-55" />
            <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-emerald-400" />
          </span>
          Live · 2s
        </span>
      </div>

      <div className="relative z-10 flex flex-1 flex-col p-5">
        <div className="flex items-start justify-between gap-4">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-md border border-white/[0.08] bg-white/[0.035] px-2 py-1 font-mono text-[10px] font-medium tracking-[0.12em] text-cyan-200">
                {node.code}
              </span>
              <span
                className={`inline-flex items-center gap-1.5 rounded-full border px-2 py-0.5 font-mono text-[9px] uppercase tracking-[0.12em] ${
                  isActive
                    ? "border-emerald-300/20 bg-emerald-300/[0.07] text-emerald-200"
                    : "border-amber-300/20 bg-amber-300/[0.07] text-amber-200"
                }`}
              >
                <span
                  className={`h-1.5 w-1.5 rounded-full ${
                    isActive ? "bg-emerald-400" : "soft-pulse bg-amber-400"
                  }`}
                />
                {isActive ? "Active" : "Syncing"}
              </span>
            </div>
            <h2
              id="inspector-title"
              className="mt-3 font-display text-[30px] font-medium leading-none tracking-[-0.035em] text-white"
            >
              {node.city}
            </h2>
            <p className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-1 text-[12px] text-slate-400">
              <span>{node.country}</span>
              <span className="text-slate-600">/</span>
              <span>{node.region}</span>
            </p>
          </div>
          <div className="flex shrink-0 flex-col items-end text-right">
            <span className="font-mono text-[8.5px] uppercase tracking-[0.16em] text-slate-600">
              Node ID
            </span>
            <span className="mt-1 font-mono text-[10.5px] text-slate-300">
              {node.nodeId}
            </span>
            <span className="mt-3 max-w-[140px] truncate rounded-md border border-white/[0.06] bg-white/[0.025] px-2 py-1 font-mono text-[9px] uppercase tracking-[0.1em] text-slate-500">
              {node.operator}
            </span>
          </div>
        </div>

        <div
          className={`mt-5 rounded-2xl border p-4 transition-colors duration-500 ${
            isSpiking
              ? "border-amber-300/25 bg-amber-300/[0.045] shadow-[0_0_46px_-24px_rgba(245,165,36,0.65)]"
              : "border-white/[0.07] bg-white/[0.025]"
          }`}
        >
          <div className="flex items-start justify-between gap-3">
            <div>
              <div className="flex items-center gap-2">
                <span className="font-mono text-[9.5px] uppercase tracking-[0.18em] text-slate-500">
                  Live latency
                </span>
                {isSpiking ? (
                  <span className="inline-flex items-center gap-1 rounded-full border border-amber-300/25 bg-amber-300/[0.09] px-1.5 py-0.5 font-mono text-[8px] uppercase tracking-[0.12em] text-amber-200">
                    <Activity size={9} aria-hidden="true" className="animate-pulse" />
                    Spike
                  </span>
                ) : null}
              </div>
              <div className="mt-2.5 flex items-baseline gap-2">
                <AnimatedNumber
                  value={node.latencyMs}
                  format={formatOne}
                  className={`font-display text-[42px] font-medium leading-none tracking-[-0.045em] tabular-nums ${
                    isSpiking ? "text-amber-100" : "text-white"
                  }`}
                />
                <span className="font-mono text-[11px] text-slate-500">ms</span>
              </div>
            </div>

            <div className="flex flex-col items-end gap-2">
              <span
                className={`inline-flex items-center gap-1 rounded-lg border px-2 py-1 font-mono text-[10px] font-medium tabular-nums ${
                  worsening
                    ? "border-amber-300/25 bg-amber-300/[0.08] text-amber-200"
                    : "border-emerald-300/15 bg-emerald-300/[0.07] text-emerald-200"
                }`}
                title="Latency change across the visible 56-second window"
              >
                {worsening ? (
                  <TrendingUp size={11} aria-hidden="true" />
                ) : (
                  <TrendingDown size={11} aria-hidden="true" />
                )}
                {deltaPct >= 0 ? "+" : ""}
                {formatDecimal(deltaPct, 1)}%
              </span>
              <span className="font-mono text-[8.5px] uppercase tracking-[0.12em] text-slate-600">
                vs 56s ago
              </span>
            </div>
          </div>

          <div className="relative mt-4 h-16 w-full overflow-hidden">
            <Sparkline
              id={`inspector-${node.id}`}
              data={node.latencyHistory}
              stroke={isSpiking ? "#f5a524" : "#22d3ee"}
              width={420}
              height={64}
              padding={5}
              strokeWidth={1.8}
              showDot
              className="h-full w-full"
            />
          </div>
          <div className="relative mt-2 h-1 overflow-hidden rounded-full bg-white/[0.05]">
            <div
              className={`h-full rounded-full transition-[width] duration-700 ${
                isSpiking
                  ? "bg-gradient-to-r from-amber-500 to-amber-300"
                  : "bg-gradient-to-r from-cyan-400 to-emerald-400"
              }`}
              style={{ width: `${latencyBarPct}%` }}
            />
          </div>
          <div className="mt-1.5 flex items-center justify-between font-mono text-[8.5px] uppercase tracking-[0.14em] text-slate-600">
            <span>−56s window</span>
            <span>Now</span>
          </div>
        </div>

        <div className="mt-3 grid grid-cols-3 gap-2">
          <div className="rounded-xl border border-white/[0.06] bg-white/[0.022] px-2.5 py-3">
            <div className="flex items-center justify-between gap-1.5">
              <span className="font-mono text-[8.5px] uppercase tracking-[0.13em] text-slate-500">
                Uptime
              </span>
              <ShieldCheck
                size={12}
                aria-hidden="true"
                className="text-emerald-300/70"
              />
            </div>
            <AnimatedNumber
              value={node.uptimePct}
              format={formatUptime}
              className="mt-2.5 block font-display text-[18px] font-medium leading-none tracking-[-0.03em] text-white tabular-nums"
            />
            <p className="mt-1.5 font-mono text-[8px] uppercase tracking-[0.1em] text-slate-600">
              % · 30d rolling
            </p>
          </div>

          <div className="rounded-xl border border-white/[0.06] bg-white/[0.022] px-2.5 py-3">
            <div className="flex items-center justify-between gap-1.5">
              <span className="font-mono text-[8.5px] uppercase tracking-[0.13em] text-slate-500">
                Throughput
              </span>
              <RadioTower
                size={12}
                aria-hidden="true"
                className={isSpiking ? "text-amber-300/80" : "text-cyan-300/70"}
              />
            </div>
            <AnimatedNumber
              value={node.throughputGbps}
              format={formatOne}
              className="mt-2.5 block font-display text-[18px] font-medium leading-none tracking-[-0.03em] text-white tabular-nums"
            />
            <p className="mt-1.5 font-mono text-[8px] uppercase tracking-[0.1em] text-slate-600">
              Gbps · {isSpiking ? "surge" : "live"}
            </p>
          </div>

          <div className="rounded-xl border border-white/[0.06] bg-white/[0.022] px-2.5 py-3">
            <div className="flex items-center justify-between gap-1.5">
              <span className="font-mono text-[8.5px] uppercase tracking-[0.13em] text-slate-500">
                Rewards
              </span>
              <Coins
                size={12}
                aria-hidden="true"
                className="text-emerald-300/70"
              />
            </div>
            <AnimatedNumber
              value={node.rewards}
              format={formatRewards}
              className="mt-2.5 block font-display text-[18px] font-medium leading-none tracking-[-0.03em] text-white tabular-nums"
            />
            <p className="mt-1.5 font-mono text-[8px] uppercase tracking-[0.1em] text-slate-600">
              AXEUR · epoch 412
            </p>
          </div>
        </div>

        <div className="mt-3 rounded-xl border border-white/[0.06] bg-white/[0.02] px-3.5 py-3">
          <div className="flex items-center justify-between gap-3">
            <span className="text-[11px] font-medium text-slate-400">
              {isActive ? "Cluster synchronization" : "Beacon sync in progress"}
            </span>
            <span
              className={`font-mono text-[10px] tabular-nums ${
                isActive ? "text-emerald-200" : "text-amber-200"
              }`}
            >
              {isActive
                ? "100.0% · synchronized"
                : `${formatDecimal(node.syncProgress, 1)}% · syncing`}
            </span>
          </div>
          <div className="mt-2.5 h-1 overflow-hidden rounded-full bg-white/[0.06]">
            <div
              className={`h-full rounded-full transition-[width] duration-700 ${
                isActive
                  ? "bg-gradient-to-r from-cyan-400 to-emerald-400"
                  : "bg-gradient-to-r from-amber-500 to-amber-300"
              }`}
              style={{
                width: `${clamp(node.syncProgress, 0, 100)}%`,
              }}
            />
          </div>
        </div>

        <dl className="mt-3.5 grid grid-cols-2 gap-x-4 gap-y-3">
          <div>
            <dt className="font-mono text-[8.5px] uppercase tracking-[0.15em] text-slate-600">
              Coordinates
            </dt>
            <dd className="mt-1 font-mono text-[10.5px] text-slate-300">
              {formatCoord(node.lat, "lat")} · {formatCoord(node.lng, "lng")}
            </dd>
          </div>
          <div>
            <dt className="font-mono text-[8.5px] uppercase tracking-[0.15em] text-slate-600">
              Connected peers
            </dt>
            <dd className="mt-1 font-mono text-[10.5px] text-slate-300">
              {node.peers} peers · v4.2.1
            </dd>
          </div>
          <div>
            <dt className="font-mono text-[8.5px] uppercase tracking-[0.15em] text-slate-600">
              Cluster stake
            </dt>
            <dd className="mt-1 font-mono text-[10.5px] text-slate-300">
              {formatDecimal(node.stakedTokens / 1_000_000, 1)}M AXEUR · {node.apy}% APY
            </dd>
          </div>
          <div>
            <dt className="font-mono text-[8.5px] uppercase tracking-[0.15em] text-slate-600">
              Client
            </dt>
            <dd className="mt-1 font-mono text-[10.5px] text-slate-300">
              nexus-node v4.2.1 · stable
            </dd>
          </div>
        </dl>

        <div className="mt-auto flex items-center gap-2.5 pt-5">
          <button
            type="button"
            onClick={() => onDelegate(node.id)}
            className="inline-flex h-11 flex-1 items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-cyan-300 via-cyan-400 to-emerald-400 px-4 text-[13px] font-semibold text-[#021014] shadow-[0_16px_38px_-18px_rgba(0,240,255,0.78)] transition hover:brightness-110 active:scale-[0.99]"
          >
            <Coins size={15} aria-hidden="true" />
            Delegate to node
          </button>
          <button
            type="button"
            onClick={() => onPing(node.id)}
            title={`Ping ${node.city}`}
            className="inline-flex h-11 items-center justify-center gap-2 rounded-xl border border-white/[0.09] bg-white/[0.03] px-4 text-[12.5px] font-medium text-slate-200 transition-colors hover:border-cyan-300/30 hover:bg-cyan-300/[0.07] hover:text-cyan-50"
          >
            <Radio size={14} aria-hidden="true" className="text-cyan-300" />
            Ping
          </button>
        </div>
      </div>
    </aside>
  );
}
