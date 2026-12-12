import { CoinPill } from "../CoinRewards";

interface ProgressHeaderProps {
  progress: number;
  segments?: number;
  label?: string;
  onClose: () => void;
  /** Set false to hide the coin balance (non-earning screens) */
  showCoins?: boolean;
}

export function ProgressHeader({
  progress,
  segments,
  label,
  onClose,
  showCoins = true,
}: ProgressHeaderProps) {
  const clamped = Math.min(100, Math.max(0, progress));

  return (
    <header className="phase-toolbar px-5 pt-4">
      <div className="flex items-center gap-3">
        <button
          onClick={onClose}
          aria-label="Quit story"
          className="press-pop flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-card text-primary shadow-card"
        >
          <svg
            viewBox="0 0 24 24"
            className="h-5 w-5"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.6"
            aria-hidden
          >
            <path d="M6 6l12 12M18 6L6 18" strokeLinecap="round" />
          </svg>
        </button>

        <div
          className="min-w-0 flex-1"
          role="progressbar"
          aria-label={label ?? "Progress"}
          aria-valuenow={Math.round(clamped)}
          aria-valuemin={0}
          aria-valuemax={100}
        >
          {segments ? (
            <div className="reader-steps" aria-hidden>
              {Array.from({ length: segments }, (_, i) => (
                <i key={i} data-lit={i < Math.round((clamped * segments) / 100)} />
              ))}
            </div>
          ) : (
            <div className="relative h-3 w-full overflow-hidden rounded-full bg-card shadow-card">
              <div
                className="absolute inset-y-0 left-0 rounded-full bg-primary transition-all duration-500"
                style={{ width: `${clamped}%` }}
              />
            </div>
          )}
        </div>

        {label ? (
          <span className="shrink-0 text-xs font-extrabold tabular-nums text-primary sm:text-sm">
            {label}
          </span>
        ) : null}

        {showCoins ? <CoinPill /> : null}
      </div>
    </header>
  );
}
