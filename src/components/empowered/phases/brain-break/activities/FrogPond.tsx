import { useEffect, useRef, useState } from "react";
import { useMedia } from "../../../village/useMedia";
import frog from "@/assets/brain-breaks/frog/frog.svg";
import seated from "@/assets/brain-breaks/frog/seated.webp";
import standing from "@/assets/brain-breaks/frog/standing.webp";
import hops from "@/assets/brain-breaks/frog/hop.webp";
import taps from "@/assets/brain-breaks/frog/tap.webp";
import plip from "@/assets/brain-breaks/frog/plip.mp3";
import "./frog-pond.css";

interface Props {
  mode: "hop" | "tap" | "see";
  scene: "space" | "move" | "pause";
  elapsed: number;
  reduce: boolean;
  enabled: boolean;
}

// Each row contains six 15 fps poses. Use the activity clock for both the
// sprite and its landing so a pause or a rest can't leave a loop playing.
const HOP_MS = 2400;
const TAP_MS = 1600;
const CYCLE_MS = 11200;

export function FrogPond({ mode, scene, elapsed, reduce, enabled }: Props) {
  const tapsFeet = mode === "tap";
  const sheet = tapsFeet ? taps : hops;
  const [loaded, setLoaded] = useState("");
  const sound = useRef<HTMLAudioElement>(null);
  const prefersStill = useMedia("(prefers-reduced-motion: reduce)");
  const still = reduce || prefersStill;
  const demo = scene === "space";
  const tick = demo ? elapsed - (tapsFeet ? 2900 : 970) : (elapsed % CYCLE_MS) - 800;
  // The demo shows one hop or repeated taps. Each active round then models
  // three hops or four pairs of taps, followed by a brief rest.
  const limit = tapsFeet ? (demo ? Infinity : 4 * TAP_MS) : demo ? HOP_MS : 3 * HOP_MS;
  const animate = !still && scene !== "pause" && loaded === sheet && tick >= 0 && tick < limit;
  const phase = animate ? tick % (tapsFeet ? TAP_MS : HOP_MS) : 0;
  const frame = Math.floor((phase * 15) / 1000);
  const airborne =
    !tapsFeet && frame >= 13 && frame <= 21 ? Math.sin(((frame - 13) * Math.PI) / 8) : 0;
  const splash = tapsFeet ? 0 : Math.max(0, Math.min(1, (phase - 1400) / 560));

  const audible = enabled && scene === "move" && !tapsFeet && !still;
  const landing = audible && phase >= 1300 && phase < 1500;
  useEffect(() => {
    if (!audible) return;
    const player = sound.current;
    return () => player?.pause();
  }, [audible]);

  useEffect(() => {
    if (landing && !document.hidden) void sound.current?.play().catch(() => {});
  }, [landing]);

  return (
    <div
      className="frog-pond"
      role="img"
      aria-label={tapsFeet ? "Ming sits and taps his feet." : "Ming hops on a lily pad."}
    >
      <div className="frog-shadow" style={{ opacity: 0.85 - 0.49 * airborne }} />
      <div className="frog-ming" data-seated={tapsFeet || undefined}>
        {(still || loaded !== sheet) && (
          <img className="frog-still" src={tapsFeet ? seated : standing} alt="" />
        )}
        {!still && (
          <img
            key={sheet}
            className="frog-frames"
            src={sheet}
            onLoad={() => setLoaded(sheet)}
            onError={() => setLoaded("")}
            hidden={loaded !== sheet}
            alt=""
            style={{
              left: -(frame % 6) * 100 + "%",
              top: -Math.floor(frame / 6) * 100 + "%",
            }}
          />
        )}
      </div>
      <img className="frog-friend" src={frog} alt="" />
      {splash > 0 &&
        splash < 1 &&
        [-1, 1].map((direction) => (
          <div
            key={direction}
            className="frog-splash"
            style={{
              opacity: Math.min(1, (1 - splash) * 2),
              transform: `translate(${direction * splash * 32}px, ${-45 * Math.sin(splash * Math.PI)}px) scale(${1 - splash * 0.48})`,
            }}
          />
        ))}
      {audible && <audio ref={sound} src={plip} preload="auto" />}
    </div>
  );
}
