import { useId } from "react";

type BrandLockupProps = {
  small?: boolean;
};

export default function BrandLockup({ small = false }: BrandLockupProps) {
  const gradientId = `nolce-chevron-${useId().replace(/:/g, "")}`;

  return (
    <span className={`brand-lockup${small ? " brand-lockup-small" : ""}`}>
      <span className="brand-icon" aria-hidden="true">
        <svg viewBox="0 0 36 36" fill="none">
          <defs>
            <linearGradient id={gradientId} x1="5" y1="27" x2="31" y2="9">
              <stop stopColor="var(--color-cyan)" />
              <stop offset=".52" stopColor="var(--color-indigo-bright)" />
              <stop offset="1" stopColor="var(--color-magenta)" />
            </linearGradient>
          </defs>
          <path
            d="m5 17 8-8 8 8M15 27l8-8 8 8"
            stroke={`url(#${gradientId})`}
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth="2.6"
          />
        </svg>
      </span>
      <span className="wordmark" aria-label="Nolce">
        <span className="wordmark-ice">N</span>
        <span className="wordmark-magenta">o</span>
        <span className="wordmark-ice">lce</span>
      </span>
    </span>
  );
}
