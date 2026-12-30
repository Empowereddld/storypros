import type { CharacterLook } from "./character/profile";
import type { Outfit } from "@/services/outfit";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { Armchair, BookOpen, Heart, Send, Store } from "lucide-react";
import { useLongPressSpeak } from "../SpeakButton";
import { useMedia } from "./useMedia";
import { mountVillage } from "./scene";
import { useRouter } from "@tanstack/react-router";
import shop from "../boutique/shop.webp";
import hall from "../portal/hall.webp";
import hallPortrait from "../portal/hall-portrait.webp";
import wide from "./village.webp";
import portrait from "./village-portrait.webp";

// Indexes match the paths and doorways on each map in scene.ts.
const buildings = [
  { label: "Shop", icon: Store },
  { label: "Story Portal", icon: BookOpen },
  { label: "Take Flight", icon: Send },
  { label: "My Room", icon: Armchair },
  { label: "Community", icon: Heart },
] as const;
export type Place = (typeof buildings)[number]["label"];

function Sign({ index, go }: { index: number; go: () => void }) {
  const { label, icon: Icon } = buildings[index];
  const { handlers, didSpeak } = useLongPressSpeak(label);
  return (
    <button
      {...handlers}
      type="button"
      className={"destination d" + index}
      onClick={(e) => {
        if (!e.detail || !didSpeak()) go();
      }}
    >
      <span className="sign">
        <Icon aria-hidden="true" />
        {label}
      </span>
    </button>
  );
}

interface VillageProps {
  outfit: Outfit;
  look?: CharacterLook;
  onVisit: (place: Place) => void;
  onPaint: () => void;
  reduce: boolean;
  sound: boolean;
  paused: boolean;
}

const moves: Record<string, [number, number]> = {
  ArrowUp: [0, -0.05],
  ArrowDown: [0, 0.05],
  ArrowLeft: [-0.083, 0],
  ArrowRight: [0.083, 0],
};

export function StoryVillage({
  onVisit,
  onPaint,
  reduce,
  sound,
  paused,
  outfit,
  look,
}: VillageProps) {
  const router = useRouter();
  const tall = useMedia("(max-aspect-ratio:9/10)");
  const canvas = useRef<HTMLCanvasElement>(null);
  const api = useRef<ReturnType<typeof mountVillage> | null>(null);
  const [walking, setWalking] = useState(false);
  const live = useRef({ sound, onVisit });
  useLayoutEffect(() => {
    live.current = { sound, onVisit };
  }, [sound, onVisit]);

  useLayoutEffect(() => {
    const el = canvas.current;
    const ctx = el?.getContext("2d");
    if (!el || !ctx) {
      onPaint();
      return;
    }
    const controls = mountVillage(el, ctx, {
      outfit,
      character: look,
      tall,
      reduce,
      sound: () => live.current.sound,
      onTravel: setWalking,
      onReady: onPaint,
      onEnter: (index) => live.current.onVisit(buildings[index].label),
    });
    api.current = controls;
    setWalking(false);
    return () => {
      controls.destroy();
      api.current = null;
    };
  }, [tall, reduce, outfit, look, onPaint]);
  useEffect(() => {
    if (paused) api.current?.cancel();
    else api.current?.resume();
  }, [paused]);

  return (
    <section className={"village-map " + (tall ? "tall" : "wide")} aria-label="Story Village">
      <div className={"scene mapscene" + (walking ? " travelling" : "")} aria-busy={walking}>
        <img
          className="painting"
          draggable={false}
          alt=""
          src={tall ? portrait : wide}
          fetchPriority="high"
        />
        <button
          type="button"
          className="actor"
          aria-label="Walk in the clearing. Arrow keys to move, Enter to do your move."
          onClick={(e) => (e.detail ? api.current?.tap(e.clientX, e.clientY) : api.current?.wave())}
          onKeyDown={(e) => {
            const d = moves[e.key];
            if (d) {
              e.preventDefault();
              api.current?.step(...d);
            }
          }}
        >
          <canvas ref={canvas} />
        </button>
        {[1, 0, 2, 3, 4].map((index) => (
          <Sign
            key={index}
            index={index}
            go={() => {
              // Use the walk to warm just the chosen room, without changing pages.
              if (!reduce && (index === 0 || index === 1)) {
                const image = new Image();
                image.src =
                  index === 0
                    ? shop
                    : window.matchMedia("(max-aspect-ratio: 59/50)").matches
                      ? hallPortrait
                      : hall;
                void image.decode?.().catch(() => {});
                void router
                  .preloadRoute({ to: index === 0 ? "/shop" : "/library" })
                  .catch(() => {});
              }
              if (api.current) api.current.enter(index);
              else onVisit(buildings[index].label);
            }}
          />
        ))}
      </div>
    </section>
  );
}
