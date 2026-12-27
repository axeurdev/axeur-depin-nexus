export function BackgroundFX() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-0 overflow-hidden"
    >
      <div className="bg-grid absolute inset-0" />
      <div className="absolute inset-y-0 left-1/2 hidden w-full max-w-[1600px] -translate-x-1/2 border-x border-white/[0.035] lg:block" />
      <div className="float-slow absolute -left-28 top-[24%] h-[420px] w-[420px] rounded-full bg-cyan-400/[0.07] blur-[130px]" />
      <div className="absolute -right-24 top-[8%] h-[440px] w-[440px] rounded-full bg-emerald-400/[0.06] blur-[140px]" />
      <div className="absolute bottom-[-18%] left-1/3 h-[420px] w-[620px] rounded-full bg-sky-500/[0.055] blur-[150px]" />
      <div className="bg-noise absolute inset-0 opacity-[0.032] mix-blend-overlay" />
    </div>
  );
}
