import { useState, useEffect, useRef, type ReactNode } from "react";
import {
  ArrowLeft,
  BookOpen,
  Check,
  CornerUpLeft,
  Home,
  LockKeyhole,
  Settings,
  Sparkles,
  Star,
  Store,
  UserRound,
  Volume2,
  VolumeX,
  X,
} from "lucide-react";
import logo from "../assets/story-pros-logo.png";
import { Showcase } from "./Showcase";
import { Reader, Picture, Stars } from "./Reader";
import { Avatar, Shop } from "./Studio";
import { World, routes, type Route } from "./World";
import {
  villageKey,
  available,
  books,
  restore,
  fresh,
  record,
  enter,
  modes,
  type Mode,
} from "./doorways";
import { finish, type Save } from "./model";
import "./village.css";

const nav = [
  ["village", "Village", Home],
  ["room", "Story Room", BookOpen],
  ["avatar", "Avatar", UserRound],
  ["shop", "Shop", Store],
] as const;
function Panel({ close, children }: { close: () => void; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const el = ref.current!;
    el.showModal();
    return () => {
      el.close();
      window.speechSynthesis?.cancel();
    };
  }, []);
  return (
    <dialog
      ref={ref}
      className="sp-panel"
      aria-labelledby="sp-topic"
      onCancel={close}
      onClick={(e) => {
        if (e.currentTarget === e.target) close();
      }}
    >
      <section>
        <button className="circle sp-close" aria-label="Close" onClick={close}>
          <X />
        </button>
        {children}
      </section>
    </dialog>
  );
}
function initial() {
  try {
    return restore(localStorage.getItem(villageKey));
  } catch {
    return fresh();
  }
}
function target() {
  const key = window.location.hash.slice(1);
  return key === "showcase" || Object.hasOwn(routes, key) ? (key as Route | "showcase") : "village";
}
function here(key: string) {
  window.location.hash = key;
}
interface VillageProps {
  hasLessonSave?: (index: number) => boolean;
  lesson?: (index: number, leave: (misses?: number) => void) => ReactNode;
}
export function Village({ lesson, hasLessonSave }: VillageProps = {}) {
  const [route, setRoute] = useState(target);
  const [p, set] = useState(initial);
  const [panel, open] = useState<"settings" | "reset" | number | null>(null);
  const [cue, signal] = useState({ seq: 0, id: "" });
  const [reading, read] = useState(false);
  const [notice, unlock] = useState<number>();
  useEffect(() => {
    if (reading || notice === undefined) return;
    const id = window.setTimeout(() => unlock(undefined), 2750);
    return () => clearTimeout(id);
  }, [notice, reading]);
  const [safe, safeStorage] = useState(true);
  const [reduce, reduced] = useState(() => matchMedia("(prefers-reduced-motion:reduce)").matches);
  const audio = useRef<AudioContext | null>(null);
  const { player: s } = p,
    calm = reduce || s.calm;
  const prev = useRef<Route>("village");
  const completed = Object.keys(s.stars).length;
  function save(player: Save) {
    set((v) => ({ ...v, player }));
  }
  function close() {
    open(null);
  }
  useEffect(() => {
    const media = matchMedia("(prefers-reduced-motion:reduce)");
    function sync() {
      reduced(media.matches);
    }
    function change() {
      setRoute(target());
      read(false);
      close();
      window.scrollTo(0, 0);
    }
    window.addEventListener("hashchange", change);
    media.addEventListener("change", sync);
    return () => {
      window.removeEventListener("hashchange", change);
      media.removeEventListener("change", sync);
      void audio.current?.close();
    };
  }, []);
  useEffect(() => {
    try {
      localStorage.setItem(villageKey, JSON.stringify(p));
    } catch {
      safeStorage(false);
    }
  }, [p]);
  function sound(reward = false, force = false) {
    if (s.muted && !force) return;
    try {
      const ctx = (audio.current ??= new AudioContext());
      void ctx.resume();
      (reward ? [523, 659, 784, 1047] : [698, 880]).forEach((n, i) => {
        const osc = ctx.createOscillator(),
          g = ctx.createGain(),
          t = ctx.currentTime + 0.08 * i;
        osc.frequency.value = n;
        g.gain.setValueAtTime(0.0001, t);
        g.gain.exponentialRampToValueAtTime(0.045, t + 0.02);
        g.gain.exponentialRampToValueAtTime(0.0001, t + 0.34);
        osc.connect(g);
        g.connect(ctx.destination);
        osc.start(t);
        osc.stop(t + 0.36);
      });
    } catch {
      /* sound is optional */
    }
  }
  function go(k: Route) {
    if (route === "room" || route === "village") prev.current = route;
    if (k === "room" && notice !== undefined && reading)
      set((v) => ({ ...v, wall: Math.floor(notice / 3) }));
    read(false);
    close();
    here(k);
    window.scrollTo(0, 0);
  }
  function update(player: Save) {
    const next = record(p, player);
    if (!player.reader) {
      const opened = books.findIndex((_, i) => !available(p, i) && available(next, i));
      unlock(opened === -1 ? undefined : opened);
    }
    set(next);
  }
  function play(id: string) {
    signal((c) => ({ id, seq: c.seq + 1 }));
  }
  function start(i: number) {
    if (!available(p, i)) return;
    const next = enter(p, i);
    set(next);
    close();
    unlock(undefined);
    read(true);
    sound(true);
    play("");
  }
  // A story with a full lesson uses the real checkpoint and its own resume screen.
  // Never translate a later activity into a page in the standalone mini reader.
  function canResume(i: number) {
    return hasLessonSave ? hasLessonSave(i) : !!p.bookmarks[i];
  }
  function topic(i: number) {
    const b = books[i],
      allowed = available(p, i),
      mark = hasLessonSave ? undefined : p.bookmarks[i],
      finished = i in s.stars;
    const resume = books.findIndex((_, j) => available(p, j) && !(j in s.stars));
    return (
      <>
        <div className="sp-cover">
          <Picture book={i} />
        </div>
        <div className="sp-story">
          <h2 id="sp-topic">{b.title}</h2>
          {typeof window.speechSynthesis !== "undefined" && (
            <button
              className="circle"
              aria-label="Hear story title"
              onClick={() => {
                speechSynthesis.cancel();
                const say = new SpeechSynthesisUtterance(b.title);
                say.rate = 0.87;
                speechSynthesis.speak(say);
              }}
            >
              <Volume2 />
            </button>
          )}
          {allowed ? (
            <>
              {finished ? (
                <Stars n={s.stars[i]} />
              ) : (
                <p>
                  <Star />
                  50 stars on your first finish
                </p>
              )}
              {mark && (
                <p>
                  {mark.page < 6
                    ? "Page " + (mark.page + 1) + " of 6"
                    : [6, 10].includes(mark.page)
                      ? "Brain break"
                      : "Question " + (mark.page - (mark.page < 10 ? 6 : 7)) + " of 6"}
                </p>
              )}
              <button className="primary" onClick={() => start(i)}>
                <BookOpen />
                {canResume(i) ? "Continue" : finished ? "Read again" : "Read story"}
              </button>
            </>
          ) : (
            <>
              <p>
                <LockKeyhole />
                {p.mode === "path"
                  ? "Finish an open story to light the next door."
                  : "Only the first story is open in this preview."}
              </p>
              <button
                className="primary"
                onClick={() => {
                  set({ ...p, wall: Math.floor(Math.max(resume, 0) / 3) });
                  close();
                }}
              >
                Find an open story
              </button>
            </>
          )}
        </div>
      </>
    );
  }
  if (route === "showcase")
    return (
      <>
        <a className="sp-return" href="#village">
          <CornerUpLeft size={16} />
          Story Village
        </a>
        <Showcase />
      </>
    );
  const studio = { s, calm, save, paused: panel !== null, done: () => go(prev.current), sound };
  const isWorld = route === "village" || route === "room";
  if (reading && lesson && s.reader) {
    const index = s.reader.book;
    return lesson(index, (misses) => {
      // The private star wallet is independent from the lesson ledger. A quit
      // leaves the engine checkpoint intact and never awards a village prize.
      if (misses !== undefined) update(finish(s, index, misses));
      else save({ ...s, reader: null });
      go("room");
    });
  }
  if (reading)
    return (
      <main className={"sv-app sp-reading" + (calm ? " sv-calm" : "")}>
        <Reader
          s={s}
          update={update}
          calm={calm}
          showCollection={false}
          cue={cue}
          play={play}
          useToy={() => {}}
          sound={sound}
          onRoom={() => go("room")}
          onShop={() => go("shop")}
          newDoor={notice !== undefined ? books[notice].title : undefined}
        />
      </main>
    );
  return (
    <main
      className={"sv-app sp-game " + (calm ? "low " : "") + (isWorld ? "explore" : "customize")}
    >
      <header className="sp-top">
        {route === "village" ? (
          <img src={logo} alt="Story Pros" />
        ) : (
          <button
            aria-label={isWorld ? "Back to village" : "Go back"}
            onClick={() => go(isWorld ? "village" : prev.current)}
          >
            <ArrowLeft />
            <span>{isWorld ? "Village" : "Back"}</span>
          </button>
        )}
        <h1>{routes[route]}</h1>
        <div>
          <span className="sp-wallet" aria-label={s.coins + " stars"}>
            <Star />
            <b key={s.coins}>{s.coins}</b>
          </span>
          <button aria-label="Settings" onClick={() => open("settings")}>
            <Settings />
          </button>
        </div>
      </header>
      <div key={route} className="sp-main">
        {isWorld ? (
          <World
            p={p}
            canResume={canResume}
            justOpened={notice}
            room={route === "room"}
            calm={calm}
            paused={panel !== null}
            navigate={go}
            inspect={open}
            turn={(wall) => set({ ...p, wall })}
            sound={sound}
          />
        ) : route === "avatar" ? (
          <Avatar {...studio} />
        ) : (
          <Shop {...studio} />
        )}
      </div>
      <nav className="sp-nav" aria-label="Village places">
        {nav.map(([key, name, Icon]) => (
          <button
            aria-current={key === route ? "page" : undefined}
            key={key}
            onClick={() => go(key)}
          >
            <Icon />
            {name}
          </button>
        ))}
      </nav>
      {panel !== null && (
        <Panel close={close}>
          {typeof panel === "number" ? (
            topic(panel)
          ) : panel === "reset" ? (
            <div className="sp-options">
              <h2 id="sp-topic">Start over?</h2>
              <p>This clears your avatar, purchases and stories in this preview only.</p>
              <button onClick={close}>Keep playing</button>
              <button
                onClick={() => {
                  set(fresh());
                  unlock(undefined);
                  go("village");
                }}
              >
                Reset preview
              </button>
            </div>
          ) : (
            <div className="sp-options">
              <h2 id="sp-topic">Preview settings</h2>
              <div className="sp-toggles">
                <button
                  aria-pressed={!s.muted}
                  onClick={() => {
                    save({ ...s, muted: !s.muted });
                    if (s.muted) sound(true, true);
                  }}
                >
                  {s.muted ? <VolumeX /> : <Volume2 />}Sound {s.muted ? "off" : "on"}
                </button>
                <button
                  aria-pressed={calm}
                  disabled={reduce}
                  onClick={() => save({ ...s, calm: !s.calm })}
                >
                  <Sparkles />
                  Less motion
                </button>
              </div>
              <h3>Story access</h3>
              <div className="sp-modes">
                {(Object.keys(modes) as Mode[]).map((k) => (
                  <button
                    key={k}
                    aria-pressed={p.mode === k}
                    onClick={() => set({ ...p, mode: k, wall: 0 })}
                  >
                    {p.mode === k && <Check />}
                    {modes[k]}
                  </button>
                ))}
              </div>
              <p>
                {p.mode === "path"
                  ? "Two doors start open. Each new story you finish lights another door."
                  : p.mode === "first"
                    ? "Preview the first story only."
                    : "Explore every story in any order."}
              </p>
              <p>
                {completed} of {books.length} finished ·{" "}
                {safe ? "Saved on this device" : "Storage unavailable"}
              </p>
              <button className="primary" onClick={close}>
                Done
              </button>
              <div className="sp-toggles">
                <button onClick={() => open("reset")}>Start over</button>
                <a href="#showcase">Full showcase</a>
              </div>
            </div>
          )}
        </Panel>
      )}
    </main>
  );
}
