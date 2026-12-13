import { useState, useEffect } from "react";
import { cn } from "@/lib/utils";
import { CoinIcon } from "./StoryProsUi";
import { getPaperPlanes } from "@/services/progress";
import { playCoinReward } from "@/lib/coinSound";
import type { CoinEarnedDetail } from "@/services/coins";

// One live total per visible toolbar. Stale animations must never roll it back.
export function CoinPill({ className }: { className?: string }) {
  const [total, setTotal] = useState(getPaperPlanes);
  const [bump, setBump] = useState(false);
  useEffect(() => {
    let timer: number | undefined;
    function sync() {
      setTotal(getPaperPlanes());
    }
    function onEarned() {
      sync();
      window.clearTimeout(timer);
      setBump(true);
      timer = window.setTimeout(() => setBump(false), 280);
    }
    sync();
    window.addEventListener("storypros:coin-earned", onEarned);
    window.addEventListener("storypros:progress-updated", sync);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener("storypros:coin-earned", onEarned);
      window.removeEventListener("storypros:progress-updated", sync);
    };
  }, []);
  return (
    <span
      data-coin-pill
      className={cn(
        "relative flex shrink-0 items-center gap-1.5 rounded-full bg-card px-2.5 py-1.5 shadow-card transition-transform duration-300 ease-out",
        bump && "scale-[1.06]",
        className,
      )}
    >
      <span
        className={cn(
          "flex h-6 w-6 items-center justify-center rounded-full bg-secondary text-secondary-foreground transition-transform duration-300",
          bump && "rotate-[8deg]",
        )}
      >
        <CoinIcon className="h-4 w-4" />
      </span>
      <span
        className="text-sm font-extrabold tabular-nums text-primary"
        aria-live="polite"
        aria-atomic="true"
      >
        <span className="sr-only">Coins: </span>
        {total}
      </span>
    </span>
  );
}

// The pill announces the balance. This short visual receipt remains outside the
// reading area and cannot block a question, recording or dialog.
export function CoinRewardLayer() {
  const [award, show] = useState<CoinEarnedDetail>();
  useEffect(() => {
    let timer: number | undefined;
    function earned(event: Event) {
      const detail = (event as CustomEvent<CoinEarnedDetail>).detail;
      if (!detail?.amount) return;
      window.clearTimeout(timer);
      playCoinReward();
      show(detail);
      timer = window.setTimeout(() => show(undefined), 1580);
    }
    window.addEventListener("storypros:coin-earned", earned);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener("storypros:coin-earned", earned);
    };
  }, []);
  if (!award) return null;
  return (
    <div className="reward-notice" aria-hidden="true" data-coin-reward-layer>
      <div className="reward-slip" data-coin-reward-chip key={award.total}>
        {award.label && <span>{award.label}</span>}
        <i>
          <CoinIcon className="size-5" />
        </i>
        <b>
          +{award.amount} {award.amount === 1 ? "coin" : "coins"}
        </b>
      </div>
    </div>
  );
}
