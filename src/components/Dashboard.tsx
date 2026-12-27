"use client";

import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { CheckCircle2 } from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  BASE_LINKS,
  BOOTSTRAP_BLOCK,
  EPOCH,
  INITIAL_LOGS,
  REGION_FILTERS,
  SPIKE_DURATION_MS,
  STAKE_MAX,
  STAKE_MIN,
  STATUS_FILTERS,
  TELEMETRY_INTERVAL_MS,
} from "@/data/network";
import { clamp, formatClock, formatDecimal, formatInteger } from "@/lib/format";
import { createInitialNodes, evolveNodes, findHub } from "@/lib/mesh";
import type { LogSeed } from "@/lib/mesh";
import type {
  HubNode,
  LogLine,
  RegionFilter,
  StakeNotice,
  StakePosition,
  StatusFilter,
  WalletSession,
} from "@/types/network";
import { BackgroundFX } from "./BackgroundFX";
import { CliConsole } from "./CliConsole";
import { Footer } from "./Footer";
import { GlobePanel } from "./GlobePanel";
import { Header } from "./Header";
import { HeroSection } from "./HeroSection";
import { NodeMatrix } from "./NodeMatrix";
import { StakeDrawer, StakePanel } from "./StakeDesk";
import { TelemetryInspector } from "./TelemetryInspector";
import { WalletModal } from "./WalletModal";

const MAX_LOGS = 200;
const AUTO_FEED_INTERVAL_MS = 2_200;
const SPIKE_SECONDS = Math.ceil(SPIKE_DURATION_MS / 1000);

export function Dashboard() {
  const reduceMotion = useReducedMotion();

  const [nodes, setNodes] = useState<HubNode[]>(createInitialNodes);
  const [selectedId, setSelectedId] = useState("london");
  const [regionFilter, setRegionFilter] = useState<RegionFilter>("all");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");
  const [focusKey, setFocusKey] = useState(0);
  const [autoRotate, setAutoRotate] = useState(true);
  const [blockHeight, setBlockHeight] = useState(BOOTSTRAP_BLOCK);

  const [logs, setLogs] = useState<LogLine[]>(() =>
    INITIAL_LOGS.map((line) => ({ ...line })),
  );

  const [wallet, setWallet] = useState<WalletSession | null>(null);
  const [walletOpen, setWalletOpen] = useState(false);

  const [stakeNodeId, setStakeNodeId] = useState("london");
  const [stakeAmount, setStakeAmount] = useState(5_000);
  const [positions, setPositions] = useState<StakePosition[]>([]);
  const [stakeDrawerOpen, setStakeDrawerOpen] = useState(false);
  const [lastStake, setLastStake] = useState<StakeNotice | null>(null);

  const [isSpiking, setIsSpiking] = useState(false);
  const [spikeSignal, setSpikeSignal] = useState(0);
  const [spikeRemaining, setSpikeRemaining] = useState(0);

  const logIdRef = useRef(100);
  const positionIdRef = useRef(0);
  const noticeIdRef = useRef(0);
  const spikeUntilRef = useRef(0);
  const nodesRef = useRef(nodes);
  const blockHeightRef = useRef(blockHeight);
  const feedCursorRef = useRef(0);

  const appendLogs = useCallback((seeds: LogSeed[]) => {
    if (seeds.length === 0) return;
    const time = formatClock(new Date());
    const nextLines: LogLine[] = seeds.map((seed) => {
      logIdRef.current += 1;
      return { id: logIdRef.current, time, ...seed };
    });
    setLogs((previous) => [...previous, ...nextLines].slice(-MAX_LOGS));
  }, []);

  const handleClearConsole = useCallback(() => {
    logIdRef.current += 1;
    setLogs([
      {
        id: logIdRef.current,
        time: formatClock(new Date()),
        kind: "dim",
        tag: "SYSTEM",
        text: "Log buffer cleared · background telemetry continues.",
      },
    ]);
  }, []);

  const triggerSpike = useCallback((): boolean => {
    const now = Date.now();
    if (spikeUntilRef.current > now) return false;
    spikeUntilRef.current = now + SPIKE_DURATION_MS;
    setIsSpiking(true);
    setSpikeRemaining(SPIKE_SECONDS);
    setSpikeSignal((value) => value + 1);
    setNodes(evolveNodes(nodesRef.current, true));
    appendLogs([
      {
        kind: "warn",
        tag: "STRESS",
        text: `Synthetic traffic burst injected across all 8 hubs · ${SPIKE_SECONDS}s window`,
      },
      {
        kind: "info",
        tag: "OPS",
        text: `Spike active · amplifying latency and throughput telemetry · rewards throttled`,
      },
    ]);
    return true;
  }, [appendLogs]);

  useEffect(() => {
    nodesRef.current = nodes;
  }, [nodes]);

  useEffect(() => {
    blockHeightRef.current = blockHeight;
  }, [blockHeight]);

  useEffect(() => {
    const tick = () => {
      const spikingNow = spikeUntilRef.current > Date.now();
      setNodes(evolveNodes(nodesRef.current, spikingNow));
      const increment = 1 + Math.floor(Math.random() * 2);
      setBlockHeight((previous) => previous + increment);
    };
    const interval = window.setInterval(tick, TELEMETRY_INTERVAL_MS);
    return () => window.clearInterval(interval);
  }, []);

  useEffect(() => {
    if (!isSpiking) return;
    const interval = window.setInterval(() => {
      const remaining = spikeUntilRef.current - Date.now();
      if (remaining <= 0) {
        spikeUntilRef.current = 0;
        setIsSpiking(false);
        setSpikeRemaining(0);
        appendLogs([
          {
            kind: "ok",
            tag: "RECOVERY",
            text: `Stress test complete · latency and throughput normalizing across ${nodesRef.current.length} hubs`,
          },
          {
            kind: "ok",
            tag: "PROOF",
            text: `Mesh integrity verified · epoch ${EPOCH} coverage proofs accepted · 0 dropped blocks`,
          },
        ]);
        return;
      }
      setSpikeRemaining(Math.ceil(remaining / 1000));
    }, 200);
    return () => window.clearInterval(interval);
  }, [isSpiking, appendLogs]);

  useEffect(() => {
    const feed = () => {
      const list = nodesRef.current;
      if (list.length === 0) return;
      const cursor = feedCursorRef.current;
      feedCursorRef.current = cursor + 1;
      const node = list[cursor % list.length];
      const spikingNow = spikeUntilRef.current > Date.now();

      if (spikingNow && cursor % 2 === 0) {
        const queue = 360 + ((cursor * 173) % 640);
        appendLogs([
          {
            kind: "warn",
            tag: "STRESS",
            text: `${node.city} (${node.code}) under backpressure · ${formatDecimal(node.latencyMs, 1)} ms · queue ${formatInteger(queue)} relays`,
          },
        ]);
        return;
      }

      let seed: LogSeed;
      switch (cursor % 6) {
        case 0: {
          const tx = 96 + ((cursor * 37) % 160);
          const finality = Math.round(node.latencyMs * 8 + 310);
          seed = {
            kind: "feed",
            tag: "BLOCK",
            text: `#${formatInteger(blockHeightRef.current + 1)} verified by ${node.city} (${node.code}) · ${tx} tx · finality ${finality} ms`,
          };
          break;
        }
        case 1:
          seed = {
            kind: "feed",
            tag: "HEARTBEAT",
            text: `${node.city} (${node.code}) · ${formatDecimal(node.latencyMs, 1)} ms · ${formatDecimal(node.throughputGbps, 1)} Gbps · uptime ${formatDecimal(node.uptimePct, 3)}%`,
          };
          break;
        case 2: {
          const [fromId, toId] = BASE_LINKS[cursor % BASE_LINKS.length];
          const from = list.find((item) => item.id === fromId) ?? node;
          const to = list.find((item) => item.id === toId) ?? node;
          seed = {
            kind: "feed",
            tag: "ROUTE",
            text: `Corridor ${from.code} → ${to.code} settled · ${formatDecimal((from.latencyMs + to.latencyMs) * 0.62, 1)} ms · ${formatDecimal(from.throughputGbps * 0.12, 1)} Gbps relayed`,
          };
          break;
        }
        case 3:
          seed = {
            kind: "ok",
            tag: "PROOF",
            text: `Coverage proof accepted · ${node.city} (${node.code}) beacon attestation · epoch ${EPOCH}`,
          };
          break;
        case 4:
          seed = {
            kind: "ok",
            tag: "REWARD",
            text: `Epoch reward accrual · +${formatDecimal(node.rewards * 0.0004, 2)} AXEUR routed to ${node.code} cluster delegators`,
          };
          break;
        default:
          seed = {
            kind: "info",
            tag: "MESH",
            text: `Gossip mesh healthy · ${formatInteger(node.peers)} peers on ${node.code} · ${formatInteger(node.nodeCount)} physical nodes reporting`,
          };
      }
      appendLogs([seed]);
    };
    const interval = window.setInterval(feed, AUTO_FEED_INTERVAL_MS);
    return () => window.clearInterval(interval);
  }, [appendLogs]);

  useEffect(() => {
    if (!lastStake) return;
    const timeout = window.setTimeout(() => setLastStake(null), 3800);
    return () => window.clearTimeout(timeout);
  }, [lastStake]);

  const visibleNodes = useMemo(
    () =>
      nodes.filter(
        (node) =>
          (regionFilter === "all" || node.regionKey === regionFilter) &&
          (statusFilter === "all" || node.status === statusFilter),
      ),
    [nodes, regionFilter, statusFilter],
  );

  const inspectedNode = useMemo(
    () =>
      visibleNodes.find((node) => node.id === selectedId) ??
      visibleNodes[0] ??
      null,
    [visibleNodes, selectedId],
  );

  const applyFilters = (nextRegion: RegionFilter, nextStatus: StatusFilter) => {
    const nextVisible = nodes.filter(
      (node) =>
        (nextRegion === "all" || node.regionKey === nextRegion) &&
        (nextStatus === "all" || node.status === nextStatus),
    );
    if (nextVisible.length > 0) {
      if (!nextVisible.some((node) => node.id === selectedId)) {
        setSelectedId(nextVisible[0].id);
        setFocusKey((value) => value + 1);
      }
      if (!nextVisible.some((node) => node.id === stakeNodeId)) {
        setStakeNodeId(nextVisible[0].id);
      }
    }
    setRegionFilter(nextRegion);
    setStatusFilter(nextStatus);
  };

  const handleRegionChange = (region: RegionFilter) =>
    applyFilters(region, statusFilter);
  const handleStatusChange = (status: StatusFilter) =>
    applyFilters(regionFilter, status);
  const handleResetFilters = () => applyFilters("all", "all");

  const handleSelectNode = useCallback((id: string) => {
    setSelectedId(id);
    setFocusKey((value) => value + 1);
  }, []);

  const handleResetView = useCallback(() => {
    setFocusKey((value) => value + 1);
  }, []);

  const handleToggleAutoRotate = useCallback(() => {
    setAutoRotate((value) => !value);
  }, []);

  const handleOpenWallet = useCallback(() => setWalletOpen(true), []);
  const handleCloseWallet = useCallback(() => setWalletOpen(false), []);

  const handleWalletConnect = useCallback(
    (session: WalletSession) => {
      setWallet(session);
      appendLogs([
        {
          kind: "ok",
          tag: "WALLET",
          text: `Session connected · ${
            session.provider === "phantom" ? "Phantom" : "MetaMask"
          } · ${session.address} · ${formatDecimal(session.balance, 2)} AXEUR available`,
        },
      ]);
    },
    [appendLogs],
  );

  const handleWalletDisconnect = useCallback(() => {
    setWallet(null);
    setWalletOpen(false);
    appendLogs([
      {
        kind: "info",
        tag: "WALLET",
        text: "Session disconnected · local simulated signing state cleared",
      },
    ]);
  }, [appendLogs]);

  const executeStake = useCallback(
    (targetNodeId: string, rawAmount: number): boolean => {
      const node = nodesRef.current.find((item) => item.id === targetNodeId);
      if (!node || !Number.isFinite(rawAmount)) return false;
      const amount = clamp(Math.round(rawAmount), STAKE_MIN, STAKE_MAX);
      const daily = (amount * (node.apy / 100)) / 365;
      positionIdRef.current += 1;
      const position: StakePosition = {
        id: `position-${positionIdRef.current}`,
        nodeId: node.id,
        amount,
        apy: node.apy,
        createdAt: Date.now(),
      };
      setPositions((previous) => [position, ...previous]);
      setNodes((previous) =>
        previous.map((item) =>
          item.id === node.id
            ? { ...item, stakedTokens: item.stakedTokens + amount }
            : item,
        ),
      );
      appendLogs([
        {
          kind: "ok",
          tag: "DELEGATE",
          text: `Simulated ${formatInteger(amount)} AXEUR → ${node.city} (${node.code}) · ${formatDecimal(node.apy, 1)}% APY · +${formatDecimal(daily, 2)} AXEUR/day`,
        },
      ]);
      noticeIdRef.current += 1;
      setLastStake({
        id: noticeIdRef.current,
        text: `Delegated ${formatInteger(amount)} AXEUR to ${node.city} · +${formatDecimal(daily, 2)} AXEUR/day simulated`,
        tone: "success",
      });
      return true;
    },
    [appendLogs],
  );

  const handleSimulateStake = useCallback(() => {
    const target = nodesRef.current.find((item) => item.id === stakeNodeId);
    if (!target) return;
    executeStake(target.id, stakeAmount);
  }, [executeStake, stakeAmount, stakeNodeId]);

  const handleRemovePosition = useCallback(
    (positionId: string) => {
      const position = positions.find((item) => item.id === positionId);
      if (!position) return;
      setPositions((previous) =>
        previous.filter((item) => item.id !== positionId),
      );
      setNodes((previous) =>
        previous.map((node) =>
          node.id === position.nodeId
            ? {
                ...node,
                stakedTokens: Math.max(0, node.stakedTokens - position.amount),
              }
            : node,
        ),
      );
      const node = nodesRef.current.find(
        (item) => item.id === position.nodeId,
      );
      appendLogs([
        {
          kind: "info",
          tag: "UNDELEGATE",
          text: `Removed ${formatInteger(position.amount)} AXEUR simulation from ${node?.city ?? position.nodeId}${node ? ` (${node.code})` : ""} · principal released`,
        },
      ]);
    },
    [appendLogs, positions],
  );

  const handleDelegate = useCallback((id: string) => {
    setStakeNodeId(id);
    setStakeAmount((previous) => clamp(previous, STAKE_MIN, STAKE_MAX));
    setStakeDrawerOpen(true);
  }, []);

  const handleOpenDrawer = useCallback(() => setStakeDrawerOpen(true), []);
  const handleCloseDrawer = useCallback(() => setStakeDrawerOpen(false), []);

  const handlePingNode = useCallback(
    (id: string) => {
      const node = nodesRef.current.find((item) => item.id === id);
      if (!node) return;
      const spikingNow = spikeUntilRef.current > Date.now();
      appendLogs([
        {
          kind: spikingNow ? "warn" : "ok",
          tag: "PING",
          text: `PONG ${node.city} (${node.code}) · ${formatDecimal(node.latencyMs, 1)} ms · ${formatDecimal(node.throughputGbps, 1)} Gbps · ${formatInteger(node.peers)} peers${
            spikingNow ? " · reply degraded by stress test" : ""
          }`,
        },
      ]);
    },
    [appendLogs],
  );

  const handleCommand = useCallback(
    (raw: string) => {
      const command = raw.trim();
      if (!command) return;
      const parts = command.split(/\s+/);
      const verb = parts[0].toLowerCase();
      const args = parts.slice(1);
      const echo: LogSeed = {
        kind: "cmd",
        tag: "CMD",
        text: `$ ${command}`,
      };

      if (verb === "clear") {
        handleClearConsole();
        return;
      }

      if (verb === "help" || verb === "?") {
        appendLogs([
          echo,
          { kind: "info", tag: "HELP", text: "Available commands" },
          { kind: "dim", tag: "HELP", text: "  status                Mesh health, latency, throughput, epoch" },
          { kind: "dim", tag: "HELP", text: "  nodes                 List hubs visible under current filters" },
          { kind: "dim", tag: "HELP", text: "  ping [hub]            Probe a hub by city, code, id, or country" },
          { kind: "dim", tag: "HELP", text: "  stake [amount] [hub]  Simulate delegation (100–50,000 AXEUR)" },
          { kind: "dim", tag: "HELP", text: "  spike                 Inject an 8s synthetic traffic spike" },
          { kind: "dim", tag: "HELP", text: "  connect               Open the wallet access modal" },
          { kind: "dim", tag: "HELP", text: "  whoami                Show wallet session and portfolio" },
          { kind: "dim", tag: "HELP", text: "  clear                 Clear the console output" },
        ]);
        return;
      }

      if (verb === "status") {
        const totalNodes = visibleNodes.reduce(
          (sum, node) => sum + node.nodeCount,
          0,
        );
        const bandwidth = visibleNodes.reduce(
          (sum, node) => sum + node.throughputGbps,
          0,
        );
        const activeHubs = visibleNodes.filter(
          (node) => node.status === "active",
        ).length;
        const avgLatency =
          totalNodes > 0
            ? visibleNodes.reduce(
                (sum, node) => sum + node.latencyMs * node.nodeCount,
                0,
              ) / totalNodes
            : 0;
        const spikingNow = spikeUntilRef.current > Date.now();
        const regionLabel =
          REGION_FILTERS.find((item) => item.value === regionFilter)?.label ??
          regionFilter;
        const statusLabel =
          STATUS_FILTERS.find((item) => item.value === statusFilter)?.label ??
          statusFilter;
        const lines: LogSeed[] = [
          echo,
          {
            kind: spikingNow ? "warn" : "ok",
            tag: "STATUS",
            text: `${visibleNodes.length}/8 hubs in view · ${formatInteger(totalNodes)} physical nodes · ${activeHubs} active / ${visibleNodes.length - activeHubs} syncing`,
          },
          {
            kind: "info",
            tag: "STATUS",
            text: `Latency ${
              totalNodes > 0
                ? `${formatDecimal(avgLatency, 1)} ms avg`
                : "n/a"
            } · throughput ${formatDecimal(
              bandwidth,
              1,
            )} Gbps · epoch ${EPOCH}${spikingNow ? " · stress test active" : ""}`,
          },
        ];
        if (regionFilter !== "all" || statusFilter !== "all") {
          lines.push({
            kind: "dim",
            tag: "FILTER",
            text: `Filters active — region: ${regionLabel}, status: ${statusLabel}.`,
          });
        }
        appendLogs(lines);
        return;
      }

      if (verb === "nodes") {
        if (visibleNodes.length === 0) {
          appendLogs([
            echo,
            {
              kind: "warn",
              tag: "NODES",
              text: "No hubs match the active filters. Reset region/status filters in the hub matrix.",
            },
          ]);
          return;
        }
        appendLogs([
          echo,
          {
            kind: "info",
            tag: "NODES",
            text: `${visibleNodes.length} hub${
              visibleNodes.length === 1 ? "" : "s"
            } in view${visibleNodes.length < 8 ? " (filtered)" : ""}`,
          },
          ...visibleNodes.map(
            (node): LogSeed => ({
              kind: node.status === "active" ? "feed" : "warn",
              tag: node.code,
              text: `${node.city} · ${
                node.status === "active" ? "active" : "syncing"
              } · ${formatDecimal(node.latencyMs, 1)} ms · ${formatDecimal(
                node.throughputGbps,
                1,
              )} Gbps · ${formatInteger(
                node.nodeCount,
              )} nodes · ${formatDecimal(node.apy, 1)}% APY`,
            }),
          ),
        ]);
        return;
      }

      if (verb === "ping") {
        const query = args.join(" ");
        const fallback =
          inspectedNode ??
          (selectedId
            ? nodes.find((node) => node.id === selectedId)
            : undefined);
        const target = query ? findHub(nodes, query) : fallback;
        if (!target) {
          appendLogs([
            echo,
            {
              kind: "err",
              tag: "PING",
              text: query
                ? `Unknown hub "${query}". Try london, nyc, tokyo, frankfurt, singapore, sao paulo, sydney, or dubai.`
                : "No hub selected. Usage: ping <hub> — e.g. ping tokyo.",
            },
          ]);
          return;
        }
        const spikingNow = spikeUntilRef.current > Date.now();
        const probeMs = spikingNow
          ? target.latencyMs + 12 + Math.random() * 8
          : target.latencyMs * (0.98 + Math.random() * 0.05);
        appendLogs([
          echo,
          {
            kind: spikingNow ? "warn" : "ok",
            tag: "PING",
            text: `PONG ${target.city} (${target.code}) · ${formatDecimal(
              probeMs,
              1,
            )} ms · ${formatDecimal(
              target.throughputGbps,
              1,
            )} Gbps · ${formatInteger(target.peers)} peers · ${formatDecimal(
              target.uptimePct,
              3,
            )}% uptime${spikingNow ? " · degraded by stress test" : ""}`,
          },
        ]);
        return;
      }

      if (verb === "stake") {
        let amount = stakeAmount;
        let hubQuery = "";
        if (args.length > 0) {
          const numeric = Number(args[0].replace(/,/g, ""));
          if (Number.isFinite(numeric)) {
            amount = numeric;
            hubQuery = args.slice(1).join(" ");
          } else {
            hubQuery = args.join(" ");
          }
        }
        const rounded = Math.round(amount);
        if (
          !Number.isFinite(rounded) ||
          rounded < STAKE_MIN ||
          rounded > STAKE_MAX
        ) {
          appendLogs([
            echo,
            {
              kind: "err",
              tag: "STAKE",
              text: `Amount must be between ${formatInteger(
                STAKE_MIN,
              )} and ${formatInteger(STAKE_MAX)} AXEUR. Usage: stake [amount] [hub]`,
            },
          ]);
          return;
        }
        const fallbackNode =
          nodes.find((node) => node.id === stakeNodeId) ??
          inspectedNode ??
          null;
        const target = hubQuery ? findHub(nodes, hubQuery) : fallbackNode;
        if (!target) {
          appendLogs([
            echo,
            {
              kind: "err",
              tag: "STAKE",
              text: hubQuery
                ? `Unknown hub "${hubQuery}". Try london, nyc, tokyo, frankfurt, singapore, sao paulo, sydney, or dubai.`
                : "No delegation hub selected.",
            },
          ]);
          return;
        }
        appendLogs([echo]);
        setStakeNodeId(target.id);
        setStakeAmount(rounded);
        executeStake(target.id, rounded);
        return;
      }

      if (verb === "spike") {
        appendLogs([echo]);
        if (!triggerSpike()) {
          const remaining = Math.max(
            0,
            Math.ceil((spikeUntilRef.current - Date.now()) / 1000),
          );
          appendLogs([
            {
              kind: "warn",
              tag: "STRESS",
              text: `Stress test already active${
                remaining > 0 ? ` · ${remaining}s remaining` : ""
              }.`,
            },
          ]);
        }
        return;
      }

      if (verb === "connect") {
        appendLogs([echo]);
        if (wallet) {
          appendLogs([
            {
              kind: "info",
              tag: "WALLET",
              text: `Already connected · ${
                wallet.provider === "phantom" ? "Phantom" : "MetaMask"
              } · ${wallet.address} · ${formatDecimal(
                wallet.balance,
                2,
              )} AXEUR`,
            },
          ]);
        } else {
          setWalletOpen(true);
          appendLogs([
            {
              kind: "info",
              tag: "WALLET",
              text: "Opening wallet access modal · choose Phantom or MetaMask to continue",
            },
          ]);
        }
        return;
      }

      if (verb === "whoami") {
        const totalStaked = positions.reduce(
          (sum, position) => sum + position.amount,
          0,
        );
        if (wallet) {
          appendLogs([
            echo,
            {
              kind: "ok",
              tag: "WHOAMI",
              text: `${
                wallet.provider === "phantom" ? "Phantom" : "MetaMask"
              } signer · ${wallet.address} · ${formatDecimal(
                wallet.balance,
                2,
              )} AXEUR available`,
            },
            {
              kind: "info",
              tag: "PORTFOLIO",
              text: `${positions.length} simulated position${
                positions.length === 1 ? "" : "s"
              } · ${formatInteger(totalStaked)} AXEUR staked · inspecting ${
                inspectedNode?.city ?? "no hub"
              }`,
            },
          ]);
        } else {
          appendLogs([
            echo,
            {
              kind: "info",
              tag: "WHOAMI",
              text: `Guest session · no wallet connected · ${
                positions.length
              } simulated position${
                positions.length === 1 ? "" : "s"
              } (${formatInteger(
                totalStaked,
              )} AXEUR) · run connect to link a wallet`,
            },
          ]);
        }
        return;
      }

      appendLogs([
        echo,
        {
          kind: "err",
          tag: "ERROR",
          text: `Unknown command "${verb}". Type help to list available commands.`,
        },
      ]);
    },
    [
      appendLogs,
      executeStake,
      handleClearConsole,
      inspectedNode,
      nodes,
      positions,
      regionFilter,
      selectedId,
      stakeAmount,
      stakeNodeId,
      statusFilter,
      triggerSpike,
      visibleNodes,
      wallet,
    ],
  );

  return (
    <div className="relative min-h-screen overflow-x-clip bg-[#05070a] text-slate-100">
      <BackgroundFX />

      <div className="relative z-10 flex min-h-screen flex-col">
        <Header wallet={wallet} onOpenWallet={handleOpenWallet} />

        <main className="mx-auto w-full max-w-[1600px] flex-1 px-4 pb-10 pt-8 sm:px-6 sm:pt-10 lg:px-8 lg:pt-12">
          <HeroSection
            visibleNodes={visibleNodes}
            blockHeight={blockHeight}
            isSpiking={isSpiking}
            spikeRemaining={spikeRemaining}
            onSpike={() => {
              triggerSpike();
            }}
          />

          <section
            id="topology"
            aria-label="Global topology and telemetry inspector"
            className="mt-6 grid scroll-mt-24 grid-cols-1 gap-4 xl:grid-cols-12"
          >
            <div className="min-w-0 xl:col-span-8">
              <GlobePanel
                visibleNodes={visibleNodes}
                selectedId={inspectedNode?.id ?? null}
                isSpiking={isSpiking}
                spikeSignal={spikeSignal}
                autoRotate={autoRotate}
                focusKey={focusKey}
                onSelect={handleSelectNode}
                onToggleAutoRotate={handleToggleAutoRotate}
                onResetView={handleResetView}
              />
            </div>
            <div className="min-w-0 xl:col-span-4">
              <TelemetryInspector
                node={inspectedNode}
                isSpiking={isSpiking}
                onDelegate={handleDelegate}
                onPing={handlePingNode}
                onResetFilters={handleResetFilters}
              />
            </div>
          </section>

          <section
            id="nodes"
            aria-label="Hub telemetry matrix"
            className="mt-6 scroll-mt-24"
          >
            <NodeMatrix
              nodes={visibleNodes}
              allNodes={nodes}
              selectedId={inspectedNode?.id ?? null}
              regionFilter={regionFilter}
              statusFilter={statusFilter}
              onRegionChange={handleRegionChange}
              onStatusChange={handleStatusChange}
              onResetFilters={handleResetFilters}
              onSelect={handleSelectNode}
              onDelegate={handleDelegate}
            />
          </section>

          <section
            id="stake"
            aria-label="Stake simulator and active delegations"
            className="mt-6 scroll-mt-24"
          >
            <StakePanel
              nodes={nodes}
              nodeId={stakeNodeId}
              amount={stakeAmount}
              positions={positions}
              onNodeChange={setStakeNodeId}
              onAmountChange={setStakeAmount}
              onStake={handleSimulateStake}
              onRemovePosition={handleRemovePosition}
              onOpenDrawer={handleOpenDrawer}
            />
          </section>

          <div className="mt-6">
            <CliConsole
              logs={logs}
              isSpiking={isSpiking}
              onCommand={handleCommand}
              onClear={handleClearConsole}
            />
          </div>
        </main>

        <Footer />
      </div>

      <StakeDrawer
        open={stakeDrawerOpen}
        onClose={handleCloseDrawer}
        nodes={nodes}
        nodeId={stakeNodeId}
        amount={stakeAmount}
        positions={positions}
        onNodeChange={setStakeNodeId}
        onAmountChange={setStakeAmount}
        onStake={handleSimulateStake}
        onRemovePosition={handleRemovePosition}
      />

      <AnimatePresence>
        {walletOpen ? (
          <WalletModal
            key="wallet-modal"
            wallet={wallet}
            onConnect={handleWalletConnect}
            onDisconnect={handleWalletDisconnect}
            onClose={handleCloseWallet}
          />
        ) : null}
      </AnimatePresence>

      <AnimatePresence>
        {lastStake ? (
          <motion.div
            key={lastStake.id}
            role="status"
            aria-live="polite"
            initial={
              reduceMotion ? false : { opacity: 0, y: 18, scale: 0.97 }
            }
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 10, scale: 0.98 }}
            transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
            className="pointer-events-none fixed inset-x-0 bottom-5 z-[95] flex justify-center px-4"
          >
            <div className="glass-panel flex max-w-md items-center gap-3 rounded-2xl border-emerald-300/25 px-4 py-3 shadow-[0_28px_70px_-26px_rgba(0,0,0,0.95),0_0_50px_-28px_rgba(16,185,129,0.8)]">
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border border-emerald-300/25 bg-emerald-300/10 text-emerald-200">
                <CheckCircle2 size={15} aria-hidden="true" />
              </span>
              <div className="min-w-0">
                <p className="font-mono text-[9px] uppercase tracking-[0.16em] text-emerald-300/80">
                  Delegation simulated
                </p>
                <p className="mt-0.5 text-[12px] font-medium leading-snug text-slate-100">
                  {lastStake.text}
                </p>
              </div>
            </div>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </div>
  );
}
