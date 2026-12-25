import { useState, useEffect } from "react";
import { useMedia } from "./useMedia";
import { stopSound } from "./sound";
import { stopCoinReward } from "@/lib/coinSound";

function usePreference(key: string, fallback: boolean) {
  const [enabled, set] = useState(() => {
    try {
      return (window.localStorage.getItem(key) ?? String(fallback)) === "true";
    } catch {
      return fallback;
    }
  });
  function update(value: boolean) {
    set(value);
    try {
      window.localStorage.setItem(key, String(value));
    } catch {
      /* Keep the in-memory setting. */
    }
  }
  return [enabled, update] as const;
}

export function useVillageSettings() {
  const [sound, setSound] = usePreference("storypros_village_sound", true);
  const [quietMotion, setQuietMotion] = usePreference("storypros_village_reduce_motion", false);
  const systemReduce = useMedia("(prefers-reduced-motion: reduce)");
  const reduce = systemReduce || quietMotion;
  function toggleSound(enabled: boolean) {
    if (!enabled) {
      stopCoinReward();
      stopSound();
    }
    setSound(enabled);
  }
  return { sound, toggleSound, reduce, systemReduce, setQuietMotion };
}

export function useChildProgressUpdates() {
  const [, refresh] = useState(0);
  useEffect(() => {
    const update = () => refresh((prior) => prior + 1);
    const events = [
      "progress-updated",
      "subscriptions-updated",
      "collectibles-updated",
      "coin-earned",
    ];
    for (const event of events) window.addEventListener("storypros:" + event, update);
    update();
    return () => {
      for (const event of events) window.removeEventListener("storypros:" + event, update);
    };
  }, []);
}
