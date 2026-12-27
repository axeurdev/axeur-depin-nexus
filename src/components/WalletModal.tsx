"use client";

import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowRight,
  Check,
  Copy,
  Loader2,
  ShieldCheck,
  Wallet,
  X,
} from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { TOKEN_PRICE } from "@/data/network";
import { formatDecimal, formatUsd } from "@/lib/format";
import type { WalletProvider, WalletSession } from "@/types/network";

interface WalletModalProps {
  wallet: WalletSession | null;
  onConnect: (session: WalletSession) => void;
  onDisconnect: () => void;
  onClose: () => void;
}

type ConnectStep = "choose" | "connecting" | "verifying";

const BASE58 =
  "123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz";

function randomBase58(length: number): string {
  const bytes = new Uint8Array(length);
  crypto.getRandomValues(bytes);
  return Array.from(bytes, (byte) => BASE58[byte % BASE58.length]).join("");
}

function createWalletSession(provider: WalletProvider): WalletSession {
  const entropy = new Uint8Array(2);
  crypto.getRandomValues(entropy);
  const balance =
    Math.round((18_000 + (((entropy[0] << 8) | entropy[1]) / 65_535) * 15_000) * 100) / 100;
  return {
    provider,
    address: `axeur...${randomBase58(4)}`,
    balance,
    connectedAt: Date.now(),
  };
}

async function copyText(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // Fall through to the selection-based fallback below.
  }
  try {
    const area = document.createElement("textarea");
    area.value = text;
    area.style.position = "fixed";
    area.style.opacity = "0";
    document.body.appendChild(area);
    area.select();
    const ok = document.execCommand("copy");
    document.body.removeChild(area);
    return ok;
  } catch {
    return false;
  }
}

function PhantomGlyph() {
  return (
    <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-[#9a7bff] via-[#6d4df2] to-[#4a32c8] shadow-[inset_0_1px_0_rgba(255,255,255,0.35),0_12px_28px_-12px_rgba(124,92,255,0.9)]">
      <svg viewBox="0 0 32 32" className="h-7 w-7" aria-hidden="true">
        <path
          d="M16 4.5c-5.9 0-10 4.4-10 10.2V26a1 1 0 0 0 1.63.78l2.6-2.16 2.7 2.34a1 1 0 0 0 1.32 0l2.36-2.06 2.36 2.06a1 1 0 0 0 1.32 0l2.7-2.34 2.6 2.16A1 1 0 0 0 26 26V14.7c0-5.8-4.1-10.2-10-10.2Z"
          fill="#fff"
        />
        <circle cx="12.3" cy="14.8" r="1.85" fill="#5335cf" />
        <circle cx="19.7" cy="14.8" r="1.85" fill="#5335cf" />
      </svg>
    </span>
  );
}

function MetaMaskGlyph() {
  return (
    <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-[#ffb347] via-[#f6851b] to-[#c2570a] shadow-[inset_0_1px_0_rgba(255,255,255,0.32),0_12px_28px_-12px_rgba(246,133,27,0.85)]">
      <svg viewBox="0 0 32 32" className="h-7 w-7" aria-hidden="true">
        <path d="M4.2 5.4 14.6 13l-2.2 6.8L4.2 5.4Z" fill="#fff7ea" />
        <path d="M27.8 5.4 17.4 13l2.2 6.8 8.2-14.4Z" fill="#fff7ea" />
        <path
          d="M14.6 13h2.8l2.2 6.8-2.2 7.7h-2.8l-2.2-7.7L14.6 13Z"
          fill="#fff"
        />
        <path d="m6.8 19.6 4.8 8 4-8H6.8Z" fill="#ffe6c7" />
        <path d="m25.2 19.6-4.8 8-4-8h8.8Z" fill="#ffe6c7" />
        <path d="m11.6 21 2.6 2.3-4.6 4.3 2-6.6ZM20.4 21l-2.6 2.3 4.6 4.3-2-6.6Z" fill="#7a3c0a" />
      </svg>
    </span>
  );
}

const PROVIDERS: ReadonlyArray<{
  id: WalletProvider;
  name: string;
  network: string;
  tag: string;
  icon: React.ReactNode;
}> = [
  {
    id: "phantom",
    name: "Phantom",
    network: "Solana · SPL delegation",
    tag: "Solana",
    icon: <PhantomGlyph />,
  },
  {
    id: "metamask",
    name: "MetaMask",
    network: "Ethereum · ERC-20 delegation",
    tag: "EVM",
    icon: <MetaMaskGlyph />,
  },
];

export function WalletModal({
  wallet,
  onConnect,
  onDisconnect,
  onClose,
}: WalletModalProps) {
  const [step, setStep] = useState<ConnectStep>("choose");
  const [pendingProvider, setPendingProvider] = useState<WalletProvider | null>(
    null,
  );
  const [copied, setCopied] = useState(false);
  const timersRef = useRef<number[]>([]);
  const onCloseRef = useRef(onClose);
  const onConnectRef = useRef(onConnect);

  useEffect(() => {
    onCloseRef.current = onClose;
    onConnectRef.current = onConnect;
  }, [onClose, onConnect]);

  useEffect(() => {
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") onCloseRef.current();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", onKeyDown);
      timersRef.current.forEach((timer) => window.clearTimeout(timer));
      timersRef.current = [];
    };
  }, []);

  const handleConnect = (provider: WalletProvider) => {
    if (step !== "choose" || wallet) return;
    setPendingProvider(provider);
    setStep("connecting");
    const handshake = window.setTimeout(() => {
      setStep("verifying");
      const verify = window.setTimeout(() => {
        onConnectRef.current(createWalletSession(provider));
      }, 850);
      timersRef.current.push(verify);
    }, 900);
    timersRef.current.push(handshake);
  };

  const handleCopy = async () => {
    if (!wallet) return;
    const ok = await copyText(wallet.address);
    setCopied(ok);
    const timer = window.setTimeout(() => setCopied(false), 1800);
    timersRef.current.push(timer);
  };

  const connectedMeta = wallet
    ? PROVIDERS.find((provider) => provider.id === wallet.provider)
    : null;
  const busy = step !== "choose" && !wallet;
  const pendingMeta = pendingProvider
    ? PROVIDERS.find((provider) => provider.id === pendingProvider)
    : null;

  return (
    <motion.div
      className="fixed inset-0 z-[90] flex items-center justify-center p-4 sm:p-6"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.2 }}
    >
      <button
        type="button"
        aria-label="Close wallet dialog"
        onClick={onClose}
        className="absolute inset-0 cursor-default bg-[#020407]/80 backdrop-blur-md"
      />

      <motion.div
        role="dialog"
        aria-modal="true"
        aria-labelledby="wallet-modal-title"
        initial={{ opacity: 0, y: 20, scale: 0.965 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        exit={{ opacity: 0, y: 14, scale: 0.97 }}
        transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
        className="glass-panel relative z-10 max-h-[calc(100dvh-2rem)] w-full max-w-[450px] overflow-y-auto rounded-[28px] border-white/[0.11] p-6 shadow-[0_44px_130px_-36px_rgba(0,0,0,0.96),0_0_90px_-46px_rgba(0,240,255,0.5)] sm:p-7"
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-20 -top-24 h-56 w-56 rounded-full bg-cyan-400/[0.13] blur-[70px]"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-24 -left-20 h-52 w-52 rounded-full bg-emerald-400/[0.09] blur-[70px]"
        />

        <button
          type="button"
          onClick={onClose}
          aria-label="Close"
          autoFocus
          className="absolute right-4 top-4 z-20 flex h-8 w-8 items-center justify-center rounded-lg border border-white/[0.07] bg-white/[0.03] text-slate-400 transition-colors hover:border-white/20 hover:text-white"
        >
          <X size={15} aria-hidden="true" />
        </button>

        <AnimatePresence mode="wait" initial={false}>
          {wallet && connectedMeta ? (
            <motion.div
              key="connected"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.24 }}
              className="relative z-10"
            >
              <div className="flex items-center gap-2 font-mono text-[10px] uppercase tracking-[0.2em] text-emerald-300/90">
                <span className="relative flex h-1.5 w-1.5">
                  <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-60" />
                  <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-emerald-400" />
                </span>
                Session active
              </div>
              <h2
                id="wallet-modal-title"
                className="mt-3 font-display text-[26px] font-medium leading-tight tracking-[-0.03em] text-white"
              >
                Wallet connected
              </h2>
              <p className="mt-1.5 text-[13px] leading-relaxed text-slate-400">
                Signed in with {connectedMeta.name}. Your session stays local
                to this browser tab.
              </p>

              <div className="glass-inset relative mt-6 overflow-hidden rounded-2xl p-5">
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute -right-12 -top-12 h-36 w-36 rounded-full bg-emerald-400/10 blur-3xl"
                />
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    {connectedMeta.icon}
                    <div>
                      <p className="text-sm font-semibold text-white">
                        {connectedMeta.name}
                      </p>
                      <p className="mt-0.5 font-mono text-[10px] uppercase tracking-[0.14em] text-emerald-300/80">
                        {connectedMeta.tag} · Verified
                      </p>
                    </div>
                  </div>
                  <span className="flex items-center gap-1 rounded-full border border-emerald-300/20 bg-emerald-300/[0.08] px-2 py-1 font-mono text-[9px] uppercase tracking-[0.14em] text-emerald-200">
                    <Check size={10} aria-hidden="true" />
                    Live
                  </span>
                </div>

                <div className="mt-5 rounded-xl border border-white/[0.06] bg-black/25 p-3.5">
                  <div className="flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <p className="font-mono text-[9px] uppercase tracking-[0.16em] text-slate-500">
                        Nexus address
                      </p>
                      <p className="mt-1.5 truncate font-mono text-[15px] tracking-[0.01em] text-white">
                        {wallet.address}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={handleCopy}
                      aria-label="Copy wallet address"
                      className="flex h-8 shrink-0 items-center gap-1.5 rounded-lg border border-white/[0.08] bg-white/[0.04] px-2.5 font-mono text-[10px] uppercase tracking-[0.1em] text-slate-300 transition-colors hover:border-cyan-300/30 hover:text-cyan-100"
                    >
                      {copied ? (
                        <Check size={12} aria-hidden="true" />
                      ) : (
                        <Copy size={12} aria-hidden="true" />
                      )}
                      <span aria-live="polite">{copied ? "Copied" : "Copy"}</span>
                    </button>
                  </div>
                </div>

                <div className="mt-4 flex items-end justify-between gap-4">
                  <div>
                    <p className="font-mono text-[9px] uppercase tracking-[0.16em] text-slate-500">
                      Available balance
                    </p>
                    <p className="mt-1.5 font-display text-[28px] font-medium leading-none tracking-[-0.03em] text-white tabular-nums">
                      {formatDecimal(wallet.balance, 2)}
                      <span className="ml-2 font-mono text-[11px] font-normal tracking-[0.08em] text-emerald-300">
                        AXEUR
                      </span>
                    </p>
                    <p className="mt-2 font-mono text-[10px] text-slate-500">
                      ≈ {formatUsd(wallet.balance * TOKEN_PRICE)} USD
                    </p>
                  </div>
                  <span className="mb-0.5 rounded-lg border border-white/[0.06] bg-white/[0.025] px-2.5 py-1.5 font-mono text-[9px] uppercase tracking-[0.14em] text-slate-400">
                    AXEUR Mainnet
                  </span>
                </div>
              </div>

              <div className="mt-5 flex items-center gap-2.5">
                <button
                  type="button"
                  onClick={onDisconnect}
                  className="flex h-11 flex-1 items-center justify-center gap-2 rounded-xl border border-white/[0.09] bg-white/[0.03] text-[13px] font-medium text-slate-300 transition-colors hover:border-rose-300/30 hover:bg-rose-400/[0.07] hover:text-rose-100"
                >
                  Disconnect
                </button>
                <button
                  type="button"
                  onClick={onClose}
                  className="flex h-11 flex-1 items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-cyan-300 via-cyan-400 to-emerald-400 text-[13px] font-semibold text-[#021014] shadow-[0_14px_34px_-14px_rgba(0,240,255,0.7)] transition hover:brightness-110"
                >
                  Done
                  <ArrowRight size={14} aria-hidden="true" />
                </button>
              </div>

              <p className="mt-4 flex items-start gap-2 text-[11px] leading-relaxed text-slate-500">
                <ShieldCheck
                  size={13}
                  aria-hidden="true"
                  className="mt-0.5 shrink-0 text-emerald-400/70"
                />
                Simulated session — no private keys, real signatures, or funds
                are involved.
              </p>
            </motion.div>
          ) : (
            <motion.div
              key="choose"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.24 }}
              className="relative z-10"
            >
              <div className="flex items-center gap-2 font-mono text-[10px] uppercase tracking-[0.2em] text-cyan-300/80">
                <Wallet size={12} aria-hidden="true" />
                Wallet access
              </div>
              <h2
                id="wallet-modal-title"
                className="mt-3 pr-8 font-display text-[26px] font-medium leading-tight tracking-[-0.03em] text-white"
              >
                Connect your wallet
              </h2>
              <p className="mt-1.5 max-w-[340px] text-[13px] leading-relaxed text-slate-400">
                Choose a signer to enter the nexus. This demo generates a
                local, read-only session.
              </p>

              <div className="mt-6 space-y-2.5">
                {PROVIDERS.map((provider) => {
                  const isPending = pendingProvider === provider.id;
                  return (
                    <button
                      key={provider.id}
                      type="button"
                      disabled={busy}
                      onClick={() => handleConnect(provider.id)}
                      className="group relative flex w-full items-center gap-3.5 overflow-hidden rounded-2xl border border-white/[0.08] bg-white/[0.028] p-3.5 text-left transition-all hover:border-cyan-300/30 hover:bg-cyan-300/[0.055] disabled:cursor-not-allowed disabled:opacity-55 disabled:hover:border-white/[0.08] disabled:hover:bg-white/[0.028]"
                    >
                      {provider.icon}
                      <span className="min-w-0 flex-1">
                        <span className="flex items-center gap-2">
                          <span className="text-[14px] font-semibold text-white">
                            {provider.name}
                          </span>
                          <span className="rounded-md border border-white/[0.07] bg-white/[0.03] px-1.5 py-0.5 font-mono text-[9px] uppercase tracking-[0.12em] text-slate-400">
                            {provider.tag}
                          </span>
                        </span>
                        <span className="mt-1 block truncate text-[11.5px] text-slate-400">
                          {provider.network}
                        </span>
                      </span>
                      {isPending && busy ? (
                        <Loader2
                          size={16}
                          aria-hidden="true"
                          className="shrink-0 animate-spin text-cyan-300"
                        />
                      ) : (
                        <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-white/[0.07] bg-white/[0.03] text-slate-400 transition-all group-hover:border-cyan-300/25 group-hover:bg-cyan-300/10 group-hover:text-cyan-200">
                          <ArrowRight size={14} aria-hidden="true" />
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>

              <div className="mt-4 min-h-[92px]">
                <AnimatePresence mode="wait" initial={false}>
                  {busy && pendingMeta ? (
                    <motion.div
                      key="busy"
                      initial={{ opacity: 0, y: 8 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -6 }}
                      transition={{ duration: 0.2 }}
                      className="rounded-2xl border border-cyan-300/20 bg-cyan-300/[0.05] p-4"
                      aria-live="polite"
                    >
                      <div className="flex items-center gap-3">
                        <Loader2
                          size={16}
                          aria-hidden="true"
                          className="shrink-0 animate-spin text-cyan-300"
                        />
                        <div>
                          <p className="text-[12.5px] font-medium text-cyan-50">
                            {step === "connecting"
                              ? `Requesting ${pendingMeta.name} handshake…`
                              : "Verifying session signature…"}
                          </p>
                          <p className="mt-0.5 font-mono text-[10px] text-slate-500">
                            {step === "connecting"
                              ? "SIMULATED WALLET CHANNEL · STEP 1/2"
                              : "SIMULATED WALLET CHANNEL · STEP 2/2"}
                          </p>
                        </div>
                      </div>
                      <div className="mt-3.5 h-1 overflow-hidden rounded-full bg-white/[0.07]">
                        <motion.div
                          className="h-full rounded-full bg-gradient-to-r from-cyan-300 to-emerald-400"
                          initial={{ width: "10%" }}
                          animate={{
                            width: step === "connecting" ? "48%" : "94%",
                          }}
                          transition={{ duration: 0.55, ease: "easeOut" }}
                        />
                      </div>
                    </motion.div>
                  ) : (
                    <motion.div
                      key="idle"
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      exit={{ opacity: 0 }}
                      className="glass-inset rounded-2xl p-4"
                    >
                      <div className="flex items-center justify-between gap-3 text-[11px]">
                        <span className="font-mono uppercase tracking-[0.14em] text-slate-500">
                          Network
                        </span>
                        <span className="flex items-center gap-1.5 font-mono text-[10.5px] text-emerald-200">
                          <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
                          AXEUR Mainnet · Chain 412
                        </span>
                      </div>
                      <div className="mt-3 h-px bg-white/[0.06]" />
                      <div className="mt-3 flex items-center justify-between gap-3 text-[11px]">
                        <span className="font-mono uppercase tracking-[0.14em] text-slate-500">
                          Session
                        </span>
                        <span className="font-mono text-[10.5px] text-slate-300">
                          Local simulation · 1,333 nodes available
                        </span>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>

              <p className="mt-3 flex items-start gap-2 text-[11px] leading-relaxed text-slate-500">
                <ShieldCheck
                  size={13}
                  aria-hidden="true"
                  className="mt-0.5 shrink-0 text-emerald-400/70"
                />
                Demo only — no keys, signatures, or real funds are requested.
                Disconnect at any time.
              </p>
            </motion.div>
          )}
        </AnimatePresence>
      </motion.div>
    </motion.div>
  );
}
