interface BrandMarkProps {
  className?: string;
}

export function BrandMark({ className = "h-9 w-9" }: BrandMarkProps) {
  return (
    <svg
      viewBox="0 0 40 40"
      fill="none"
      aria-hidden="true"
      className={className}
    >
      <defs>
        <linearGradient id="axeur-edge" x1="4" y1="4" x2="36" y2="36" gradientUnits="userSpaceOnUse">
          <stop stopColor="#67e8f9" />
          <stop offset="1" stopColor="#10b981" />
        </linearGradient>
      </defs>
      <path
        d="M20 3.6 33.3 11.3v15.4L20 34.4 6.7 26.7V11.3L20 3.6Z"
        stroke="url(#axeur-edge)"
        strokeWidth="1.5"
        fill="rgba(0,240,255,0.055)"
      />
      <path
        d="M14.2 27.2 20 13.4l5.8 13.8M16.3 22.4h7.4"
        stroke="#eafcff"
        strokeWidth="1.9"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx="20" cy="13.4" r="2.1" fill="#00f0ff" />
      <circle cx="14.2" cy="27.2" r="1.55" fill="#34d399" />
      <circle cx="25.8" cy="27.2" r="1.55" fill="#34d399" />
    </svg>
  );
}
