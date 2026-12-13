import { useEffect, useState } from "react";
import { cn } from "@/lib/utils";
import { CoinIcon } from "./StoryProsUi";
import { getPaperPlanes } from "@/services/progress";
import { playCoinReward } from "@/lib/coinSound";
import { isSpeaking } from "@/services/tts";
import type { CoinEarnedDetail } from "@/services/coins";

export function CoinPill({ className }: { className?: string }) {
  const [total, setTotal] = useState(getPaperPlanes);
  useEffect(() => {
    const sync = () => setTotal(getPaperPlanes());
    sync();
    window.addEventListener("storypros:coin-earned", sync);
    window.addEventListener("storypros:progress-updated", sync);
    return () => {
      window.removeEventListener("storypros:coin-earned", sync);
      window.removeEventListener("storypros:progress-updated", sync);
    };
  }, []);
  return (
    <span
      data-coin-pill
      className={cn(
        "relative flex shrink-0 items-center gap-1.5 rounded-full bg-card px-2.5 py-1.5 shadow-card",
        className,
      )}
    >
      <span className="flex h-6 w-6 items-center justify-center rounded-full bg-secondary text-secondary-foreground">
        <CoinIcon className="h-4 w-4" />
      </span>
      <span className="text-sm font-extrabold tabular-nums text-primary">
        <span className="sr-only">Coins: </span>
        {total}
      </span>
    </span>
  );
}

type Notice = {
  amount: number;
  total: number;
  labels: string[];
  x: number;
  y: number;
  id: number;
  arc: boolean;
};
/** One announcement per burst. The ledger owns the balance and never waits for an animation. */
export function CoinRewardLayer() {
  const [notice, setNotice] = useState<Notice>();
  useEffect(() => {
    let timeout = 0,
      frame = 0,
      last = 0,
      amount = 0;
    const labels = new Set<string>();
    function clear() {
      clearTimeout(timeout);
      cancelAnimationFrame(frame);
      amount = 0;
      labels.clear();
      setNotice(undefined);
    }
    function earned(event: Event) {
      const detail = (event as CustomEvent<CoinEarnedDetail>).detail;
      if (!detail?.amount || document.hidden) return;
      amount += detail.amount;
      if (detail.label) labels.add(detail.label);
      cancelAnimationFrame(frame);
      clearTimeout(timeout);
      frame = requestAnimationFrame(() => {
        const stage = document.querySelector<HTMLElement>(".story-stage");
        if (!stage || document.hidden) return;
        const coin = stage.querySelector("[data-coin-pill]")?.getBoundingClientRect();
        const rect = stage.getBoundingClientRect();
        const arc = !!coin?.width;
        const now = performance.now();
        if ((!last || now - last > 900) && !isSpeaking()) playCoinReward();
        last = now;
        setNotice({
          id: now,
          total: detail.total,
          labels: [...labels],
          amount,
          arc,
          x: arc ? rect.right - coin!.left + 8 : 14,
          y: arc ? coin!.top - rect.top + coin!.height / 2 : 32,
        });
        // Group awards that land together. Later frames must never announce
        // the same award again, even when a child moves through screens quickly.
        amount = 0;
        labels.clear();
        timeout = window.setTimeout(clear, 1050);
      });
    }
    window.addEventListener("storypros:coin-earned", earned);
    window.addEventListener("resize", clear);
    document.addEventListener("visibilitychange", clear);
    return () => {
      cancelAnimationFrame(frame);
      clearTimeout(timeout);
      window.removeEventListener("storypros:coin-earned", earned);
      window.removeEventListener("resize", clear);
      document.removeEventListener("visibilitychange", clear);
    };
  }, []);
  return (
    <div role="status" aria-atomic="true" className="reward-notice">
      {notice && (
        <div key={notice.id} className="reward-slip" style={{ right: notice.x, top: notice.y }}>
          {notice.labels.length > 0 && <span>{notice.labels.join(" ")}</span>}
          <b>
            +{notice.amount} {notice.amount === 1 ? "coin" : "coins"}
          </b>
          <span className="sr-only">Coins: {notice.total}</span>
          {notice.arc && (
            <i aria-hidden>
              <CoinIcon className="size-4" />
            </i>
          )}
        </div>
      )}
    </div>
  );
}
