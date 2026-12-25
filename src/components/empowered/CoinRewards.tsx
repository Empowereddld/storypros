import { useSyncExternalStore } from "react";
import { Check, Sparkle } from "lucide-react";
import { getPaperPlanes } from "@/services/progress";
import { useVillageSettings } from "./village/useVillageSettings";
import "./coin-rewards.css";

function subscribe(refresh: () => void) {
  window.addEventListener("storypros:progress-updated", refresh);
  return () => window.removeEventListener("storypros:progress-updated", refresh);
}

/** The wallet is already updated when earnCoins returns. Never count back from a stale total. */
export function CoinPill({ earned = 0 }: { earned?: number }) {
  const total = useSyncExternalStore(subscribe, getPaperPlanes, getPaperPlanes);
  const { reduce } = useVillageSettings();
  return (
    <span
      className="story-wallet"
      data-coin-pill=""
      data-award={earned > 0 ? earned : undefined}
      data-animate={earned > 0 && !reduce ? "" : undefined}
      role={earned > 0 ? "status" : undefined}
      aria-atomic="true"
    >
      <span className="sr-only">
        {earned > 0 && `Earned ${earned} ${earned === 1 ? "coin" : "coins"}. `}
        {total} coins in total.
      </span>
      <span className="story-gold" aria-hidden="true">
        <svg viewBox="0 0 24 24" fill="currentColor">
          <path d="m12 2 3 6.4 7 1-5 5 1.2 7L12 18l-6.2 3.4 1.2-7-5-5 7-1z" />
        </svg>
        {earned > 0 && <Sparkle className="story-glint" fill="currentColor" />}
      </span>
      {earned > 0 && (
        <span aria-hidden="true" className="story-gain">
          +{earned}
        </span>
      )}
      <span aria-hidden="true" className="story-total">
        {total}
        {earned > 0 && <span> total</span>}
      </span>
    </span>
  );
}

/** A receipt belongs to the current answer or introduction. Moving on removes it immediately. */
export function CoinReceipt({ earned, label }: { earned: number; label?: string }) {
  if (earned <= 0) return null;
  return (
    <div className="story-receipt">
      {label && (
        <span className="story-receipt-label">
          <Check aria-hidden="true" />
          {label}
        </span>
      )}
      <CoinPill earned={earned} />
    </div>
  );
}

/** Use the space above the praise. Never float a reward over a picture or an answer. */
export function AnswerReward({ earned }: { earned: number }) {
  return earned > 0 ? (
    <div className="mb-3">
      <CoinReceipt earned={earned} />
    </div>
  ) : (
    <div className="mx-auto mb-4 h-1.5 w-12 rounded-full bg-accent" />
  );
}
