import { useEffect, useRef } from "react";
import { person, pens } from "./paint";
import { motionFrame, FINAL_ITEM, type Save, type Point, type Slot } from "./model";

export type Destination = Point & { arrive?: () => void; stop?: boolean };
type Props = {
  player: Save;
  calm: boolean;
  move?: string;
  order?: Destination;
  still?: boolean;
  cropped?: Slot | "Face" | "Eyes";
  portrait?: boolean;
  paused?: boolean;
  replay?: number;
  onRest?: () => void;
};
// Walk in the coordinates of the actual playing field, even after rotation.
// A newer order interrupts a walk, including its arrival callback.
export function Actor(props: Props) {
  const ref = useRef<HTMLCanvasElement>(null);
  const { order, move = "", calm, paused, still, cropped, player, replay } = props;
  const reached = useRef<Destination | null>(null);
  const position = useRef({ x: 50, y: 89 });
  const current = useRef(props);
  current.current = props;
  useEffect(() => {
    const el = ref.current!,
      ctx = el.getContext("2d")!;
    const start = performance.now(),
      from = { ...position.current },
      field = el.parentElement!;
    let frame = 0,
      arrived = false,
      last = -1;
    const to = order && !order.stop ? order : from;
    const distance = Math.hypot(
      ((to.x - from.x) * field.clientWidth) / 100,
      ((to.y - from.y) * field.clientHeight) / 100,
    );
    const duration =
      order && distance > 1 && reached.current !== order && !calm
        ? Math.min(1280, Math.max(185, distance / Math.max(0.32, field.clientHeight * 0.00064)))
        : 0;
    function draw(now: number) {
      const elapsed = Math.max(now - start, 0),
        clock = calm || still ? 0 : now / 1000;
      const part = duration ? Math.min(1, elapsed / duration) : 1;
      const walk = part < 1;
      const s = current.current.player;
      const action = motionFrame(move, elapsed, calm);
      const moving = walk || action.active;
      if (move && !action.active && !arrived && !still) {
        arrived = true;
        current.current.onRest?.();
      }
      const pos = position.current;
      if (order) {
        const u = part * 0.6 + (0.4 * (1 - Math.cos(part * Math.PI))) / 2;
        pos.x = from.x + (to.x - from.x) * u;
        pos.y = from.y + (to.y - from.y) * u;
        el.style.left = pos.x + "%";
        el.style.top = pos.y + "%";
        if (!walk && reached.current !== order) {
          reached.current = order;
          order.arrive?.();
        }
      }
      if (now - last >= 30 || walk || !moving || calm || still || last === -1) {
        last = now;
        const width = el.width,
          height = el.height;
        ctx.setTransform(1, 0, 0, 1, 0, 0);
        ctx.clearRect(0, 0, width, height);
        const t = action.fraction;
        const step = walk ? Math.sin(part * Math.PI * Math.max(2, Math.round(duration / 169))) : 0;
        const face = walk
          ? Math.sign(to.x - from.x) *
            Math.min(1, Math.abs(to.x - from.x) / 10) *
            Math.min(1, (1 - part) * 8)
          : 0;
        const size = order ? 0.73 + (pos.y - 64) * 0.009 : 1;
        const scale =
          Math.min(width / (s.equipped.Extras === FINAL_ITEM ? 213 : 198), height / 244) * size;
        const feet = height * 0.94;
        if (props.portrait) {
          const centre = (s.chair ? 32 : 71) + 76;
          const k = Math.min(height / 149, width / 161);
          person(ctx, s, width / 2, height * 0.48 + centre * k, k, "", 0, 0, 0, 0, true);
        } else if (
          cropped &&
          cropped !== "Dances" &&
          cropped !== "Trails" &&
          !(cropped === "Extras" && s.equipped.Extras === FINAL_ITEM)
        ) {
          const hip = s.chair ? 32 : [32, 71, 60][s.build],
            chest = [17, 24, 23][s.build];
          const head = hip + [57, 76, 66][s.build];
          const off =
            cropped === "Shoes"
              ? 11
              : cropped === "Tops"
                ? hip + chest
                : cropped === "Hats"
                  ? head + 25
                  : cropped === "Eyes"
                    ? head - 3
                    : cropped === "Face"
                      ? head + 5
                      : hip + 40;
          const zoom =
            cropped === "Shoes"
              ? 75
              : cropped === "Tops"
                ? 70
                : cropped === "Extras"
                  ? 145
                  : cropped === "Eyes"
                    ? 61
                    : cropped === "Face"
                      ? 125
                      : 111;
          const k = width / zoom;
          person(ctx, s, width / 2, height / 2 + off * k, k, "", 0, 0, 0, 0, true);
        } else {
          if (
            s.equipped.Trails !== "plain" &&
            (walk ||
              cropped === "Trails" ||
              (props.player.equipped.Trails !== "plain" && !order && !cropped))
          ) {
            const { glint } = pens(ctx);
            for (let i = 0; i < 11; i++) {
              const trailTime = walk ? clock : 0;
              const a = trailTime * 2 + 2.4 * i,
                dx = Math.sin(a) * width * 0.33;
              glint(
                width / 2 + dx,
                feet - height * (0.07 + 0.57 * ((i * 0.34 + trailTime * 0.45) % 1)),
                width * 0.045,
                s.equipped.Trails === "sparkle"
                  ? "#ffdf53"
                  : ["#ff8089", "#ffc24a", "#50edbb", "#80eeff", "#ce92ff"][i % 5],
              );
            }
          }
          const pose = walk || !action.active ? "" : move;
          person(ctx, s, width / 2, feet, scale, pose, t, clock, step, face, true);
        }
      }
      if (!paused && !still && moving) frame = requestAnimationFrame(draw);
    }
    const size = () => {
      const ratio = Math.min(2.5, window.devicePixelRatio || 1);
      el.width = Math.max(1, Math.round(el.clientWidth * ratio));
      el.height = Math.max(1, Math.round(el.clientHeight * ratio));
      last = -1;
    };
    size();
    const obs = new ResizeObserver(() => {
      size();
      cancelAnimationFrame(frame);
      draw(performance.now());
    });
    obs.observe(el);
    draw(start);
    return () => {
      cancelAnimationFrame(frame);
      obs.disconnect();
    };
  }, [order, move, calm, paused, still, cropped, replay, props.portrait, !move ? player : null]);
  return <canvas ref={ref} aria-hidden className={order ? "sp-walker" : "sp-actor"} />;
}
