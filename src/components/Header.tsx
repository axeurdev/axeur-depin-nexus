"use client";

import { AnimatePresence, motion } from "framer-motion";
import { ChevronDown, Menu, Wallet, X } from "lucide-react";
import { useEffect, useState } from "react";
import { formatInteger } from "@/lib/format";
import type { WalletSession } from "@/types/network";
import { BrandMark } from "./BrandMark";

const NAV_ITEMS = [
  { id: "overview", label: "Overview" },
  { id: "topology", label: "Topology" },
  { id: "nodes", label: "Hubs" },
  { id: "stake", label: "Stake" },
  { id: "console", label: "Console" },
] as const;

type NavId = (typeof NAV_ITEMS)[number]["id"];

interface HeaderProps {
  wallet: WalletSession | null;
  onOpenWallet: () => void;
}

export function Header({ wallet, onOpenWallet }: HeaderProps) {
  const [active, setActive] = useState<NavId>("overview");
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    const sections = NAV_ITEMS.map((item) =>
      document.getElementById(item.id),
    ).filter((el): el is HTMLElement => el !== null);

    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((entry) => entry.isIntersecting)
          .sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0];
        if (visible) setActive(visible.target.id as NavId);
      },
      { rootMargin: "-26% 0px -56% 0px", threshold: [0, 0.12, 0.3, 0.55] },
    );

    sections.forEach((section) => observer.observe(section));
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (!menuOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setMenuOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [menuOpen]);

  const handleWalletClick = () => {
    setMenuOpen(false);
    onOpenWallet();
  };

  return (
    <header className="sticky top-0 z-50 border-b border-white/[0.06] bg-[#05070a]/72 shadow-[0_18px_50px_-34px_rgba(0,240,255,0.4)] backdrop-blur-2xl">
      <div className="mx-auto flex h-[68px] max-w-[1600px] items-center justify-between gap-3 px-4 sm:px-6 lg:px-8">
        <a
          href="#overview"
          aria-label="AXEUR DePIN Nexus — back to overview"
          onClick={() => {
            setActive("overview");
            setMenuOpen(false);
          }}
          className="group flex shrink-0 items-center gap-3"
        >
          <span className="relative flex h-10 w-10 items-center justify-center rounded-xl border border-cyan-300/20 bg-[#07111b] shadow-[0_0_28px_-8px_rgba(0,240,255,0.75)] transition-colors group-hover:border-cyan-300/40">
            <BrandMark className="h-8 w-8" />
          </span>
          <span className="flex items-baseline gap-2 whitespace-nowrap">
            <span className="font-display text-[18px] font-semibold tracking-[0.14em] text-white">
              AXEUR
            </span>
            <span className="hidden font-mono text-[11px] tracking-[0.04em] text-cyan-300/60 sm:inline">
              {"//"}
            </span>
            <span className="hidden font-mono text-[10px] font-medium uppercase tracking-[0.2em] text-slate-300 sm:inline">
              DePIN Nexus
            </span>
          </span>
        </a>

        <nav
          aria-label="Primary"
          className="hidden items-center gap-0.5 rounded-full border border-white/[0.06] bg-white/[0.025] p-1 backdrop-blur-xl lg:flex"
        >
          {NAV_ITEMS.map((item) => {
            const isActive = active === item.id;
            return (
              <a
                key={item.id}
                href={`#${item.id}`}
                aria-current={isActive ? "location" : undefined}
                onClick={() => setActive(item.id)}
                className={`relative rounded-full px-3.5 py-1.5 text-[12px] font-medium transition-colors ${
                  isActive
                    ? "text-white"
                    : "text-slate-400 hover:text-slate-100"
                }`}
              >
                {isActive ? (
                  <motion.span
                    layoutId="header-nav-active"
                    className="absolute inset-0 rounded-full border border-cyan-300/20 bg-cyan-300/[0.09] shadow-[inset_0_1px_0_rgba(255,255,255,0.08)]"
                    transition={{ type: "spring", stiffness: 380, damping: 32 }}
                  />
                ) : null}
                <span className="relative z-10">{item.label}</span>
              </a>
            );
          })}
        </nav>

        <div className="flex shrink-0 items-center gap-2">
          <div className="hidden items-center gap-2 rounded-full border border-white/[0.06] bg-white/[0.02] px-3 py-1.5 font-mono text-[10px] uppercase tracking-[0.16em] text-slate-400 xl:flex">
            <span className="relative flex h-1.5 w-1.5">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-60" />
              <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-emerald-400" />
            </span>
            Mainnet
          </div>

          {wallet ? (
            <button
              type="button"
              onClick={handleWalletClick}
              aria-haspopup="dialog"
              aria-label={`Wallet connected: ${wallet.address}. Open wallet details.`}
              className="group flex h-10 items-center gap-2 rounded-xl border border-emerald-300/25 bg-emerald-300/[0.07] px-2.5 text-left transition-colors hover:border-emerald-300/45 hover:bg-emerald-300/[0.11] sm:gap-2.5 sm:px-3"
            >
              <span className="flex h-6 w-6 items-center justify-center rounded-lg bg-emerald-400/15 text-emerald-300">
                <Wallet size={13} aria-hidden="true" />
              </span>
              <span className="font-mono text-[11px] tracking-[-0.01em] text-emerald-50">
                {wallet.address}
              </span>
              <span className="hidden items-center gap-1 rounded-md bg-black/30 px-1.5 py-0.5 font-mono text-[10px] text-emerald-200 md:inline-flex">
                {formatInteger(wallet.balance)}
                <span className="text-emerald-400/70">AXEUR</span>
              </span>
              <ChevronDown
                size={13}
                aria-hidden="true"
                className="hidden text-emerald-300/70 transition-transform group-hover:translate-y-0.5 sm:block"
              />
            </button>
          ) : (
            <button
              type="button"
              onClick={handleWalletClick}
              aria-haspopup="dialog"
              className="group relative flex h-10 items-center gap-2 overflow-hidden rounded-xl border border-cyan-300/25 bg-cyan-300/[0.07] px-3 text-xs font-semibold text-cyan-50 shadow-[inset_0_1px_0_rgba(255,255,255,0.08),0_16px_36px_-22px_rgba(0,240,255,0.75)] transition-colors hover:border-cyan-300/45 hover:bg-cyan-300/[0.12] sm:px-3.5"
            >
              <Wallet size={14} aria-hidden="true" className="text-cyan-300" />
              <span className="hidden sm:inline">Connect Wallet</span>
              <span className="sm:hidden">Connect</span>
              <span
                aria-hidden="true"
                className="pointer-events-none absolute inset-y-0 -left-1/3 w-1/3 -skew-x-12 bg-white/10 opacity-0 transition-all duration-500 group-hover:left-[115%] group-hover:opacity-100"
              />
            </button>
          )}

          <button
            type="button"
            aria-label={menuOpen ? "Close navigation menu" : "Open navigation menu"}
            aria-expanded={menuOpen}
            aria-controls="mobile-navigation"
            onClick={() => setMenuOpen((open) => !open)}
            className="flex h-10 w-10 items-center justify-center rounded-xl border border-white/[0.08] bg-white/[0.03] text-slate-300 transition-colors hover:border-white/20 hover:text-white lg:hidden"
          >
            {menuOpen ? (
              <X size={17} aria-hidden="true" />
            ) : (
              <Menu size={18} aria-hidden="true" />
            )}
          </button>
        </div>
      </div>

      <AnimatePresence>
        {menuOpen ? (
          <motion.div
            id="mobile-navigation"
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
            className="overflow-hidden border-t border-white/[0.06] bg-[#05080d]/95 backdrop-blur-2xl lg:hidden"
          >
            <nav
              aria-label="Mobile"
              className="mx-auto grid max-w-[1600px] grid-cols-2 gap-1.5 px-4 py-4 sm:grid-cols-3 sm:px-6"
            >
              {NAV_ITEMS.map((item, index) => (
                <a
                  key={item.id}
                  href={`#${item.id}`}
                  onClick={() => {
                    setActive(item.id);
                    setMenuOpen(false);
                  }}
                  className={`flex items-center justify-between rounded-xl border px-3.5 py-3 text-sm transition-colors ${
                    active === item.id
                      ? "border-cyan-300/25 bg-cyan-300/[0.08] text-white"
                      : "border-white/[0.06] bg-white/[0.02] text-slate-300 hover:border-white/15 hover:text-white"
                  }`}
                >
                  <span>{item.label}</span>
                  <span className="font-mono text-[10px] text-slate-500">
                    0{index + 1}
                  </span>
                </a>
              ))}
            </nav>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </header>
  );
}
