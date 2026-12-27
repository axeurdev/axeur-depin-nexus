"use client";

import dynamic from "next/dynamic";
import type { GlobeSceneProps } from "./GlobeScene";

function GlobeLoading() {
  return (
    <div className="absolute inset-0 flex items-center justify-center overflow-hidden bg-[#04080d]">
      <div className="relative flex h-64 w-64 items-center justify-center">
        <div className="loader-ring absolute inset-0" />
        <div className="loader-ring absolute inset-[17%]" />
        <div className="loader-ring absolute inset-[34%]" />
        <div className="h-20 w-20 rounded-full border border-cyan-300/20 bg-cyan-400/[0.07] shadow-[0_0_70px_rgba(0,240,255,0.3)]" />
      </div>
      <div className="absolute bottom-8 left-1/2 -translate-x-1/2 text-center">
        <p className="font-mono text-[10px] uppercase tracking-[0.26em] text-cyan-200/70">
          Initializing 3D mesh
        </p>
        <p className="mt-1.5 font-mono text-[9px] uppercase tracking-[0.18em] text-slate-600">
          Syncing orbital telemetry
        </p>
      </div>
    </div>
  );
}

const GlobeScene = dynamic(
  () => import("./GlobeScene").then((module) => module.GlobeScene),
  {
    ssr: false,
    loading: () => <GlobeLoading />,
  },
);

export function GlobeStage(props: GlobeSceneProps) {
  return <GlobeScene {...props} />;
}
