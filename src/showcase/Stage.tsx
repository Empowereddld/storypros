import { useEffect, useLayoutEffect, useRef, useState, type PointerEvent } from "react";
import { BookOpen, Store, House, Move, Check } from "lucide-react";
import { pens, person, sin, cos, pi } from "./paint";
import { props } from "./props";
import { places, type Place, type Save, type Point } from "./model";
import { Play } from "./Play";
import clubhouse from "./club.webp";
import garden from "./garden.webp";
import village from "./village.webp";
import park from "./park.webp";
import room from "./room.webp";
import shop from "./shop.webp";

export type Cue = { id: string; seq: number };
type StageProps = {
  place: Place;
  s: Save;
  cue: Cue;
  go: (p: Place) => void;
  play: (a: string) => void;
  group?: boolean;
  placing?: string;
  put?: (name: string, pos: Point) => void;
  calm: boolean;
  preview?: boolean;
  breakMode?: boolean;
};
const gates = [
  ["shop", 221, Store],
  ["stories", 480, BookOpen],
  ["club", 793, House],
] as const;
const clamp = (n: number, min = 0, max = 1) => Math.max(min, Math.min(max, n));
const ease = (n: number) => n * n * (3 - 2 * n);
type Walk = { start: number; duration: number; from: Point; to: Point; gate?: Place };
function duration(act: string) {
  if (["Frog hops", "Jumping jacks", "March", "Stretch", "Dance"].includes(act)) return 3350;
  if (["Kite", "Ferris", "Picnic", "Bubbles", "Water", "Treasure", "Castle", "Read"].includes(act))
    return 5100;
  if (["Jump", "Spin", "Clap", "Hero", "Cartwheel"].includes(act)) return 1150;
  if (["Plane", "Glide", "Fetch", "Pass", "Kick", "Scoot", "Moonwalk"].includes(act)) return 2400;
  return 1640;
}
export function Stage(propsIn: StageProps) {
  const { place, calm, cue, placing, s } = propsIn;
  const canvas = useRef<HTMLCanvasElement>(null);
  const current = useRef(propsIn);
  const isStudio = place === "avatar" || place === "shop";
  const roomMode = place === "room",
    villageMode = place === "village",
    club = place === "club";
  const backdrop = club
    ? clubhouse
    : place === "garden"
      ? garden
      : isStudio
        ? shop
        : roomMode
          ? room
          : villageMode
            ? village
            : park;
  const position = useRef<Point>({
    x:
      isStudio || club || place === "moves"
        ? 480
        : place === "pets"
          ? 387
          : villageMode
            ? 406
            : 377,
    y: isStudio ? 425 : villageMode ? 472 : 445,
  });
  const movement = useRef<Walk | null>(null);
  const dragging = useRef<string>("");
  const [portal, setPortal] = useState<Place>();
  const [grab, setGrab] = useState(false);
  const kite = useRef<Point | null>(null);

  const shot = useRef(0);
  const wake = useRef(() => {});
  useLayoutEffect(() => {
    current.current = propsIn;
    wake.current();
  });
  function walk(x: number, y: number, gate?: Place) {
    if (isStudio) {
      propsIn.play("Turn");
      return;
    }
    const pos = position.current,
      dist = Math.hypot(pos.x - x, pos.y - y);
    movement.current = {
      start: performance.now(),
      duration: calm ? 1 : clamp(dist * 1.85, 340, 1260),
      from: { ...pos },
      to: { x, y },
      gate,
    };
    setPortal(gate);
    propsIn.play("");
    wake.current();
  }
  const coords = (e: PointerEvent<HTMLCanvasElement>) => {
    const b = e.currentTarget.getBoundingClientRect();
    return { x: (960 * (e.clientX - b.left)) / b.width, y: (540 * (e.clientY - b.top)) / b.height };
  };
  function down(e: PointerEvent<HTMLCanvasElement>) {
    const { x, y } = coords(e);
    if (roomMode) {
      const hit = Object.entries(s.decor)
        .reverse()
        .find(([, p]) => Math.abs(x - p.x) < 65 && y > p.y - 109 && y < p.y + 28);
      if (hit || placing) {
        dragging.current = hit?.[0] || placing || "";
        setGrab(true);
        e.currentTarget.setPointerCapture(e.pointerId);
        return;
      }
    }
    const pos = position.current;
    if (Math.abs(x - pos.x) < 58 && y > pos.y - 165 && y < pos.y + 10) {
      propsIn.play("Wave");
      return;
    }
    if (club) {
      propsIn.play("High five");
      return;
    }
    if (place === "park" && cue.id === "Kick") return;
    if (place === "pets") {
      propsIn.play("Love");
      return;
    }
    if (villageMode && y < 327) {
      const [id, tx] = gates[x < 323 ? 0 : x < 632 ? 1 : 2];
      walk(tx, 353, id);
      return;
    }
    walk(clamp(x, 90, 870), clamp(y, 345, 496));
  }
  function drag(e: PointerEvent<HTMLCanvasElement>) {
    if (!dragging.current) return;
    const { x, y } = coords(e);
    propsIn.put?.(dragging.current, { x: clamp(x, 62, 898), y: clamp(y, 343, 515) });
  }
  const clear = () => {
    dragging.current = "";
    setGrab(false);
  };
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (
        !["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"].includes(e.key) ||
        isStudio ||
        club ||
        document.querySelector("dialog[open]")
      )
        return;
      e.preventDefault();
      if (roomMode && current.current.placing) {
        const name = current.current.placing;
        const old = current.current.s.decor[name];
        if (old) {
          current.current.put?.(name, {
            x: clamp(
              old.x + (e.key === "ArrowLeft" ? -36 : e.key === "ArrowRight" ? 36 : 0),
              62,
              898,
            ),
            y: clamp(
              old.y + (e.key === "ArrowDown" ? 24 : e.key === "ArrowUp" ? -24 : 0),
              343,
              515,
            ),
          });
          return;
        }
      }
      const { x, y } = movement.current?.to ?? position.current;
      walk(
        clamp(
          x + Number(e.key === "ArrowRight") * 78 - Number(e.key === "ArrowLeft") * 78,
          90,
          870,
        ),
        clamp(y + Number(e.key === "ArrowDown") * 48 - Number(e.key === "ArrowUp") * 48, 345, 496),
      );
    };
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, [place, calm]);
  useEffect(() => {
    const el = canvas.current!,
      c = el.getContext("2d")!;
    let raf = 0,
      seen = -1,
      start = 0,
      prev = 0,
      stopped = false;
    const { object, pet, toy, ball } = props(c),
      { glint, oval, box, p, transform, end } = pens(c);
    function xReset() {
      position.current = { x: 377, y: 445 };
    }
    function frame(now: number) {
      if (stopped) return;
      raf = 0;
      const { s, cue, group, calm, breakMode, preview } = current.current;
      if (cue.seq !== seen) {
        if (place === "park" && cue.id) {
          xReset();
        }
        kite.current = null;
        shot.current = 0;
        seen = cue.seq;
        start = now;
        if (cue.id && movement.current && !movement.current.gate) movement.current = null;
      }
      const elapsed = now - start,
        length = duration(cue.id);
      const t = calm ? 0.46 : clamp(elapsed / length);
      const pin = place === "park" && cue.id === "Kite" && kite.current;
      const act = pin
        ? "Kite"
        : place === "park" && shot.current && now - shot.current < 800
          ? "Kick"
          : elapsed < (calm ? 1000 : length)
            ? cue.id
            : "";
      const clock = calm ? 0 : now / 1000;
      let x = position.current.x,
        y = position.current.y,
        walk = 0,
        face = 0;
      const m = movement.current;
      if (m) {
        const phase = clamp((now - m.start) / m.duration),
          progress = ease(phase);
        x = m.from.x + (m.to.x - m.from.x) * progress;
        y = m.from.y + (m.to.y - m.from.y) * progress;
        position.current = { x, y };
        walk = sin(progress * pi * 2 * Math.ceil(m.duration / 245));
        face = Math.sign(m.to.x - m.from.x) * sin(pi * phase);
        if (m.gate && phase === 1 && !calm && now - m.start - m.duration < 320) {
          const exit = clamp((now - m.start - m.duration) / 320);
          el.style.opacity = String(1 - ease(exit));
          el.style.filter = "brightness(" + (1 + exit * 2) + ")";
        } else if (phase === 1) {
          movement.current = null;
          if (m.gate) {
            current.current.go(m.gate);
            return;
          }
        } else {
          el.style.opacity = "";
          el.style.filter = "";
        }
      }
      if (!calm && !m && !isStudio && !club) {
        if (["Run", "Moonwalk", "Skip", "Glide", "Scoot", "Cartwheel"].includes(act))
          x += (x > 480 ? -1 : 1) * sin(t * pi) * (act === "Cartwheel" ? 129 : 245);
        if (act === "Teleport") x += (x > 480 ? -1 : 1) * 245 * sin(t * pi) ** 0.22;
      }
      c.setTransform(el.width / 960, 0, 0, el.height / 540, 0, 0);
      c.clearRect(0, 0, 960, 540);
      const active = !!(act && !pin) || !!m;
      const scale = isStudio
        ? 2.21
        : place === "moves"
          ? s.build === 0
            ? 1.98
            : 1.64
          : place === "pets"
            ? 1.72
            : club
              ? 1.36
              : 1.29 + (y - 445) * 0.003;
      if (villageMode) {
        if (Object.keys(s.stars).length > 0) {
          for (let i = 0; i < Object.keys(s.stars).length; i++) {
            const a = (i / 10) * 2.6 + 0.27;
            glint(480 - 128 * cos(a), 240 - 143 * sin(a), 12 + sin(clock * 3 + i) * 2, "#fff530");
          }
        }

        for (let i = 0; i < 15; i++) {
          const a = i * 2.4 + clock * 0.56;
          const r = 26 + i * 3;
          glint(480 + r * cos(a), 210 + r * sin(a), 4 + 3.6 * sin(i + clock * 2.3), "#fff9cd");
        }
      }
      if (!breakMode && !isStudio && !roomMode)
        for (let i = 0; i < 13; i++) {
          const j = (clock * 0.085 + i * 0.187) % 1;
          const xx = (i * 313 + clock * 31) % 980;
          oval(xx, 475 - j * 430, 2.6 * sin(pi * j), 2.6 * sin(pi * j), "#fffad3bf");
        }
      if (roomMode) {
        const count = Object.keys(s.stars).length;
        if (count > 0) {
          box(320, 251, 320, 20, 8, "#b66837", "#784a39", 2);
          for (let i = 0; i < count; i++) {
            const cx = 343 + i * 27;
            oval(cx, 242, 13, 14, "#ffb71c", "#fff19a", 2);
            glint(cx, 242, 9, "#fffad0");
          }
        }
        if (s.floor)
          oval(459, 421, 351, 77, ["", "#ea9bad", "#a28ae2", "#f3cf67"][s.floor], "#fff0da", 6);
        if (!s.lights) box(0, 0, 960, 540, 0, "#19195672");
      }
      if (club) {
        const neighbours = group
          ? [
              [157, 443],
              [282, 345],
              [365, 467],
              [563, 342],
              [665, 461],
              [780, 355],
              [855, 476],
            ]
          : [
              [249, 427],
              [714, 427],
            ];
        neighbours.forEach(([ax, ay], i) => {
          if (s.blocked.includes(i)) return;
          const other = {
            ...s,
            hair: (i + 2) % 6,
            style: (i + 1) % 6,
            skin: [1, 4, 3, 2, 5, 0, 4][i],
            glasses: i === 2,
            chair: i === 4,
            equipped: {
              ...s.equipped,
              Tops: ["coral", "teal", "space", "jersey", "star", "leaf", "plum"][i],
              Hats: i === 1 ? "cap" : "none",
              Extras: "bare",
            },
          };
          const phase = calm ? t : clamp((elapsed - i * 40) / length);
          const high = act === "High five" && i === 0;
          const response =
            act === "Pass"
              ? "Kick"
              : act === "Follow me"
                ? "Jumping jacks"
                : act || (!calm && sin(clock * 0.73 + i * 3) > 0.94 ? "Wave" : "");
          person(
            c,
            other,
            ax + (high ? (462 - ax - 105) * sin(pi * t) : 0),
            ay,
            ay < 390 ? 1.01 : 1.24,
            response,
            act ? phase : (clock / 2 + i * 0.22) % 1,
            clock + i,
          );
        });
      }
      if (place === "garden")
        for (let i = 0; i < Math.min(8, 2 + s.garden + Object.keys(s.stars).length); i++)
          object(
            "Water",
            104 + i * 107,
            258 + 6 * sin(i * 8),
            0.59,
            act === "Water" && i === 1 + s.garden + Object.keys(s.stars).length
              ? Math.min(1, t * 4)
              : 1,
          );
      if (roomMode)
        for (const [id, p] of Object.entries(s.decor)) if (p.y <= y) object(id, p.x, p.y);
      if (s.equipped.Trails !== "plain" && (active || isStudio)) {
        const dir = x > 480 ? 1 : -1;
        for (let i = 0; i < 15; i++) {
          let r = (i / 15 + clock * 0.75) % 1;
          if (s.equipped.Trails === "rainbow") {
            for (let j = 0; j < 5; j++)
              oval(
                x + dir * (37 + 165 * r),
                y - 22 - 48 * sin(pi * r) - j * 9,
                12 - 7 * r,
                6,
                ["#bd81eb", "#4db8fd", "#81d998", "#fff16d", "#fb656e"][j],
              );
          } else
            glint(
              x + dir * (38 + r * 189),
              y - 17 - 79 * sin(pi * r) + 21 * sin(i * 23),
              10 * (1 - r),
              "#fff5ac",
            );
        }
      }
      if (!isStudio && !club && place !== "moves" && place !== "garden") {
        const petX = clamp(x + (x > 704 ? -1 : 1) * (place === "pets" ? 221 : 121), 57, 897);
        pet(
          s,
          petX + (act === "Fetch" ? (x > 480 ? -1 : 1) * 96 * sin(t * pi) : 0),
          y + 10,
          place === "pets" ? 2.1 : 1.17,
          clock,
          act,
          t,
          walk,
        );
      }
      if (act === "High five") x -= 38 * sin(pi * t);
      person(
        c,
        s,
        x,
        y,
        scale,
        act === "Follow me" ? "Jumping jacks" : act,
        shot.current && act === "Kick" && !calm ? clamp((now - shot.current) / 1350) : t,
        clock,
        walk,
        face,
      );
      if (roomMode)
        for (const [id, pos] of Object.entries(s.decor)) if (pos.y > y) object(id, pos.x, pos.y);
      if (act && !(place === "park" && act === "Kick") && !(place === "garden" && act === "Water"))
        toy(s, act, x, y, t, 0 in s.stars || !!preview, kite.current);
      if (place === "park" && cue.id === "Kick") {
        const f = shot.current ? (calm ? 1 : clamp((now - shot.current) / 800)) : 0;
        const start = x + 56;
        ball(
          start + (782 - start) * f,
          y - 25 + (334 - y + 25) * f - 132 * sin(pi * f),
          1 - 0.3 * f,
          5 * pi * f,
        );
      }

      if (["Cheer", "Dance", "Hero", "Teleport", "High five", "Trick"].includes(act))
        for (let i = 0; i < 25; i++) {
          let a = i * 2.4 + t;
          glint(
            x + (64 + 152 * t) * cos(a),
            y - 97 + (75 + 103 * t) * sin(a),
            10 * sin(t * pi),
            ["#fffdaf", "#ff77bb", "#a6f5ff"][i % 3],
          );
        }
      if (act === "Think" || act === "Surprise") {
        transform(x + scale * 55, y - 117 * scale);
        oval(0, 0, 22, 22, "#fff5d4", "#88406d", 3);
        c.fillStyle = "#59375e";
        c.font = "bold 28px sans-serif";
        c.fillText(act === "Think" ? "?" : "!", -7, 10);
        end();
      }
      if (club && act === "Follow me") {
        transform(480, 63);
        p("M-109 -15H109V23H-109Z", "#fff9dd");
        c.fillStyle = "#331d65";
        c.font = "bold 20px sans-serif";
        c.fillText("Jumping jacks", -72, 10);
        end();
      }
      if (!calm || active) raf = requestAnimationFrame(tick);
    }
    function tick(time: number) {
      if (
        time - prev >=
        (movement.current ||
        (current.current.cue.id && time - start < duration(current.current.cue.id))
          ? 13
          : 40)
      ) {
        prev = time;
        frame(time);
      } else raf = requestAnimationFrame(tick);
    }
    const request = () => {
      if (!raf) raf = requestAnimationFrame(tick);
    };
    wake.current = request;
    const observer = new ResizeObserver(() => {
      const r = Math.min(devicePixelRatio || 1, 2);
      el.width = Math.round(el.clientWidth * r);
      el.height = Math.round(el.clientHeight * r);
      request();
    });
    observer.observe(el);
    request();
    return () => {
      stopped = true;
      observer.disconnect();
      cancelAnimationFrame(raf);
      wake.current = () => {};
    };
  }, [place]);
  return (
    <div className={"sv-stage " + (portal ? "sv-enter " : "") + (grab ? "sv-grab" : "")}>
      <img
        className="sv-land"
        src={backdrop}
        alt=""
        style={{ filter: roomMode && s.wall ? "hue-rotate(" + s.wall * 66 + "deg)" : undefined }}
      />
      <canvas
        ref={canvas}
        aria-label={places[place] + " · " + (cue.id || "Tap the ground to move")}
        role="img"
        onPointerDown={down}
        onPointerMove={drag}
        onPointerUp={(e) => {
          drag(e);
          clear();
        }}
        onPointerCancel={clear}
      />
      {villageMode &&
        gates.map(([id, x, Icon], i) => (
          <button
            key={id}
            className={"sv-gate gate-" + i}
            style={{ left: [16.6, 50, 83.4][i] + "%" }}
            onClick={() => walk(x, 351, id)}
          >
            <Icon />
            {places[id]}
          </button>
        ))}
      {roomMode && placing && (
        <span className="sv-over">
          <Move />
          {placing}
        </span>
      )}
      {place === "park" && (
        <Play
          key={cue.seq}
          id={cue.id}
          again={() => propsIn.play(cue.id)}
          hit={() => {
            if (cue.id === "Kick") {
              shot.current = performance.now();
            }
            wake.current();
          }}
          aim={(v) => {
            kite.current = v;
            wake.current();
          }}
        />
      )}
      {propsIn.preview && place === "park" && (
        <span className="sv-over sv-preview">Toy preview</span>
      )}
      {propsIn.breakMode && (
        <span className="sv-over">
          <Check />
          {cue.id}
        </span>
      )}
    </div>
  );
}
