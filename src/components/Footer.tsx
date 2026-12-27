import { ArrowUp, ShieldCheck, Terminal } from "lucide-react";
import { EPOCH } from "@/data/network";
import { BrandMark } from "./BrandMark";

const EXPLORE_LINKS = [
  { href: "#overview", label: "Overview", hint: "Network pulse" },
  { href: "#topology", label: "Topology", hint: "3D mesh" },
  { href: "#nodes", label: "Hub matrix", hint: "Live telemetry" },
  { href: "#stake", label: "Stake simulator", hint: "Model yield" },
  { href: "#console", label: "Command console", hint: "Nexus CLI" },
] as const;

const SYSTEM_ROWS = [
  { label: "Environment", value: "Simulated mainnet" },
  { label: "Telemetry", value: "2s refresh" },
  { label: "Interface", value: "Nexus CLI v4.2.1" },
  { label: "Epoch", value: String(EPOCH) },
] as const;

export function Footer() {
  return (
    <footer className="relative z-10 mt-10 border-t border-white/[0.06] bg-[#04070b]/65 backdrop-blur-xl">
      <div className="mx-auto w-full max-w-[1600px] px-4 py-10 sm:px-6 lg:px-8">
        <div className="grid gap-9 lg:grid-cols-12 lg:gap-8">
          <div className="lg:col-span-5">
            <a
              href="#overview"
              aria-label="AXEUR DePIN Nexus — back to overview"
              className="inline-flex items-center gap-3"
            >
              <span className="flex h-10 w-10 items-center justify-center rounded-xl border border-cyan-300/20 bg-[#07111b] shadow-[0_0_28px_-8px_rgba(0,240,255,0.65)]">
                <BrandMark className="h-8 w-8" />
              </span>
              <span className="flex items-baseline gap-2">
                <span className="font-display text-[18px] font-semibold tracking-[0.14em] text-white">
                  AXEUR
                </span>
                <span className="font-mono text-[11px] text-cyan-300/60">
                  {"//"}
                </span>
                <span className="font-mono text-[10px] font-medium uppercase tracking-[0.2em] text-slate-300">
                  DePIN Nexus
                </span>
              </span>
            </a>
            <p className="mt-4 max-w-md text-[12.5px] leading-relaxed text-slate-500">
              Institutional-grade visibility into decentralized physical
              infrastructure. Monitor hub telemetry, model delegation yield,
              and stress-test the mesh from a single command surface.
            </p>
            <div className="mt-5 inline-flex max-w-md items-start gap-2.5 rounded-xl border border-white/[0.06] bg-white/[0.022] px-3.5 py-3">
              <ShieldCheck
                size={14}
                aria-hidden="true"
                className="mt-0.5 shrink-0 text-emerald-300/80"
              />
              <p className="text-[11px] leading-relaxed text-slate-500">
                All telemetry, wallet sessions, and staking positions are
                simulated locally. No real funds, keys, or transactions are
                involved.
              </p>
            </div>
          </div>

          <div className="lg:col-span-3">
            <h2 className="font-mono text-[9.5px] uppercase tracking-[0.2em] text-slate-500">
              Explore
            </h2>
            <ul className="mt-4 space-y-2.5">
              {EXPLORE_LINKS.map((link) => (
                <li key={link.href}>
                  <a
                    href={link.href}
                    className="group flex items-baseline justify-between gap-3 rounded-lg py-0.5 text-[12.5px] text-slate-400 transition-colors hover:text-cyan-100"
                  >
                    <span className="transition-transform group-hover:translate-x-0.5">
                      {link.label}
                    </span>
                    <span className="font-mono text-[9px] uppercase tracking-[0.12em] text-slate-600">
                      {link.hint}
                    </span>
                  </a>
                </li>
              ))}
            </ul>
          </div>

          <div className="lg:col-span-4">
            <div className="glass-panel rounded-2xl p-4 sm:p-5">
              <div className="relative z-10 flex items-center justify-between gap-3">
                <div className="flex items-center gap-2 font-mono text-[9.5px] uppercase tracking-[0.18em] text-slate-400">
                  <Terminal size={12} aria-hidden="true" className="text-cyan-300" />
                  System status
                </div>
                <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-300/20 bg-emerald-300/[0.07] px-2 py-0.5 font-mono text-[9px] uppercase tracking-[0.12em] text-emerald-200">
                  <span className="relative flex h-1.5 w-1.5">
                    <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-50" />
                    <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-emerald-400" />
                  </span>
                  Live
                </span>
              </div>

              <dl className="relative z-10 mt-4 grid grid-cols-2 gap-x-4 gap-y-3">
                {SYSTEM_ROWS.map((row) => (
                  <div key={row.label}>
                    <dt className="font-mono text-[8.5px] uppercase tracking-[0.15em] text-slate-600">
                      {row.label}
                    </dt>
                    <dd className="mt-1 font-mono text-[10.5px] text-slate-300">
                      {row.value}
                    </dd>
                  </div>
                ))}
              </dl>

              <div className="relative z-10 mt-5 flex items-center justify-between gap-3 border-t border-white/[0.06] pt-4">
                <p className="font-mono text-[9px] uppercase tracking-[0.1em] text-slate-600">
                  AXEUR // DEPIN NEXUS
                </p>
                <a
                  href="#overview"
                  aria-label="Back to top"
                  className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-white/[0.08] bg-white/[0.03] px-2.5 font-mono text-[9.5px] uppercase tracking-[0.12em] text-slate-400 transition-colors hover:border-cyan-300/30 hover:text-cyan-100"
                >
                  Top
                  <ArrowUp size={11} aria-hidden="true" />
                </a>
              </div>
            </div>
          </div>
        </div>

        <div className="mt-9 flex flex-col gap-3 border-t border-white/[0.06] pt-5 text-[11px] leading-relaxed text-slate-600 sm:flex-row sm:items-center sm:justify-between">
          <p>
            © 2026 AXEUR Labs · DePIN Nexus. Simulated demonstration dashboard,
            not financial advice.
          </p>
          <p className="font-mono text-[9.5px] uppercase tracking-[0.15em] text-slate-600">
            Physical infrastructure, measured in real time.
          </p>
        </div>
      </div>
    </footer>
  );
}
