export type RegionKey =
  | "europe"
  | "north-america"
  | "asia-pacific"
  | "latin-america"
  | "middle-east";

export type RegionFilter =
  | "all"
  | "europe"
  | "north-america"
  | "asia-pacific";

export type NodeStatus = "active" | "syncing";
export type StatusFilter = "all" | NodeStatus;

export interface HubNode {
  id: string;
  code: string;
  city: string;
  country: string;
  region: string;
  regionKey: RegionKey;
  lat: number;
  lng: number;
  status: NodeStatus;
  nodeCount: number;
  latencyMs: number;
  throughputGbps: number;
  uptimePct: number;
  rewards: number;
  stakedTokens: number;
  apy: number;
  peers: number;
  syncProgress: number;
  latencyHistory: number[];
  operator: string;
  nodeId: string;
}

export interface StakePosition {
  id: string;
  nodeId: string;
  amount: number;
  apy: number;
  createdAt: number;
}

export type WalletProvider = "phantom" | "metamask";

export interface WalletSession {
  provider: WalletProvider;
  address: string;
  balance: number;
  connectedAt: number;
}

export type LogKind =
  | "feed"
  | "info"
  | "ok"
  | "warn"
  | "err"
  | "cmd"
  | "dim";

export interface LogLine {
  id: number;
  time: string;
  kind: LogKind;
  tag: string;
  text: string;
}

export interface StakeNotice {
  id: number;
  text: string;
  tone: "success" | "info";
}
