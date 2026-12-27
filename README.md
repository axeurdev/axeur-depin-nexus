# AXEUR // DePIN NEXUS

Institutional-grade telemetry dashboard for the AXEUR decentralized physical infrastructure network. Built with Next.js App Router, TypeScript, Tailwind CSS v4, Framer Motion, Lucide, and Three.js / React Three Fiber.

Everything is a local simulation: no real wallets, keys, funds, or RPC calls are involved.

## Features

- **Live mesh overview** — hero KPIs for active nodes, bandwidth, latency, and TVL, updated every 2 seconds.
- **Interactive 3D globe** — R3F globe with Natural Earth land dots, pulsing hub markers, live route arcs, hover labels, click-to-inspect, drag rotation, pause/recenter controls, and a clean fallback when WebGL is unavailable.
- **Telemetry inspector** — selected hub details, latency sparkline, throughput, uptime, rewards, and quick actions (delegate, ping).
- **Hub matrix** — region and status filters that dynamically recompute rows and KPI values, with an empty state and reset.
- **Delegation desk + drawer** — hub selector, 100–50,000 AXEUR slider/input with presets, daily/monthly/annual yield preview, simulated staking, active portfolio, and undelegate.
- **Nexus CLI** — live auto-scrolling terminal with working commands (`help`, `status`, `nodes`, `ping <hub>`, `stake <amount> <hub>`, `whoami`, `spike`, `clear`), quick chips, history, and Escape-to-clear.
- **Simulated wallet** — Phantom / MetaMask connect flow with generated `axeur...XXXX` address, balance, copy, disconnect, and session persistence.
- **Network stress test** — “Simulate Network Spike” drives an 8-second countdown, globe pulse waves, latency/throughput spikes, amber stress states, and recovery logs.
- **Responsive** — desktop navigation, mobile menu, safe-area-aware layout, and no horizontal overflow down to 390px.

## Getting Started

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

## Scripts

```bash
npm run dev     # start the dev server
npm run build   # production build + type check
npm run start   # serve the production build
npm run lint    # ESLint
npx tsc --noEmit
```

## Project Layout

- `src/app/` — App Router layout, metadata, global Tailwind v4 styles.
- `src/components/` — Dashboard shell and UI: header/footer, hero, KPI grid, globe stage/scene, inspector, hub matrix, stake desk, CLI console, wallet modal.
- `src/data/` — base hubs, links, network constants, and generated Natural Earth land dots.
- `src/lib/` — telemetry evolution helpers, geo math, formatting.
- `src/types/` — shared domain types.
- `scripts/generate-land-dots.cjs` — one-off generator for the globe land-dot field.

## Notes

- Fonts are bundled locally via `@fontsource-variable` (Space Grotesk, Manrope, JetBrains Mono) — no runtime font CDN.
- The globe is loaded client-side only (`next/dynamic`, `ssr: false`) to avoid hydration mismatches.
- Not financial advice; all metrics, yields, and sessions are simulated in the browser.
