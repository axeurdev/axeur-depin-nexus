import { BASE_NODES, BASE_NODE_MAP } from "@/data/network";
import { clamp } from "@/lib/format";
import type { HubNode, LogKind } from "@/types/network";

export interface LogSeed {
  kind: LogKind;
  tag: string;
  text: string;
}

export function createInitialNodes(): HubNode[] {
  return BASE_NODES.map((node) => ({
    ...node,
    latencyHistory: [...node.latencyHistory],
  }));
}

function roundTo(value: number, digits: number): number {
  const factor = 10 ** digits;
  return Math.round(value * factor) / factor;
}

/**
 * Produces the next live telemetry snapshot. Every value eases toward its
 * baseline (or a stressed variant during a spike) so the UI updates feel
 * organic rather than jumping between random numbers.
 */
export function evolveNodes(previous: HubNode[], spiking: boolean): HubNode[] {
  return previous.map((node) => {
    const base = BASE_NODE_MAP[node.id] ?? node;
    const isActive = node.status === "active";

    const latencyNoise = 0.92 + Math.random() * 0.16;
    const stressLatency = isActive
      ? 1.62 + Math.random() * 0.43
      : 1.22 + Math.random() * 0.24;
    const targetLatency =
      base.latencyMs * latencyNoise * (spiking ? stressLatency : 1);
    const latencyMs = roundTo(
      clamp(
        node.latencyMs +
          (targetLatency - node.latencyMs) * (spiking ? 0.66 : 0.46),
        4,
        120,
      ),
      2,
    );

    const throughputNoise = 0.972 + Math.random() * 0.056;
    const targetThroughput =
      base.throughputGbps *
      throughputNoise *
      (spiking ? 1.12 + Math.random() * 0.17 : 1);
    const throughputGbps = roundTo(
      clamp(
        node.throughputGbps +
          (targetThroughput - node.throughputGbps) * (spiking ? 0.62 : 0.44),
        8,
        420,
      ),
      2,
    );

    const rewardNoise = 0.992 + Math.random() * 0.016;
    const targetRewards =
      base.rewards * (spiking ? 0.81 + Math.random() * 0.07 : rewardNoise);
    const rewards = Math.round(
      node.rewards + (targetRewards - node.rewards) * (spiking ? 0.56 : 0.3),
    );

    const uptimePenalty = spiking
      ? isActive
        ? 0.01 + Math.random() * 0.012
        : 0.015 + Math.random() * 0.012
      : Math.random() * 0.0025;
    const uptimeTarget = base.uptimePct - uptimePenalty;
    const uptimePct = roundTo(
      clamp(
        node.uptimePct +
          (uptimeTarget - node.uptimePct) * (spiking ? 0.62 : 0.35),
        99.9,
        100,
      ),
      3,
    );

    const syncProgress = isActive
      ? 100
      : roundTo(
          clamp(
            base.syncProgress +
              (Math.random() - 0.5) * 2.4 -
              (spiking ? 1.8 + Math.random() * 1.6 : 0),
            66,
            97.9,
          ),
          2,
        );

    const latencyHistory = [...node.latencyHistory.slice(1), latencyMs];

    return {
      ...node,
      latencyMs,
      throughputGbps,
      uptimePct,
      rewards,
      syncProgress,
      latencyHistory,
    };
  });
}

function normalizeText(value: string): string {
  return value
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .trim();
}

/** Resolves a CLI hub query by id, city, code, country, or node id. */
export function findHub(
  nodes: readonly HubNode[],
  rawQuery: string,
): HubNode | undefined {
  const query = normalizeText(rawQuery);
  if (!query) return undefined;
  const compactQuery = query.replace(/[\s_-]+/g, "-");

  return nodes.find((node) => {
    const compactCity = normalizeText(node.city).replace(/\s+/g, "-");
    const candidates = [
      node.id,
      node.code,
      node.city,
      node.country,
      node.nodeId,
      node.operator,
    ].map(normalizeText);

    return (
      candidates.includes(query) ||
      normalizeText(node.id) === compactQuery ||
      compactCity === compactQuery
    );
  });
}
