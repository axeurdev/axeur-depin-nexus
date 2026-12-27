"use client";

import {
  Activity,
  ArrowDown,
  CornerDownLeft,
  Terminal,
  Trash2,
  X,
} from "lucide-react";
import { useEffect, useRef, useState } from "react";
import type { FormEvent, KeyboardEvent, UIEvent } from "react";
import type { LogKind, LogLine } from "@/types/network";

interface CliConsoleProps {
  logs: LogLine[];
  isSpiking: boolean;
  onCommand: (command: string) => void;
  onClear: () => void;
}

const QUICK_COMMANDS = ["status", "nodes", "ping tokyo", "help"] as const;

const LOG_KIND_STYLES: Record<
  LogKind,
  { tag: string; text: string; row: string }
> = {
  feed: {
    tag: "border-cyan-300/20 bg-cyan-300/[0.065] text-cyan-200/90",
    text: "text-slate-300",
    row: "",
  },
  info: {
    tag: "border-sky-300/20 bg-sky-300/[0.06] text-sky-200/90",
    text: "text-slate-300",
    row: "",
  },
  ok: {
    tag: "border-emerald-300/20 bg-emerald-300/[0.07] text-emerald-200/90",
    text: "text-slate-200",
    row: "",
  },
  warn: {
    tag: "border-amber-300/25 bg-amber-300/[0.085] text-amber-200",
    text: "text-amber-100/90",
    row: "bg-amber-300/[0.025]",
  },
  err: {
    tag: "border-rose-300/25 bg-rose-300/[0.085] text-rose-200",
    text: "text-rose-100/90",
    row: "bg-rose-300/[0.025]",
  },
  cmd: {
    tag: "border-violet-300/25 bg-violet-300/[0.075] text-violet-200",
    text: "font-medium text-cyan-50",
    row: "bg-cyan-300/[0.03]",
  },
  dim: {
    tag: "border-white/[0.07] bg-white/[0.03] text-slate-500",
    text: "text-slate-500",
    row: "",
  },
};

export function CliConsole({
  logs,
  isSpiking,
  onCommand,
  onClear,
}: CliConsoleProps) {
  const [input, setInput] = useState("");
  const [showJump, setShowJump] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);
  const pinnedRef = useRef(true);
  const historyRef = useRef<string[]>([]);
  const historyIndexRef = useRef(-1);
  const draftRef = useRef("");

  useEffect(() => {
    const viewport = scrollRef.current;
    if (!viewport || !pinnedRef.current) return;
    viewport.scrollTop = viewport.scrollHeight;
  }, [logs]);

  const scrollToLive = () => {
    const viewport = scrollRef.current;
    if (!viewport) return;
    pinnedRef.current = true;
    setShowJump(false);
    viewport.scrollTo({ top: viewport.scrollHeight, behavior: "smooth" });
  };

  const handleScroll = (event: UIEvent<HTMLDivElement>) => {
    const viewport = event.currentTarget;
    const distance =
      viewport.scrollHeight - viewport.scrollTop - viewport.clientHeight;
    const pinned = distance <= 32;
    pinnedRef.current = pinned;
    const nextShowJump = !pinned;
    setShowJump((previous) =>
      previous === nextShowJump ? previous : nextShowJump,
    );
  };

  const execute = (raw: string) => {
    const command = raw.trim();
    if (!command) return;
    historyRef.current = [...historyRef.current.slice(-49), command];
    historyIndexRef.current = -1;
    draftRef.current = "";
    setInput("");
    onCommand(command);
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    execute(input);
  };

  const handleInputKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    const history = historyRef.current;
    if (event.key === "ArrowUp") {
      if (history.length === 0) return;
      event.preventDefault();
      if (historyIndexRef.current === -1) {
        draftRef.current = input;
        historyIndexRef.current = history.length - 1;
      } else {
        historyIndexRef.current = Math.max(0, historyIndexRef.current - 1);
      }
      setInput(history[historyIndexRef.current]);
      return;
    }
    if (event.key === "ArrowDown") {
      if (historyIndexRef.current === -1) return;
      event.preventDefault();
      const nextIndex = historyIndexRef.current + 1;
      if (nextIndex >= history.length) {
        historyIndexRef.current = -1;
        setInput(draftRef.current);
      } else {
        historyIndexRef.current = nextIndex;
        setInput(history[nextIndex]);
      }
      return;
    }
    if (event.key === "Escape") {
      historyIndexRef.current = -1;
      draftRef.current = "";
      setInput("");
    }
  };

  const handleClear = () => {
    pinnedRef.current = true;
    setShowJump(false);
    onClear();
  };

  return (
    <section
      id="console"
      aria-labelledby="console-title"
      className="glass-panel scroll-mt-24 overflow-hidden rounded-2xl"
    >
      <div className="relative z-10 flex flex-wrap items-center justify-between gap-3 border-b border-white/[0.06] p-5 sm:p-6">
        <div className="min-w-0">
          <div className="flex items-center gap-2 font-mono text-[10px] uppercase tracking-[0.2em] text-cyan-300/75">
            <Terminal size={12} aria-hidden="true" />
            Nexus CLI
          </div>
          <div className="mt-2 flex flex-wrap items-baseline gap-x-3 gap-y-1">
            <h2
              id="console-title"
              className="font-display text-[24px] font-medium tracking-[-0.03em] text-white"
            >
              Command console
            </h2>
            <p className="text-[12px] text-slate-500">
              Query the live mesh, ping hubs, simulate stake, or run a stress
              test.
            </p>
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
            <Activity
              size={11}
              aria-hidden="true"
              className={isSpiking ? "animate-pulse" : ""}
            />
            {isSpiking ? "Stress active" : "Streaming"}
          </span>
          <button
            type="button"
            onClick={handleClear}
            disabled={logs.length === 0}
            title="Clear console output"
            className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-white/[0.08] bg-white/[0.03] px-2.5 font-mono text-[9.5px] uppercase tracking-[0.12em] text-slate-400 transition-colors hover:border-rose-300/30 hover:bg-rose-300/[0.07] hover:text-rose-200 disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:border-white/[0.08] disabled:hover:bg-white/[0.03] disabled:hover:text-slate-400"
          >
            <Trash2 size={12} aria-hidden="true" />
            Clear
          </button>
        </div>
      </div>

      <div className="relative z-10 p-3 sm:p-5">
        <div
          className={`terminal-surface overflow-hidden rounded-2xl border transition-colors duration-500 ${
            isSpiking ? "border-amber-300/20" : "border-white/[0.07]"
          }`}
        >
          <div className="flex items-center justify-between gap-3 border-b border-white/[0.06] px-3.5 py-2.5 sm:px-4">
            <div className="flex items-center gap-2.5">
              <span className="flex items-center gap-1.5" aria-hidden="true">
                <span className="h-2 w-2 rounded-full bg-rose-400/70" />
                <span className="h-2 w-2 rounded-full bg-amber-300/70" />
                <span className="h-2 w-2 rounded-full bg-emerald-400/70" />
              </span>
              <span className="font-mono text-[10px] uppercase tracking-[0.16em] text-slate-500">
                axeur@nexus — telemetry shell
              </span>
            </div>
            <span className="hidden items-center gap-1.5 font-mono text-[9px] uppercase tracking-[0.14em] text-slate-600 sm:inline-flex">
              <span
                className={`h-1.5 w-1.5 rounded-full ${
                  isSpiking ? "bg-amber-400" : "soft-pulse bg-cyan-400"
                }`}
              />
              tail -f /var/log/mesh
            </span>
          </div>

          <div className="relative">
            <div
              ref={scrollRef}
              onScroll={handleScroll}
              role="log"
              aria-live="polite"
              aria-relevant="additions"
              aria-label="Nexus CLI output"
              tabIndex={0}
              className="custom-scrollbar h-[300px] overflow-y-auto px-2 py-2.5 outline-none focus-visible:ring-1 focus-visible:ring-inset focus-visible:ring-cyan-300/30 sm:h-[340px] sm:px-3"
            >
              {logs.length === 0 ? (
                <div className="flex h-full flex-col items-center justify-center px-6 text-center">
                  <Terminal
                    size={22}
                    aria-hidden="true"
                    className="text-slate-700"
                  />
                  <p className="mt-3 font-mono text-[11px] text-slate-500">
                    Output buffer is empty.
                  </p>
                  <p className="mt-1 font-mono text-[10px] text-slate-600">
                    Type{" "}
                    <span className="text-cyan-300/80">help</span> or pick a
                    quick command below.
                  </p>
                </div>
              ) : (
                logs.map((line) => {
                  const style = LOG_KIND_STYLES[line.kind];
                  return (
                    <div
                      key={line.id}
                      className={`flex items-start gap-2 rounded-md px-1.5 py-1 font-mono text-[11px] leading-[1.7] sm:gap-2.5 sm:px-2 sm:text-[11.5px] ${style.row}`}
                    >
                      <span className="mt-0.5 hidden w-[54px] shrink-0 text-[9.5px] tabular-nums text-slate-600 sm:inline">
                        {line.time}
                      </span>
                      <span
                        className={`mt-0.5 inline-flex h-[18px] min-w-[70px] shrink-0 items-center justify-center rounded border px-1.5 text-[8px] font-medium uppercase tracking-[0.1em] ${style.tag}`}
                      >
                        {line.tag}
                      </span>
                      <span
                        className={`min-w-0 flex-1 whitespace-pre-wrap break-words ${style.text}`}
                      >
                        {line.text}
                      </span>
                    </div>
                  );
                })
              )}
            </div>

            {showJump && logs.length > 0 ? (
              <button
                type="button"
                onClick={scrollToLive}
                className="absolute bottom-3 right-3 inline-flex items-center gap-1.5 rounded-lg border border-cyan-300/30 bg-[#061018]/95 px-2.5 py-1.5 font-mono text-[9.5px] uppercase tracking-[0.12em] text-cyan-100 shadow-[0_14px_34px_-16px_rgba(0,0,0,0.95)] backdrop-blur-md transition-colors hover:border-cyan-300/55 hover:bg-cyan-300/[0.1]"
              >
                <ArrowDown size={12} aria-hidden="true" />
                Jump to live
              </button>
            ) : null}
          </div>

          <div className="border-t border-white/[0.06] bg-black/25 px-3 py-3 sm:px-4">
            <div className="no-scrollbar flex items-center gap-1.5 overflow-x-auto pb-2.5">
              <span className="mr-0.5 shrink-0 font-mono text-[9px] uppercase tracking-[0.14em] text-slate-600">
                Quick
              </span>
              {QUICK_COMMANDS.map((command) => (
                <button
                  key={command}
                  type="button"
                  onClick={() => execute(command)}
                  className="shrink-0 rounded-lg border border-white/[0.07] bg-white/[0.025] px-2.5 py-1 font-mono text-[10px] text-slate-400 transition-colors hover:border-cyan-300/30 hover:bg-cyan-300/[0.07] hover:text-cyan-100"
                >
                  {command}
                </button>
              ))}
            </div>

            <form
              onSubmit={handleSubmit}
              className="flex items-center gap-2 rounded-xl border border-white/[0.08] bg-[#03070c]/85 px-3 transition-colors focus-within:border-cyan-300/40 focus-within:shadow-[0_0_30px_-18px_rgba(0,240,255,0.85)]"
            >
              <label htmlFor="nexus-cli-input" className="sr-only">
                Enter a Nexus CLI command
              </label>
              <span
                aria-hidden="true"
                className="shrink-0 select-none font-mono text-[11px] font-medium text-emerald-300/85 sm:text-[11.5px]"
              >
                axeur@nexus:~$
              </span>
              <input
                id="nexus-cli-input"
                value={input}
                onChange={(event) => {
                  historyIndexRef.current = -1;
                  setInput(event.target.value);
                }}
                onKeyDown={handleInputKeyDown}
                placeholder="Type a command… (try help)"
                autoComplete="off"
                autoCapitalize="off"
                spellCheck={false}
                className="min-w-0 flex-1 bg-transparent py-2.5 font-mono text-[12px] text-slate-100 caret-cyan-300 outline-none placeholder:text-slate-600"
              />
              {input ? (
                <button
                  type="button"
                  onClick={() => {
                    historyIndexRef.current = -1;
                    setInput("");
                  }}
                  aria-label="Clear command input"
                  className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md text-slate-600 transition-colors hover:bg-white/[0.05] hover:text-slate-300"
                >
                  <X size={12} aria-hidden="true" />
                </button>
              ) : null}
              <button
                type="submit"
                disabled={!input.trim()}
                className="inline-flex h-8 shrink-0 items-center gap-1.5 rounded-lg border border-cyan-300/25 bg-cyan-300/[0.08] px-2.5 font-mono text-[10px] font-medium uppercase tracking-[0.1em] text-cyan-100 transition-colors hover:border-cyan-300/45 hover:bg-cyan-300/[0.14] disabled:cursor-not-allowed disabled:opacity-35 disabled:hover:border-cyan-300/25 disabled:hover:bg-cyan-300/[0.08]"
              >
                Run
                <CornerDownLeft size={11} aria-hidden="true" />
              </button>
            </form>

            <p className="mt-2 hidden font-mono text-[9px] uppercase tracking-[0.12em] text-slate-600 sm:block">
              Enter to execute · ↑ ↓ command history · Esc clears input
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
