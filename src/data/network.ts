import type {
  HubNode,
  LogLine,
  RegionFilter,
  StatusFilter,
} from "@/types/network";

export const TOKEN_PRICE = 2.84;
export const TOKEN_CHANGE_PCT = 4.21;
export const EPOCH = 412;
export const STAKE_MIN = 100;
export const STAKE_MAX = 50_000;
export const STAKE_STEP = 100;
export const SPIKE_DURATION_MS = 8_000;
export const TELEMETRY_INTERVAL_MS = 2_000;
export const HISTORY_POINTS = 28;

export const REGION_FILTERS: ReadonlyArray<{
  value: RegionFilter;
  label: string;
}> = [
  { value: "all", label: "All Regions" },
  { value: "europe", label: "Europe" },
  { value: "north-america", label: "North America" },
  { value: "asia-pacific", label: "Asia-Pacific" },
];

export const STATUS_FILTERS: ReadonlyArray<{
  value: StatusFilter;
  label: string;
}> = [
  { value: "all", label: "All" },
  { value: "active", label: "Active" },
  { value: "syncing", label: "Syncing" },
];

export const BASE_LINKS: ReadonlyArray<readonly [string, string]> = [
  ["london", "new-york"],
  ["new-york", "sao-paulo"],
  ["sao-paulo", "london"],
  ["london", "frankfurt"],
  ["frankfurt", "dubai"],
  ["dubai", "singapore"],
  ["singapore", "tokyo"],
  ["tokyo", "sydney"],
  ["sydney", "singapore"],
];

type HubSeed = Omit<HubNode, "latencyHistory"> & { seed: number };

function buildHistory(base: number, seed: number, end: number): number[] {
  const points = Array.from({ length: HISTORY_POINTS }, (_, i) => {
    const waveA = Math.sin((i + seed) * 0.52) * 0.05;
    const waveB = Math.sin((i + seed * 1.7) * 0.93) * 0.035;
    const jitter = (((i * 7 + seed * 13) % 11) - 5) / 5 * 0.018;
    return base * (1 + waveA + waveB + jitter);
  });
  const shift = end - points[points.length - 1];
  return points.map((point, i) => {
    const blend = Math.min(1, Math.max(0, (i - 19) / 8));
    return Math.max(4, Number((point + shift * blend).toFixed(2)));
  });
}

const HUBS: HubSeed[] = [
  {
    id: "london",
    code: "LDN",
    city: "London",
    country: "United Kingdom",
    region: "Europe",
    regionKey: "europe",
    lat: 51.5074,
    lng: -0.1278,
    status: "active",
    nodeCount: 246,
    latencyMs: 11.8,
    throughputGbps: 184.2,
    uptimePct: 99.998,
    rewards: 284_250,
    stakedTokens: 14_800_000,
    apy: 9.2,
    peers: 412,
    syncProgress: 100,
    operator: "AXEUR / EU-WEST-1",
    nodeId: "AX-EU-LDN-014",
    seed: 1,
  },
  {
    id: "new-york",
    code: "NYC",
    city: "New York",
    country: "United States",
    region: "North America",
    regionKey: "north-america",
    lat: 40.7128,
    lng: -74.006,
    status: "active",
    nodeCount: 218,
    latencyMs: 14.2,
    throughputGbps: 172.8,
    uptimePct: 99.995,
    rewards: 261_400,
    stakedTokens: 12_600_000,
    apy: 9.8,
    peers: 388,
    syncProgress: 100,
    operator: "AXEUR / US-EAST-1",
    nodeId: "AX-NA-NYC-021",
    seed: 2,
  },
  {
    id: "tokyo",
    code: "TYO",
    city: "Tokyo",
    country: "Japan",
    region: "Asia-Pacific",
    regionKey: "asia-pacific",
    lat: 35.6762,
    lng: 139.6503,
    status: "active",
    nodeCount: 204,
    latencyMs: 18.6,
    throughputGbps: 168.4,
    uptimePct: 99.997,
    rewards: 248_900,
    stakedTokens: 11_900_000,
    apy: 10.4,
    peers: 371,
    syncProgress: 100,
    operator: "AXEUR / AP-NORTHEAST-1",
    nodeId: "AX-AP-TYO-008",
    seed: 3,
  },
  {
    id: "frankfurt",
    code: "FRA",
    city: "Frankfurt",
    country: "Germany",
    region: "Europe",
    regionKey: "europe",
    lat: 50.1109,
    lng: 8.6821,
    status: "active",
    nodeCount: 182,
    latencyMs: 10.9,
    throughputGbps: 156.9,
    uptimePct: 99.999,
    rewards: 229_600,
    stakedTokens: 10_800_000,
    apy: 8.8,
    peers: 342,
    syncProgress: 100,
    operator: "AXEUR / EU-CENTRAL-1",
    nodeId: "AX-EU-FRA-003",
    seed: 4,
  },
  {
    id: "singapore",
    code: "SIN",
    city: "Singapore",
    country: "Singapore",
    region: "Asia-Pacific",
    regionKey: "asia-pacific",
    lat: 1.3521,
    lng: 103.8198,
    status: "active",
    nodeCount: 171,
    latencyMs: 21.3,
    throughputGbps: 149.2,
    uptimePct: 99.994,
    rewards: 214_800,
    stakedTokens: 9_700_000,
    apy: 11.2,
    peers: 329,
    syncProgress: 100,
    operator: "AXEUR / AP-SOUTHEAST-1",
    nodeId: "AX-AP-SIN-017",
    seed: 5,
  },
  {
    id: "sao-paulo",
    code: "SAO",
    city: "São Paulo",
    country: "Brazil",
    region: "Latin America",
    regionKey: "latin-america",
    lat: -23.5505,
    lng: -46.6333,
    status: "syncing",
    nodeCount: 96,
    latencyMs: 34.6,
    throughputGbps: 86.4,
    uptimePct: 99.972,
    rewards: 118_400,
    stakedTokens: 5_200_000,
    apy: 12.6,
    peers: 186,
    syncProgress: 84.2,
    operator: "AXEUR / SA-EAST-1",
    nodeId: "AX-LA-SAO-006",
    seed: 6,
  },
  {
    id: "sydney",
    code: "SYD",
    city: "Sydney",
    country: "Australia",
    region: "Asia-Pacific",
    regionKey: "asia-pacific",
    lat: -33.8688,
    lng: 151.2093,
    status: "active",
    nodeCount: 132,
    latencyMs: 26.8,
    throughputGbps: 118.6,
    uptimePct: 99.991,
    rewards: 156_200,
    stakedTokens: 7_400_000,
    apy: 10.9,
    peers: 247,
    syncProgress: 100,
    operator: "AXEUR / AP-SOUTHEAST-2",
    nodeId: "AX-AP-SYD-011",
    seed: 7,
  },
  {
    id: "dubai",
    code: "DXB",
    city: "Dubai",
    country: "United Arab Emirates",
    region: "Middle East",
    regionKey: "middle-east",
    lat: 25.2048,
    lng: 55.2708,
    status: "syncing",
    nodeCount: 84,
    latencyMs: 24.4,
    throughputGbps: 124.3,
    uptimePct: 99.986,
    rewards: 147_300,
    stakedTokens: 6_500_000,
    apy: 11.8,
    peers: 221,
    syncProgress: 76.8,
    operator: "AXEUR / ME-CENTRAL-1",
    nodeId: "AX-ME-DXB-009",
    seed: 8,
  },
];

export const BASE_NODES: ReadonlyArray<HubNode> = HUBS.map(
  ({ seed, ...hub }) => ({
    ...hub,
    latencyHistory: buildHistory(hub.latencyMs, seed, hub.latencyMs),
  }),
);

export const BASE_NODE_MAP: Readonly<Record<string, HubNode>> =
  Object.fromEntries(BASE_NODES.map((node) => [node.id, node]));

export const KPI_SERIES = {
  nodes: [
    1186, 1194, 1201, 1210, 1217, 1214, 1228, 1236, 1244, 1251, 1260, 1266,
    1274, 1270, 1279, 1288, 1296, 1301, 1310, 1307, 1318, 1324, 1329, 1333,
  ],
  bandwidth: [
    1018, 1027, 1034, 1022, 1046, 1058, 1063, 1051, 1074, 1082, 1096, 1108,
    1101, 1119, 1128, 1136, 1129, 1144, 1152, 1147, 1163, 1171, 1166, 1182,
  ],
  latency: [
    21.8, 21.4, 21.1, 20.6, 20.9, 20.2, 19.8, 19.4, 19.7, 19.1, 18.6, 18.4,
    18.8, 18.2, 17.9, 17.6, 17.8, 17.3, 17.1, 17.4, 16.9, 16.8, 16.5, 16.2,
  ],
  tvl: [
    188.4, 190.2, 193.1, 195.7, 197.3, 196.4, 199.8, 202.5, 204.1, 206.7,
    209.3, 208.4, 211.9, 214.2, 213.6, 216.8, 218.1, 219.4, 220.8, 219.9,
    221.6, 222.7, 223.4, 224.08,
  ],
} as const;

export const INITIAL_LOGS: ReadonlyArray<LogLine> = [
  {
    id: 1,
    time: "09:41:02",
    kind: "info",
    tag: "SYSTEM",
    text: "AXEUR Nexus CLI v4.2.1 — uplink established with mainnet RPC",
  },
  {
    id: 2,
    time: "09:41:02",
    kind: "ok",
    tag: "SYSTEM",
    text: "8 hubs discovered · 1,333 physical nodes · 6 active / 2 syncing",
  },
  {
    id: 3,
    time: "09:41:03",
    kind: "feed",
    tag: "BLOCK",
    text: "#19,482,101 verified by London (LDN) · 148 tx · finality 412 ms",
  },
  {
    id: 4,
    time: "09:41:04",
    kind: "feed",
    tag: "HEARTBEAT",
    text: "Frankfurt (FRA) · 10.9 ms · 156.9 Gbps · uptime 99.999%",
  },
  {
    id: 5,
    time: "09:41:04",
    kind: "ok",
    tag: "PROOF",
    text: "Coverage proof sealed for epoch 412 · 8/8 regions attested",
  },
  {
    id: 6,
    time: "09:41:05",
    kind: "dim",
    tag: "HINT",
    text: "Type `help` or run a quick command below.",
  },
];

export const BOOTSTRAP_BLOCK = 19_482_106;
