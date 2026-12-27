"use client";

import {
  Activity,
  Crosshair,
  Globe2,
  MousePointer2,
  Pause,
  Play,
} from "lucide-react";
import type { HubNode } from "@/types/network";
import { GlobeStage } from "./GlobeStage";

interface GlobePanelProps {
  visibleNodes: HubNode[];
  selectedId: string | null;
  isSpiking: boolean;
  spikeSignal: number;
  autoRotate: boolean;
  focusKey: number;
  onSelect: (id: string) => void;
  onToggleAutoRotate: () => void;
  onResetView: () => void;
}

export function GlobePanel({
  visibleNodes,
  selectedId,
  isSpiking,
  spikeSignal,
  autoRotate,
  focusKey,
  onSelect,
  onToggleAutoRotate,
  onResetView,
}: GlobePanelProps) {
  return (
    <section
      aria-labelledby="globe-panel-title"
      className="glass-panel flex h-full flex-col overflow-hidden rounded-2xl"
    >
      <div className="relative z-10 flex flex-wrap items-center justify-between gap-3 border-b border-white/[0.06] px-5 py-4">
        <div className="min-w-0">
          <div className="flex items-center gap-2 font-mono text-[10px] uppercase tracking-[0.2em] text-cyan-300/75">
            <Globe2 size={12} aria-hidden="true" />
            Global topology
          </div>
          <div className="mt-1.5 flex flex-wrap items-baseline gap-x-2.5 gap-y-1">
            <h2
              id="globe-panel-title"
              className="font-display text-[22px] font-medium tracking-[-0.03em] text-white"
            >
              AXEUR Mesh / Mainnet
            </h2>
            <span className="font-mono text-[10px] text-slate-500">
              8 hubs · 5 regions · 9 corridors
            </span>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <span
            className={`inline-flex h-8 items-center gap-1.5 rounded-lg border px-2.5 font-mono text-[9px] uppercase tracking-[0.14em] ${
              isSpiking
                ? "border-amber-300/25 bg-amber-300/[0.09] text-amber-200"
                : "border-emerald-300/20 bg-emerald-300/[0.06] text-emerald-200"
            }`}
          >
            {isSpiking ? (
              <Activity size={11} aria-hidden="true" className="animate-pulse" />
            ) : (
              <span className="relative flex h-1.5 w-1.5">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-55" />
                <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-emerald-400" />
              </span>
            )}
            {isSpiking ? "Stress test" : "Live mesh"}
          </span>

          <button
            type="button"
            onClick={onToggleAutoRotate}
            aria-label={autoRotate ? "Pause globe rotation" : "Resume globe rotation"}
            aria-pressed={!autoRotate}
            title={autoRotate ? "Pause globe rotation" : "Resume globe rotation"}
            className="flex h-8 w-8 items-center justify-center rounded-lg border border-white/[0.08] bg-white/[0.03] text-slate-300 transition-colors hover:border-cyan-300/30 hover:bg-cyan-300/[0.08] hover:text-cyan-100"
          >
            {autoRotate ? (
              <Pause size={13} aria-hidden="true" />
            ) : (
              <Play size={13} aria-hidden="true" />
            )}
          </button>
          <button
            type="button"
            onClick={onResetView}
            disabled={!selectedId}
            aria-label="Recenter globe on selected hub"
            title="Recenter selected hub"
            className="flex h-8 w-8 items-center justify-center rounded-lg border border-white/[0.08] bg-white/[0.03] text-slate-300 transition-colors hover:border-cyan-300/30 hover:bg-cyan-300/[0.08] hover:text-cyan-100 disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:border-white/[0.08] disabled:hover:bg-white/[0.03] disabled:hover:text-slate-300"
          >
            <Crosshair size={14} aria-hidden="true" />
          </button>
        </div>
      </div>

      <div className="globe-shell relative min-h-[470px] flex-1 overflow-hidden sm:min-h-[540px] xl:min-h-[600px]">
        <GlobeStage
          nodes={visibleNodes}
          selectedId={selectedId}
          onSelect={onSelect}
          spikeSignal={spikeSignal}
          isSpiking={isSpiking}
          autoRotate={autoRotate}
          focusKey={focusKey}
        />

        <div
          aria-hidden="true"
          className="globe-vignette pointer-events-none absolute inset-0 z-[6]"
        />

        <div className="pointer-events-none absolute left-4 top-4 z-10 sm:left-5 sm:top-5">
          <div className="inline-flex items-center gap-2 rounded-lg border border-white/[0.07] bg-[#05090f]/70 px-2.5 py-1.5 font-mono text-[9px] uppercase tracking-[0.14em] text-slate-400 backdrop-blur-md">
            <span className="h-1.5 w-1.5 rounded-full bg-cyan-300 shadow-[0_0_10px_rgba(0,240,255,0.9)]" />
            {visibleNodes.length === 8
              ? "8 hubs in view"
              : `${visibleNodes.length} / 8 hubs in view`}
          </div>
        </div>

        <div className="pointer-events-none absolute inset-x-4 bottom-4 z-10 flex flex-col gap-2.5 sm:inset-x-5 sm:bottom-5 sm:flex-row sm:items-end sm:justify-between">
          <div className="flex w-fit flex-wrap items-center gap-x-3.5 gap-y-1.5 rounded-xl border border-white/[0.07] bg-[#05090f]/66 px-3 py-2 font-mono text-[9px] uppercase tracking-[0.12em] text-slate-400 backdrop-blur-md">
            <span className="inline-flex items-center gap-1.5">
              <span className="h-1.5 w-1.5 rounded-full bg-cyan-400 shadow-[0_0_8px_rgba(0,240,255,0.9)]" />
              Active
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-1.5 w-1.5 rounded-full bg-amber-400" />
              Syncing
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-full border border-emerald-300" />
              Selected
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-px w-4 bg-gradient-to-r from-cyan-400/20 to-cyan-300" />
              Live route
            </span>
          </div>

          <div className="inline-flex w-fit items-center gap-1.5 rounded-lg border border-white/[0.06] bg-[#05090f]/60 px-2.5 py-1.5 font-mono text-[9px] uppercase tracking-[0.12em] text-slate-500 backdrop-blur-md">
            <MousePointer2 size={11} aria-hidden="true" />
            <span className="hidden sm:inline">Drag to rotate ·</span>
            <span>Click a node to inspect</span>
          </div>
        </div>
      </div>
    </section>
  );
}
