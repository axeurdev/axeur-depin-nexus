"use client";

import { Coins, Globe2, Network, RotateCcw } from "lucide-react";
import { REGION_FILTERS, STATUS_FILTERS } from "@/data/network";
import { clamp, formatDecimal, formatInteger } from "@/lib/format";
import type {
  HubNode,
  RegionFilter,
  StatusFilter,
} from "@/types/network";

interface NodeMatrixProps {
  nodes: HubNode[];
  allNodes: HubNode[];
  selectedId: string | null;
  regionFilter: RegionFilter;
  statusFilter: StatusFilter;
  onRegionChange: (region: RegionFilter) => void;
  onStatusChange: (status: StatusFilter) => void;
  onResetFilters: () => void;
  onSelect: (id: string) => void;
  onDelegate: (id: string) => void;
}

function latencyTone(latency: number): {
  text: string;
  bar: string;
} {
  if (latency < 15) {
    return { text: "text-emerald-200", bar: "bg-emerald-400/80" };
  }
  if (latency < 25) {
    return { text: "text-cyan-100", bar: "bg-cyan-300/80" };
  }
  return { text: "text-amber-200", bar: "bg-amber-400/80" };
}

export function NodeMatrix({
  nodes,
  allNodes,
  selectedId,
  regionFilter,
  statusFilter,
  onRegionChange,
  onStatusChange,
  onResetFilters,
  onSelect,
  onDelegate,
}: NodeMatrixProps) {
  const countForRegion = (region: RegionFilter) =>
    allNodes.filter(
      (node) =>
        (region === "all" || node.regionKey === region) &&
        (statusFilter === "all" || node.status === statusFilter),
    ).length;

  const countForStatus = (status: StatusFilter) =>
    allNodes.filter(
      (node) =>
        (status === "all" || node.status === status) &&
        (regionFilter === "all" || node.regionKey === regionFilter),
    ).length;

  const activeRegionLabel =
    REGION_FILTERS.find((item) => item.value === regionFilter)?.label ??
    "All Regions";
  const activeStatusLabel =
    STATUS_FILTERS.find((item) => item.value === statusFilter)?.label ?? "All";

  const cellBase =
    "border-y px-3 py-3.5 transition-colors first:rounded-l-xl first:border-l last:rounded-r-xl last:border-r";

  return (
    <div className="glass-panel overflow-hidden rounded-2xl">
      <div className="relative z-10 flex flex-col gap-4 border-b border-white/[0.06] p-5 sm:p-6 xl:flex-row xl:items-center xl:justify-between">
        <div className="min-w-0">
          <div className="flex items-center gap-2 font-mono text-[10px] uppercase tracking-[0.2em] text-cyan-300/75">
            <Network size={12} aria-hidden="true" />
            Hub telemetry
          </div>
          <div className="mt-2 flex flex-wrap items-baseline gap-x-3 gap-y-1">
            <h2
              id="node-matrix-title"
              className="font-display text-[24px] font-medium tracking-[-0.03em] text-white"
            >
              Node matrix
            </h2>
            <p className="text-[12px] text-slate-500">
              Showing{" "}
              <span className="font-mono text-slate-300">{nodes.length}</span>{" "}
              of {allNodes.length} hubs · click a row to inspect
            </p>
          </div>
        </div>

        <div className="flex flex-col gap-2.5 lg:flex-row lg:flex-wrap lg:items-center xl:justify-end">
          <div
            role="group"
            aria-label="Filter hubs by region"
            className="flex flex-wrap items-center gap-1.5"
          >
            {REGION_FILTERS.map((region) => {
              const isActive = regionFilter === region.value;
              return (
                <button
                  key={region.value}
                  type="button"
                  aria-pressed={isActive}
                  onClick={() => onRegionChange(region.value)}
                  className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-[11.5px] font-medium transition-all ${
                    isActive
                      ? "border-cyan-300/30 bg-cyan-300/[0.1] text-cyan-50 shadow-[0_0_26px_-14px_rgba(0,240,255,0.9)]"
                      : "border-white/[0.07] bg-white/[0.02] text-slate-400 hover:border-white/[0.16] hover:bg-white/[0.04] hover:text-slate-100"
                  }`}
                >
                  {region.label}
                  <span
                    className={`rounded px-1 py-0.5 font-mono text-[9px] tabular-nums ${
                      isActive
                        ? "bg-cyan-300/15 text-cyan-200"
                        : "bg-white/[0.045] text-slate-500"
                    }`}
                  >
                    {countForRegion(region.value)}
                  </span>
                </button>
              );
            })}
          </div>

          <div
            role="group"
            aria-label="Filter hubs by status"
            className="flex w-fit items-center gap-0.5 rounded-xl border border-white/[0.07] bg-black/25 p-1"
          >
            {STATUS_FILTERS.map((status) => {
              const isActive = statusFilter === status.value;
              const activeTone =
                status.value === "syncing"
                  ? "border-amber-300/25 bg-amber-300/[0.1] text-amber-100"
                  : status.value === "active"
                    ? "border-emerald-300/25 bg-emerald-300/[0.1] text-emerald-100"
                    : "border-white/[0.1] bg-white/[0.07] text-white";
              return (
                <button
                  key={status.value}
                  type="button"
                  aria-pressed={isActive}
                  onClick={() => onStatusChange(status.value)}
                  className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-[11px] font-medium transition-colors ${
                    isActive
                      ? activeTone
                      : "border-transparent text-slate-400 hover:text-slate-100"
                  }`}
                >
                  {status.label}
                  <span className="font-mono text-[9px] text-slate-500 tabular-nums">
                    {countForStatus(status.value)}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      <div className="custom-scrollbar relative z-10 overflow-x-auto px-2 pb-3 pt-2 sm:px-3 sm:pb-4">
        {nodes.length === 0 ? (
          <div className="mx-1 my-2 flex min-h-[320px] flex-col items-center justify-center rounded-2xl border border-dashed border-white/[0.09] bg-white/[0.015] px-6 py-12 text-center">
            <div className="relative flex h-16 w-16 items-center justify-center rounded-2xl border border-cyan-300/15 bg-cyan-300/[0.05] shadow-[0_0_40px_-18px_rgba(0,240,255,0.7)]">
              <Globe2 size={25} aria-hidden="true" className="text-cyan-200/80" />
              <span className="absolute -right-1 -top-1 flex h-5 w-5 items-center justify-center rounded-full border border-amber-300/30 bg-[#0b0d12] font-mono text-[10px] text-amber-300">
                0
              </span>
            </div>
            <h3 className="mt-4 font-display text-[19px] font-medium tracking-[-0.02em] text-white">
              No hubs match this filter
            </h3>
            <p className="mt-1.5 max-w-sm text-xs leading-relaxed text-slate-500">
              There are no <span className="text-slate-300">{activeStatusLabel.toLowerCase()}</span>{" "}
              hubs in <span className="text-slate-300">{activeRegionLabel}</span>{" "}
              right now. Clear the filters to bring the full mesh back into view.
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
        ) : (
          <table className="w-full min-w-[940px] border-separate border-spacing-y-1.5 text-left">
            <caption className="sr-only">
              AXEUR hub telemetry. Filter by region and status using the controls above the table.
            </caption>
            <thead>
              <tr className="font-mono text-[9.5px] uppercase tracking-[0.17em] text-slate-500">
                <th scope="col" className="px-3 pb-2 pt-2 font-medium">
                  Hub / operator
                </th>
                <th scope="col" className="px-3 pb-2 pt-2 font-medium">
                  Status
                </th>
                <th scope="col" className="px-3 pb-2 pt-2 font-medium">
                  Region
                </th>
                <th scope="col" className="px-3 pb-2 pt-2 text-right font-medium">
                  Cluster
                </th>
                <th scope="col" className="px-3 pb-2 pt-2 text-right font-medium">
                  Latency
                </th>
                <th scope="col" className="px-3 pb-2 pt-2 text-right font-medium">
                  Throughput
                </th>
                <th scope="col" className="px-3 pb-2 pt-2 text-right font-medium">
                  Uptime
                </th>
                <th scope="col" className="px-3 pb-2 pt-2 text-right font-medium">
                  Rewards
                </th>
                <th scope="col" className="w-[48px] px-2 pb-2 pt-2 text-right font-medium">
                  <span className="sr-only">Delegate</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {nodes.map((node) => {
                const isSelected = node.id === selectedId;
                const isActive = node.status === "active";
                const tone = latencyTone(node.latencyMs);
                const statusColor = isActive ? "#34d399" : "#f5a524";
                const rowTone = isSelected
                  ? "border-cyan-300/25 bg-cyan-300/[0.065] group-hover:bg-cyan-300/[0.085]"
                  : "border-white/[0.055] bg-white/[0.022] group-hover:bg-white/[0.045]";
                const barWidth = `${clamp((node.latencyMs / 40) * 100, 14, 100)}%`;

                return (
                  <tr
                    key={node.id}
                    tabIndex={0}
                    aria-label={`Inspect ${node.city} hub`}
                    onClick={() => onSelect(node.id)}
                    onKeyDown={(event) => {
                      if (event.target !== event.currentTarget) return;
                      if (event.key === "Enter" || event.key === " ") {
                        event.preventDefault();
                        onSelect(node.id);
                      }
                    }}
                    className="group cursor-pointer outline-none focus-visible:[&>td]:border-cyan-300/50"
                  >
                    <td className={`${cellBase} ${rowTone}`}>
                      <div className="flex items-center gap-3">
                        <span
                          className={`relative flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border font-mono text-[10px] font-semibold tracking-[0.08em] ${
                            isSelected
                              ? "border-cyan-300/35 bg-cyan-300/10 text-cyan-100 shadow-[0_0_26px_-10px_rgba(0,240,255,0.85)]"
                              : "border-white/[0.08] bg-white/[0.03] text-slate-300"
                          }`}
                        >
                          {node.code}
                          <span
                            className="absolute -right-0.5 -top-0.5 h-2.5 w-2.5 rounded-full ring-2 ring-[#0a1018]"
                            style={{ backgroundColor: statusColor }}
                          />
                        </span>
                        <span className="min-w-0">
                          <span className="flex items-center gap-2">
                            <span className="truncate text-[13.5px] font-semibold text-slate-100">
                              {node.city}
                            </span>
                            {isSelected ? (
                              <span className="rounded border border-cyan-300/20 bg-cyan-300/10 px-1.5 py-0.5 font-mono text-[8px] uppercase tracking-[0.14em] text-cyan-200">
                                Inspecting
                              </span>
                            ) : null}
                          </span>
                          <span className="mt-0.5 block truncate text-[11px] text-slate-500">
                            {node.country} ·{" "}
                            <span className="font-mono text-[10px] text-slate-600">
                              {node.nodeId}
                            </span>
                          </span>
                        </span>
                      </div>
                    </td>

                    <td className={`${cellBase} ${rowTone}`}>
                      <span
                        className={`inline-flex items-center gap-1.5 rounded-full border px-2 py-1 font-mono text-[9.5px] uppercase tracking-[0.1em] ${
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
                    </td>

                    <td className={`${cellBase} ${rowTone}`}>
                      <span className="text-[12px] text-slate-300">
                        {node.region}
                      </span>
                    </td>

                    <td className={`${cellBase} ${rowTone} text-right`}>
                      <span className="font-mono text-[12.5px] text-slate-200 tabular-nums">
                        {formatInteger(node.nodeCount)}
                      </span>
                    </td>

                    <td className={`${cellBase} ${rowTone}`}>
                      <div className="flex items-center justify-end gap-2.5">
                        <span className="hidden h-1 w-14 overflow-hidden rounded-full bg-white/[0.06] xl:block">
                          <span
                            className={`block h-full rounded-full ${tone.bar}`}
                            style={{ width: barWidth }}
                          />
                        </span>
                        <span
                          className={`whitespace-nowrap font-mono text-[12.5px] tabular-nums ${tone.text}`}
                        >
                          {formatDecimal(node.latencyMs, 1)}
                          <span className="ml-0.5 text-[9px] text-slate-600">
                            ms
                          </span>
                        </span>
                      </div>
                    </td>

                    <td className={`${cellBase} ${rowTone} text-right`}>
                      <span className="whitespace-nowrap font-mono text-[12.5px] text-slate-200 tabular-nums">
                        {formatDecimal(node.throughputGbps, 1)}
                        <span className="ml-0.5 text-[9px] text-slate-600">
                          Gbps
                        </span>
                      </span>
                    </td>

                    <td className={`${cellBase} ${rowTone} text-right`}>
                      <span className="whitespace-nowrap font-mono text-[12.5px] text-slate-200 tabular-nums">
                        {formatDecimal(node.uptimePct, 3)}
                        <span className="ml-0.5 text-[9px] text-slate-600">%</span>
                      </span>
                    </td>

                    <td className={`${cellBase} ${rowTone} text-right`}>
                      <span className="whitespace-nowrap font-mono text-[12.5px] text-slate-100 tabular-nums">
                        {formatInteger(node.rewards)}
                        <span className="ml-1 text-[9px] text-emerald-300/70">
                          AXEUR
                        </span>
                      </span>
                    </td>

                    <td className={`${cellBase} ${rowTone} pr-2.5 text-right`}>
                      <button
                        type="button"
                        onClick={(event) => {
                          event.stopPropagation();
                          onDelegate(node.id);
                        }}
                        aria-label={`Delegate to ${node.city}`}
                        title={`Delegate to ${node.city}`}
                        className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-white/[0.07] bg-white/[0.03] text-slate-400 transition-colors hover:border-emerald-300/35 hover:bg-emerald-300/10 hover:text-emerald-200"
                      >
                        <Coins size={14} aria-hidden="true" />
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
