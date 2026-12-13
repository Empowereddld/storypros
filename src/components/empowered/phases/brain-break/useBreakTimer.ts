import { useCallback, useEffect, useRef, useState } from "react";

export function useBreakTimer(totalSeconds: number) {
  const [secondsLeft, setSecondsLeft] = useState(totalSeconds);
  const [running, setRunning] = useState(false);
  const [finished, setFinished] = useState(false);
  const deadline = useRef<number | null>(null);
  const remaining = useRef(totalSeconds * 1000);

  const start = useCallback(() => {
    if (finished || running) return;
    remaining.current = Math.max(0, secondsLeft * 1000);
    deadline.current = Date.now() + remaining.current;
    setRunning(true);
  }, [finished, running, secondsLeft]);

  const stop = useCallback(() => {
    setRunning(false);
    deadline.current = null;
  }, []);

  useEffect(() => {
    if (!running) return;
    const update = () => {
      if (document.hidden) return;
      const left = Math.max(0, Math.ceil(((deadline.current ?? Date.now()) - Date.now()) / 1000));
      setSecondsLeft(left);
      if (left === 0) {
        setFinished(true);
        setRunning(false);
      }
    };
    const pause = () => {
      if (document.hidden) {
        if (deadline.current === null) return;
        remaining.current = Math.max(0, (deadline.current ?? Date.now()) - Date.now());
        deadline.current = null;
      } else if (running && deadline.current === null) {
        deadline.current = Date.now() + remaining.current;
        update();
      }
    };
    const interval = window.setInterval(update, 200);
    document.addEventListener("visibilitychange", pause);
    update();
    return () => {
      window.clearInterval(interval);
      document.removeEventListener("visibilitychange", pause);
    };
  }, [running]);

  return { secondsLeft, running, finished, start, stop };
}
