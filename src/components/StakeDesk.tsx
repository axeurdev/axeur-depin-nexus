"use client";

import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowRight,
  ChevronDown,
  Coins,
  Layers,
  Maximize2,
  Sparkles,
  X,
} from "lucide-react";
import { useEffect, useId, useRef } from "react";
import type { CSSProperties } from "react";
import {
  STAKE_MAX,
  STAKE_MIN,
  STAKE_STEP,
  TOKEN_PRICE,
} from "@/data/network";
import {
  clamp,
  formatDecimal,
  formatInteger,
  formatUsd,
  formatUsdCompact,
} from "@/lib/format";
import type { HubNode, StakePosition } from "@/types/network";
import { AnimatedNumber } from "./AnimatedNumber";

const PRESET_AMOUNTS = [1_000, 5_000, 10_000, 25_000, 50_000] as const;

const formatOne = (value: number) => formatDecimal(value, 1);
const formatTwo = (value: number) => formatDecimal(value, 2);

export interface StakeDeskProps {
  nodes: HubNode[];
  nodeId: string;
  amount: number;
  positions: StakePosition[];
  onNodeChange: (id: string) => void;
  onAmountChange: (amount: number) => void;
  onStake: () => void;
  onRemovePosition: (id: string) => void;
}

interface StakePanelProps extends StakeDeskProps {
  onOpenDrawer: () => void;
}

interface StakeDrawerProps extends StakeDeskProps {
  open: boolean;
  onClose: () => void;
}

function StakeControls({
  nodes,
  nodeId,
  amount,
  onNodeChange,
  onAmountChange,
  onStake,
}: Pick<
  StakeDeskProps,
  "nodes" | "nodeId" | "amount" | "onNodeChange" | "onAmountChange" | "onStake"
>) {
  const inputId = useId();
  const node = nodes.find((item) => item.id === nodeId) ?? nodes[0];
  const isValid = Boolean(node) && amount >= STAKE_MIN && amount <= STAKE_MAX;
  const clamped = clamp(amount, STAKE_MIN, STAKE_MAX);
  const fillPct = ((clamped - STAKE_MIN) / (STAKE_MAX - STAKE_MIN)) * 100;

  const handleInputChange = (raw: string) => {
    if (raw === "") {
      onAmountChange(STAKE_MIN);
      return;
    }
    const parsed = Number(raw);
    if (!Number.isFinite(parsed)) return;
    onAmountChange(clamp(Math.round(parsed), STAKE_MIN, STAKE_MAX));
  };

  return (
    <div>
      <label className="block">
        <span className="font-mono text-[9.5px] uppercase tracking-[0.16em] text-slate-500">
          Delegate to hub
        </span>
        <div className="relative mt-2">
          <select
            value={nodeId}
            onChange={(event) => onNodeChange(event.target.value)}
            className="h-11 w-full appearance-none rounded-xl border border-white/[0.08] bg-[#070c14]/90 px-3.5 pr-10 text-[13px] font-medium text-slate-100 outline-none transition-colors hover:border-white/[0.16] focus:border-cyan-300/50"
          >
            {nodes.map((item) => (
              <option
                key={item.id}
                value={item.id}
                className="bg-[#070c14] text-slate-100"
              >
                {item.city} ({item.code}) · {formatDecimal(item.apy, 1)}% APY
              </option>
            ))}
          </select>
          <ChevronDown
            size={15}
            aria-hidden="true"
            className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-500"
          />
        </div>
      </label>

      <div className="mt-4 flex items-center justify-between gap-3">
        <label
          htmlFor={inputId}
          className="font-mono text-[9.5px] uppercase tracking-[0.16em] text-slate-500"
        >
          Stake amount
        </label>
        <span className="font-mono text-[9px] uppercase tracking-[0.1em] text-slate-600">
          Min 100 · Max 50,000
        </span>
      </div>
      <div className="mt-2 flex items-center gap-2.5">
        <div className="relative min-w-0 flex-1">
          <input
            id={inputId}
            type="number"
            inputMode="numeric"
            min={STAKE_MIN}
            max={STAKE_MAX}
            step={STAKE_STEP}
            value={amount}
            onFocus={(event) => event.currentTarget.select()}
            onChange={(event) => handleInputChange(event.target.value)}
            className="token-input h-12 w-full rounded-xl border border-white/[0.08] bg-[#070c14]/90 pl-3.5 pr-20 font-mono text-[18px] font-medium text-white tabular-nums outline-none transition-colors hover:border-white/[0.14] focus:border-cyan-300/50"
          />
          <span className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 font-mono text-[10px] uppercase tracking-[0.12em] text-slate-500">
            AXEUR
          </span>
        </div>
        <button
          type="button"
          onClick={() => onAmountChange(STAKE_MAX)}
          className="h-12 shrink-0 rounded-xl border border-white/[0.08] bg-white/[0.03] px-3.5 font-mono text-[10px] font-medium uppercase tracking-[0.14em] text-cyan-200 transition-colors hover:border-cyan-300/35 hover:bg-cyan-300/[0.09]"
        >
          Max
        </button>
      </div>

      <div className="mt-4">
        <input
          type="range"
          min={STAKE_MIN}
          max={STAKE_MAX}
          step={STAKE_STEP}
          value={clamped}
          onChange={(event) => onAmountChange(Number(event.target.value))}
          aria-label="Stake amount slider"
          className="range-neon"
          style={{ "--fill": `${fillPct}%` } as CSSProperties}
        />
        <div className="mt-1 flex items-center justify-between font-mono text-[9px] text-slate-600">
          <span>100</span>
          <span>25,000</span>
          <span>50,000</span>
        </div>
      </div>

      <div className="mt-3 flex flex-wrap gap-1.5">
        {PRESET_AMOUNTS.map((preset) => {
          const isActive = amount === preset;
          return (
            <button
              key={preset}
              type="button"
              aria-pressed={isActive}
              onClick={() => onAmountChange(preset)}
              className={`rounded-lg border px-2.5 py-1.5 font-mono text-[10px] transition-colors ${
                isActive
                  ? "border-cyan-300/35 bg-cyan-300/[0.11] text-cyan-100 shadow-[0_0_22px_-12px_rgba(0,240,255,0.9)]"
                  : "border-white/[0.07] bg-white/[0.025] text-slate-400 hover:border-white/[0.16] hover:text-slate-100"
              }`}
            >
              {preset >= 1_000 ? `${preset / 1_000}K` : preset}
            </button>
          );
        })}
      </div>

      <button
        type="button"
        onClick={onStake}
        disabled={!isValid}
        className="group relative mt-5 inline-flex h-12 w-full items-center justify-center gap-2 overflow-hidden rounded-xl bg-gradient-to-r from-cyan-300 via-cyan-400 to-emerald-400 px-5 text-[13.5px] font-semibold text-[#021014] shadow-[0_18px_42px_-18px_rgba(0,240,255,0.8)] transition hover:brightness-110 active:scale-[0.995] disabled:cursor-not-allowed disabled:opacity-50"
      >
        <Coins size={16} aria-hidden="true" />
        Simulate stake
        <ArrowRight
          size={15}
          aria-hidden="true"
          className="transition-transform group-hover:translate-x-0.5"
        />
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-0 -left-1/3 w-1/3 -skew-x-12 bg-white/25 opacity-0 transition-all duration-600 group-hover:left-[115%] group-hover:opacity-100"
        />
      </button>
      <p className="mt-2.5 text-center font-mono text-[9px] uppercase leading-relaxed tracking-[0.1em] text-slate-600">
        Simulation only · no funds move on-chain · adds to active portfolio
      </p>
    </div>
  );
}

function YieldPreview({
  node,
  amount,
}: {
  node: HubNode | undefined;
  amount: number;
}) {
  const apy = node?.apy ?? 0;
  const daily = (amount * (apy / 100)) / 365;
  const monthly = (amount * (apy / 100)) / 12;
  const annual = amount * (apy / 100);
  const annualUsd = annual * TOKEN_PRICE;

  return (
    <div className="relative overflow-hidden rounded-2xl border border-emerald-300/[0.14] bg-gradient-to-br from-emerald-300/[0.075] via-cyan-300/[0.035] to-transparent p-4 sm:p-5">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-16 -top-16 h-44 w-44 rounded-full bg-emerald-400/10 blur-3xl"
      />
      <div className="relative flex items-start justify-between gap-3">
        <div>
          <div className="flex items-center gap-2 font-mono text-[9.5px] uppercase tracking-[0.18em] text-emerald-200/80">
            <Sparkles size={12} aria-hidden="true" />
            Estimated yield
          </div>
          <p className="mt-2 text-[11.5px] leading-relaxed text-slate-400">
            Variable APY on{" "}
            <span className="font-medium text-slate-200">
              {node ? node.city : "—"}
            </span>{" "}
            cluster
          </p>
        </div>
        <div className="flex shrink-0 items-baseline gap-1">
          <AnimatedNumber
            value={apy}
            format={formatOne}
            className="font-display text-[30px] font-medium leading-none tracking-[-0.04em] text-emerald-200 tabular-nums"
          />
          <span className="font-mono text-[10px] text-emerald-300/80">% APY</span>
        </div>
      </div>

      <div className="relative mt-4 grid grid-cols-2 gap-2.5">
        <div className="rounded-xl border border-white/[0.07] bg-[#050a10]/55 px-3.5 py-3">
          <p className="font-mono text-[9px] uppercase tracking-[0.14em] text-slate-500">
            Daily
          </p>
          <div className="mt-2 flex flex-wrap items-baseline gap-x-1.5 gap-y-1">
            <AnimatedNumber
              value={daily}
              format={formatTwo}
              className="font-display text-[24px] font-medium leading-none tracking-[-0.035em] text-white tabular-nums"
            />
            <span className="font-mono text-[9px] text-emerald-300/70">
              AXEUR
            </span>
          </div>
          <p className="mt-1.5 font-mono text-[9px] text-slate-600">
            ≈ {formatUsd(daily * TOKEN_PRICE)}
          </p>
        </div>

        <div className="rounded-xl border border-white/[0.07] bg-[#050a10]/55 px-3.5 py-3">
          <p className="font-mono text-[9px] uppercase tracking-[0.14em] text-slate-500">
            Monthly
          </p>
          <div className="mt-2 flex flex-wrap items-baseline gap-x-1.5 gap-y-1">
            <AnimatedNumber
              value={monthly}
              format={formatTwo}
              className="font-display text-[24px] font-medium leading-none tracking-[-0.035em] text-white tabular-nums"
            />
            <span className="font-mono text-[9px] text-emerald-300/70">
              AXEUR
            </span>
          </div>
          <p className="mt-1.5 font-mono text-[9px] text-slate-600">
            ≈ {formatUsd(monthly * TOKEN_PRICE)}
          </p>
        </div>
      </div>

      <div className="relative mt-3 flex flex-wrap items-center justify-between gap-x-3 gap-y-1 rounded-lg border border-white/[0.05] bg-white/[0.02] px-3 py-2 font-mono text-[9.5px] text-slate-500">
        <span>
          Annualized ·{" "}
          <span className="text-slate-300">{formatDecimal(annual, 2)} AXEUR</span>
        </span>
        <span className="text-emerald-300/75">≈ {formatUsdCompact(annualUsd)}</span>
      </div>
    </div>
  );
}

function PortfolioList({
  positions,
  nodes,
  onRemove,
  dense = false,
}: {
  positions: StakePosition[];
  nodes: HubNode[];
  onRemove: (id: string) => void;
  dense?: boolean;
}) {
  const total = positions.reduce((sum, position) => sum + position.amount, 0);

  return (
    <div>
      <div className="flex items-center justify-between gap-3">
        <div>
          <p className="font-mono text-[9.5px] uppercase tracking-[0.18em] text-slate-500">
            Active positions
          </p>
          <p className="mt-1 text-[11.5px] text-slate-500">
            {positions.length === 0
              ? "Nothing delegated yet"
              : `${positions.length} position${positions.length === 1 ? "" : "s"} · ${formatInteger(total)} AXEUR staked`}
          </p>
        </div>
        <span className="rounded-md border border-white/[0.06] bg-white/[0.025] px-2 py-1 font-mono text-[9px] uppercase tracking-[0.12em] text-slate-500">
          {positions.length} open
        </span>
      </div>

      {positions.length === 0 ? (
        <div className="mt-3 flex items-center gap-3 rounded-xl border border-dashed border-white/[0.09] bg-white/[0.015] px-3.5 py-3.5">
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-white/[0.06] bg-white/[0.03] text-slate-500">
            <Layers size={14} aria-hidden="true" />
          </span>
          <p className="text-[11.5px] leading-relaxed text-slate-500">
            No delegations yet. Choose an amount and simulate a stake to add
            your first position.
          </p>
        </div>
      ) : (
        <ul
          className={`custom-scrollbar mt-3 space-y-2 overflow-y-auto pr-1 ${
            dense ? "max-h-[264px]" : "max-h-[196px]"
          }`}
        >
          <AnimatePresence initial={false} mode="popLayout">
            {positions.map((position) => {
              const node = nodes.find((item) => item.id === position.nodeId);
              const daily = (position.amount * (position.apy / 100)) / 365;
              return (
                <motion.li
                  key={position.id}
                  layout
                  initial={{ opacity: 0, y: -8, height: 0 }}
                  animate={{ opacity: 1, y: 0, height: "auto" }}
                  exit={{ opacity: 0, x: 18, height: 0 }}
                  transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
                  className="list-none overflow-hidden"
                >
                  <div className="flex items-center justify-between gap-3 rounded-xl border border-white/[0.07] bg-white/[0.028] px-3 py-2.5">
                    <div className="flex min-w-0 items-center gap-2.5">
                      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-emerald-300/15 bg-emerald-300/[0.07] font-mono text-[9px] font-semibold text-emerald-200">
                        {node?.code ?? "—"}
                      </span>
                      <div className="min-w-0">
                        <p className="truncate text-[12px] font-semibold text-slate-100">
                          {node?.city ?? position.nodeId}{" "}
                          <span className="font-normal text-slate-500">
                            · {formatDecimal(position.apy, 1)}% APY
                          </span>
                        </p>
                        <p className="mt-0.5 truncate font-mono text-[9.5px] text-slate-500">
                          {formatInteger(position.amount)} AXEUR · +
                          {formatDecimal(daily, 2)} / day
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => onRemove(position.id)}
                      aria-label={`Remove simulated delegation from ${node?.city ?? "hub"}`}
                      title="Remove simulated position"
                      className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-white/[0.06] bg-white/[0.02] text-slate-500 transition-colors hover:border-rose-300/30 hover:bg-rose-300/[0.08] hover:text-rose-200"
                    >
                      <X size={13} aria-hidden="true" />
                    </button>
                  </div>
                </motion.li>
              );
            })}
          </AnimatePresence>
        </ul>
      )}
    </div>
  );
}

export function StakePanel({
  nodes,
  nodeId,
  amount,
  positions,
  onNodeChange,
  onAmountChange,
  onStake,
  onRemovePosition,
  onOpenDrawer,
}: StakePanelProps) {
  const node = nodes.find((item) => item.id === nodeId) ?? nodes[0];

  return (
    <section
      aria-labelledby="stake-desk-title"
      className="glass-panel overflow-hidden rounded-2xl"
    >
      <div className="relative z-10 flex flex-col gap-3 border-b border-white/[0.06] p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6">
        <div>
          <div className="flex items-center gap-2 font-mono text-[10px] uppercase tracking-[0.2em] text-emerald-300/75">
            <Layers size={12} aria-hidden="true" />
            Delegation desk
          </div>
          <div className="mt-2 flex flex-wrap items-baseline gap-x-3 gap-y-1">
            <h2
              id="stake-desk-title"
              className="font-display text-[24px] font-medium tracking-[-0.03em] text-white"
            >
              Stake simulator
            </h2>
            <p className="text-[12px] text-slate-500">
              Model yield, deploy simulated stake, and track active delegations.
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={onOpenDrawer}
          className="inline-flex h-9 w-fit shrink-0 items-center gap-2 rounded-lg border border-cyan-300/20 bg-cyan-300/[0.06] px-3.5 text-xs font-medium text-cyan-100 transition-colors hover:border-cyan-300/40 hover:bg-cyan-300/[0.11]"
        >
          <Maximize2 size={13} aria-hidden="true" />
          Open delegation drawer
        </button>
      </div>

      <div className="relative z-10 grid grid-cols-1 gap-6 p-5 sm:p-6 lg:grid-cols-12 lg:gap-8">
        <div className="lg:col-span-7">
          <StakeControls
            nodes={nodes}
            nodeId={nodeId}
            amount={amount}
            onNodeChange={onNodeChange}
            onAmountChange={onAmountChange}
            onStake={onStake}
          />
        </div>
        <div className="flex flex-col gap-4 border-t border-white/[0.06] pt-6 lg:col-span-5 lg:border-l lg:border-t-0 lg:pl-8 lg:pt-0">
          <YieldPreview node={node} amount={amount} />
          <PortfolioList
            positions={positions}
            nodes={nodes}
            onRemove={onRemovePosition}
          />
        </div>
      </div>
    </section>
  );
}

export function StakeDrawer({
  open,
  onClose,
  nodes,
  nodeId,
  amount,
  positions,
  onNodeChange,
  onAmountChange,
  onStake,
  onRemovePosition,
}: StakeDrawerProps) {
  const onCloseRef = useRef(onClose);
  const node = nodes.find((item) => item.id === nodeId) ?? nodes[0];

  useEffect(() => {
    onCloseRef.current = onClose;
  }, [onClose]);

  useEffect(() => {
    if (!open) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") onCloseRef.current();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  return (
    <AnimatePresence>
      {open ? (
        <motion.div
          className="fixed inset-0 z-[80] flex justify-end"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
        >
          <button
            type="button"
            aria-label="Close delegation drawer"
            onClick={onClose}
            className="absolute inset-0 cursor-default bg-[#020407]/80 backdrop-blur-md"
          />

          <motion.aside
            role="dialog"
            aria-modal="true"
            aria-labelledby="stake-drawer-title"
            initial={{ x: "100%" }}
            animate={{ x: 0 }}
            exit={{ x: "100%" }}
            transition={{ type: "spring", stiffness: 320, damping: 34, mass: 0.9 }}
            className="glass-panel relative z-10 flex h-full w-full max-w-[500px] flex-col rounded-l-[28px] border-y-0 border-r-0 border-l border-white/[0.1] shadow-[-44px_0_130px_-40px_rgba(0,0,0,0.92)] max-sm:rounded-none"
          >
            <div className="relative z-10 flex items-start justify-between gap-4 border-b border-white/[0.06] px-6 py-5">
              <div>
                <div className="flex items-center gap-2 font-mono text-[10px] uppercase tracking-[0.2em] text-emerald-300/80">
                  <Layers size={12} aria-hidden="true" />
                  Delegation drawer
                </div>
                <h2
                  id="stake-drawer-title"
                  className="mt-2 font-display text-[24px] font-medium tracking-[-0.03em] text-white"
                >
                  Simulate delegation
                </h2>
                <p className="mt-1 text-[12px] text-slate-500">
                  Preview live yield and add a position to your active
                  portfolio.
                </p>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close delegation drawer"
                autoFocus
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-white/[0.08] bg-white/[0.03] text-slate-400 transition-colors hover:border-white/20 hover:text-white"
              >
                <X size={16} aria-hidden="true" />
              </button>
            </div>

            <div className="custom-scrollbar relative z-10 flex-1 overflow-y-auto p-6">
              <StakeControls
                nodes={nodes}
                nodeId={nodeId}
                amount={amount}
                onNodeChange={onNodeChange}
                onAmountChange={onAmountChange}
                onStake={onStake}
              />
              <div className="mt-6 border-t border-white/[0.06] pt-5">
                <YieldPreview node={node} amount={amount} />
              </div>
              <div className="mt-5 border-t border-white/[0.06] pt-5">
                <PortfolioList
                  positions={positions}
                  nodes={nodes}
                  onRemove={onRemovePosition}
                  dense
                />
              </div>
            </div>
          </motion.aside>
        </motion.div>
      ) : null}
    </AnimatePresence>
  );
}
