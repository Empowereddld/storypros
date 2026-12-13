import { useRef, useState, useEffect, type CSSProperties, type PointerEvent } from "react";
import {
  BookOpen,
  Check,
  ChevronLeft,
  ChevronRight,
  LockKeyhole,
  Footprints,
  Sparkles,
  Store,
  UserRound,
  Bookmark,
  Music2,
  PersonStanding,
} from "lucide-react";
import { Actor, type Destination } from "./Actor";
import { moveIcons } from "./moveIcons";
import { byId } from "./model";
import { Picture } from "./Reader";
import { available, books, walls, type Profile } from "./doorways";
import village from "./village.webp";
import phoneVillage from "./village-portrait.webp";
import hall from "./hall.webp";
import phoneHall from "./hall-portrait.webp";

export const routes = {
  village: "Story Village",
  room: "Story Room",
  avatar: "My avatar",
  shop: "Star shop",
};
export type Route = keyof typeof routes;
const landmarks = [
  ["shop", Store, 22],
  ["room", BookOpen, 50],
  ["avatar", UserRound, 82],
] as const;
const hues = ["#91edff", "#ffadf4", "#ffda61", "#97ffd5"];
export type WorldProps = {
  canResume: (i: number) => boolean;
  p: Profile;
  room: boolean;
  justOpened?: number;
  calm: boolean;
  paused: boolean;
  navigate: (key: Route) => void;
  inspect: (i: number) => void;
  turn: (n: number) => void;
  sound: (kind?: boolean) => void;
};
function Dust({ count = 12 }: { count?: number }) {
  return (
    <span className="sp-dust" aria-hidden>
      {Array.from({ length: count }, (_, n) => (
        <i
          key={n}
          style={{
            left: ((n * 37.3 + 5) % 98) + "%",
            top: ((n * 17.4 + 13) % 92) + "%",
            animationDelay: -n * 0.61 + "s",
            animationDuration: 2 + (n % 4) * 0.7 + "s",
          }}
        />
      ))}
    </span>
  );
}
function Door({
  p,
  i,
  tint,
  select,
  walking,
  revealed,
  reading,
}: {
  reading: boolean;
  revealed: boolean;
  p: Profile;
  i: number;
  tint: string;
  select: () => void;
  walking: boolean;
}) {
  const unlocked = available(p, i),
    finished = i in p.player.stars;
  const label = !unlocked ? "Locked" : reading ? "Continue" : finished ? "Read again" : "Read";
  const Status = !unlocked ? LockKeyhole : reading ? Bookmark : finished ? Check : BookOpen;
  return (
    <button
      aria-label={books[i].title + " · " + label}
      className={
        "sp-door " +
        (!unlocked ? "locked" : finished ? "complete" : "ready") +
        (walking ? " walking" : "") +
        (revealed ? " reveal" : "")
      }
      onClick={select}
      style={
        {
          "--glow": tint,
          "--focal": [48, 29, 21, 47, 55, 43, 47, 40, 28, 54, 50][i] + "%",
        } as CSSProperties
      }
    >
      <span className="sp-gateway">
        <span className="sp-view">
          <Picture book={i} />
          {unlocked ? (
            <Dust />
          ) : (
            <span className="sp-bolt">
              <LockKeyhole />
            </span>
          )}
        </span>
        <span className="sp-stone left" />
        <span className="sp-stone right" />
        <span className="sp-gem">
          <span>{i + 1}</span>
        </span>
        <span className="sp-step" />
      </span>
      <span className="sp-plate">
        <strong>{books[i].title}</strong>
        <span>
          <Status />
          {label}
        </span>
      </span>
    </button>
  );
}
export function World({
  canResume,
  p,
  room,
  justOpened,
  calm,
  paused,
  navigate,
  inspect,
  turn,
  sound,
}: WorldProps) {
  const [order, setOrder] = useState<Destination>({ x: 50, y: 90 });
  const [travelling, travel] = useState(false);
  const [target, setTarget] = useState<number | string>();
  const [emote, setEmote] = useState(""),
    [seq, setSeq] = useState(0),
    [direction, setDirection] = useState(1);
  const surface = useRef<HTMLElement>(null);
  const start = useRef<{ x: number; y: number } | undefined>(undefined),
    swiped = useRef(false);
  const { wall, player } = p,
    facing = walls[wall];
  const move = player.equipped.Moves;
  const MoveIcon = moveIcons[move];
  const wasPaused = useRef(paused);
  useEffect(() => {
    if (wasPaused.current && !paused) {
      // Step back from the doorway after closing its detail view to reveal the plaque.
      setOrder((prev) => (!prev.stop && prev.y < 80 ? { x: prev.x, y: 90 } : prev));
    }
    if (paused) {
      setEmote("");
      if (travelling) {
        travel(false);
        setTarget(undefined);
        setOrder({ x: 0, y: 0, stop: true });
      }
    }
    wasPaused.current = paused;
  }, [paused, travelling]);
  function walk(x: number, y: number, which?: string | number, done?: () => void) {
    setEmote("");
    setSeq((n) => n + 1);
    travel(true);
    setTarget(which);
    setOrder({
      x,
      y,
      arrive: () => {
        travel(false);
        setTarget(undefined);
        done?.();
      },
    });
  }
  function moveWall(n: number, dir = 1) {
    setDirection(dir);
    sound();
    turn((n + walls.length) % walls.length);
    walk(50, 90);
  }
  function end(e: PointerEvent) {
    const a = start.current;
    start.current = undefined;
    if (!a || !room) return;
    const dx = e.clientX - a.x,
      dy = e.clientY - a.y;
    if (Math.abs(dx) > 55 && Math.abs(dx) > 1.6 * Math.abs(dy)) {
      swiped.current = true;
      const d = dx > 0 ? -1 : 1;
      moveWall(wall + d, d);
    }
  }
  function react(id: string) {
    travel(false);
    setEmote(id);
    setOrder({ x: 0, y: 0, stop: true });
    setTarget(undefined);
    sound();
  }
  return (
    <section
      ref={surface}
      aria-label={routes[room ? "room" : "village"]}
      className={"sp-world " + (room ? "hall wall-" + wall : "square")}
      onPointerDown={(e) => {
        swiped.current = false;
        start.current = { x: e.clientX, y: e.clientY };
      }}
      onPointerCancel={() => {
        start.current = undefined;
      }}
      onPointerUp={end}
      onClickCapture={(e) => {
        if (swiped.current && e.detail) {
          e.preventDefault();
          e.stopPropagation();
          swiped.current = false;
        }
      }}
    >
      <img alt="" className="sp-bg wide" src={room ? hall : village} draggable={false} />
      <img
        alt=""
        className="sp-bg narrow"
        src={room ? phoneHall : phoneVillage}
        draggable={false}
      />
      <Dust count={28} />
      <div
        className="sp-floor"
        aria-hidden
        onClick={(e) => {
          const r = e.currentTarget.parentElement!.getBoundingClientRect();
          walk(
            Math.max(7, Math.min(93, ((e.clientX - r.left) / r.width) * 100)),
            Math.max(room ? 79 : 65, Math.min(94, ((e.clientY - r.top) / r.height) * 100)),
          );
        }}
      />
      {room ? (
        <>
          <div key={wall} className={"sp-arches " + (direction > 0 ? "forward" : "backward")}>
            {facing.map((i, k) => (
              <Door
                key={i}
                p={p}
                i={i}
                revealed={justOpened === i}
                reading={canResume(i)}
                tint={hues[(k + wall) % hues.length]}
                walking={target === i}
                select={() => {
                  sound();
                  walk(
                    50 +
                      (k - (facing.length - 1) / 2) *
                        ((surface.current?.clientWidth ?? 0) <
                        (surface.current?.clientHeight ?? 0) * 1.1
                          ? 32.6
                          : 26.65),
                    74,
                    i,
                    () => inspect(i),
                  );
                }}
              />
            ))}
          </div>
          <nav className="sp-walls" aria-label="Story walls">
            <button aria-label="Previous wall" onClick={() => moveWall(wall - 1, -1)}>
              <ChevronLeft />
            </button>
            <span aria-live="polite">
              Wall {wall + 1} of {walls.length}
            </span>
            <button aria-label="Next wall" onClick={() => moveWall(wall + 1)}>
              <ChevronRight />
            </button>
          </nav>
        </>
      ) : (
        <>
          <div className="sp-vortex">
            <Dust />
          </div>
          {landmarks.map(([key, Icon, x]) => (
            <button
              key={key}
              className={"sp-place " + key + (target === key ? " walking" : "")}
              aria-label={"Walk to " + routes[key]}
              onClick={() => {
                sound();
                walk(x, 64, key, () => navigate(key));
              }}
            >
              <span>
                <Icon />
                {routes[key]}
              </span>
            </button>
          ))}
        </>
      )}
      {seq > 0 && !emote && !order.stop && (
        <span className="sp-ripple" key={seq} style={{ left: order.x + "%", top: order.y + "%" }} />
      )}
      <Actor
        player={player}
        order={order}
        move={emote}
        calm={calm}
        paused={paused}
        replay={seq}
        onRest={() => setEmote("")}
      />
      <div className="sp-action">
        <button
          aria-label="Stand"
          aria-pressed={!emote && !travelling}
          title="Stand"
          onClick={() => react("")}
        >
          <PersonStanding />
        </button>
        <button
          aria-pressed={emote === move}
          aria-label={"Move · " + byId[move].name}
          title={byId[move].name}
          onClick={() => react(emote === move ? "" : move)}
          disabled={target !== undefined}
        >
          <MoveIcon />
        </button>
        <button
          aria-label={"Dance · " + byId[player.equipped.Dances].name}
          aria-pressed={emote === player.equipped.Dances}
          title={byId[player.equipped.Dances].name}
          onClick={() => react(emote === player.equipped.Dances ? "" : player.equipped.Dances)}
          disabled={target !== undefined}
        >
          <Music2 />
        </button>
      </div>
      <span className="sp-hint">
        {room ? <Sparkles /> : <Footprints />}
        {room ? "Choose a story" : "Tap to move"}
      </span>
    </section>
  );
}
