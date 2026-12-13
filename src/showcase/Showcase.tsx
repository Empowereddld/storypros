import { useState, useEffect, useRef, type ComponentType, type ReactNode } from "react";
import {
  House,
  BookOpen,
  Shirt,
  UserRound,
  Store,
  TreePine,
  Armchair,
  PawPrint,
  PartyPopper,
  Flower2,
  Gift,
  Star,
  Coins,
  Volume2,
  VolumeX,
  Settings2,
  Map,
  Hand,
  Footprints,
  Music2,
  Send,
  RotateCcw,
  X,
  Play,
  Glasses,
  Accessibility,
  Check,
  Crown,
  Palette,
  Heart,
  Sparkles,
  Move,
  LockKeyhole,
  Blocks,
  Medal,
  Gamepad2,
  Sun,
  Moon,
  Flag,
  Orbit,
  ShoppingBag,
  PersonStanding,
  ArrowUpFromDot,
} from "lucide-react";
import { Stage, type Cue } from "./Stage";
import { moveIcons } from "./moveIcons";
import { Tour } from "./Tour";
import { Reader, Picture } from "./Reader";
import {
  places,
  starter,
  load,
  equip,
  byId,
  catalog,
  categories,
  breaks,
  prizes,
  danceIds,
  moveIds,
  eyeShapes,
  hairRows,
  furniture,
  skins,
  hairColours,
  pets,
  styles,
  SAVE_KEY,
  type Slot,
  type Place,
  type Save,
} from "./model";
import { getStoriesByLevel } from "../services/stories";
import logo from "../assets/story-pros-logo.png";
import "./showcase.css";

const icons: Record<Place, ComponentType> = {
  village: House,
  stories: BookOpen,
  avatar: UserRound,
  shop: Store,
  room: Armchair,
  park: TreePine,
  moves: Gamepad2,
  pets: PawPrint,
  club: PartyPopper,
  garden: Flower2,
  collection: Gift,
};
const short: Partial<Record<Place, string>> = {
  stories: "Stories",
  avatar: "Avatar",
  park: "Park",
  pets: "Pets",
  club: "Club",
  moves: "Play",
  room: "Room",
  garden: "Garden",
};
const intros: Record<Place, string> = {
  village: "Tap the path to walk or choose a building to visit.",
  stories: "Read, move and take a piece of the story home.",
  avatar: "Create your character. All identity options are free.",
  shop: "Try on any item. Only purchases use your coins.",
  room: "Choose an object, then tap the floor or drag it to move it.",
  park: "Tap a toy to try it. Finish its story to keep it.",
  pets: "Choose a friend to follow you around the village.",
  moves: "Choose an action to see your character move.",
  club: "Local simulation with pretend neighbours.",
  garden: "Grow a garden together with simulated contributions.",
  collection: "A shelf for everything you bring back from a story.",
};
const world = Object.keys(places) as Place[];
const books = getStoriesByLevel(1);
function Dialog({
  name,
  close,
  children,
}: {
  name: string;
  close: () => void;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const d = ref.current!;
    d.showModal();
    return () => d.close();
  }, []);
  return (
    <dialog
      className="sv-modal"
      ref={ref}
      onCancel={close}
      aria-label={name}
      onClick={(e) => {
        if (e.target === ref.current) close();
      }}
    >
      <div>
        <div className="sv-meta">
          <h2>{name}</h2>
          <button aria-label="Close" className="circle" onClick={close}>
            <X />
          </button>
        </div>
        {children}
      </div>
    </dialog>
  );
}
function Puzzle({ close }: { close: () => void }) {
  const [tiles, setTiles] = useState([1, 0, 5, 3, 4, 2]),
    [from, choose] = useState(-1);
  const solved = tiles.every((n, i) => n === i);
  return (
    <Dialog name="Puzzle table" close={close}>
      <p role="status">{solved ? "The picture is complete!" : "Pick two pieces to swap them."}</p>
      <div className="sv-puzzle">
        {tiles.map((n, i) => (
          <button
            key={n}
            aria-pressed={from === i}
            aria-label={"Piece " + (n + 1) + " at position " + (i + 1)}
            onClick={() => {
              if (from === -1) {
                choose(i);
                return;
              }
              const next = tiles.slice();
              next[from] = n;
              next[i] = tiles[from];
              setTiles(next);
              choose(-1);
            }}
            style={
              {
                "--px": -(n % 3) * 100 + "%",
                "--py": -Math.floor(n / 3) * 100 + "%",
              } as React.CSSProperties
            }
          >
            <Picture book={3} index={5} />
          </button>
        ))}
      </div>
      <button className="primary" onClick={close}>
        {solved ? "Done" : "Back"}
      </button>
    </Dialog>
  );
}
const quick = [
  ["Wave", Hand],
  ["Jump", ArrowUpFromDot],
  ["Dance", Music2],
  ["Plane", Send],
  ["Stand", PersonStanding],
  ["Cheer", PartyPopper],
] as const;
type Modal = "reel" | "map" | "settings" | "puzzle" | "safety" | "reset" | "tour" | null;
export function Showcase() {
  const [visit, visitAgain] = useState(0);
  const [s, set] = useState(load),
    [place, location] = useState<Place>("village"),
    [modal, open] = useState<Modal>(null);
  const [cue, queue] = useState<Cue>({ id: "", seq: 0 }),
    [slot, category] = useState<Slot>("Tops"),
    [trying, tryOn] = useState(s.equipped.Tops),
    [pet, choosePet] = useState(s.pet);
  const [tab, select] = useState(0),
    [group, groupMode] = useState(false),
    [placing, pick] = useState(""),
    [preview, setPreview] = useState(false);
  const [toast, say] = useState(""),
    [systemCalm, reduce] = useState(() => matchMedia("(prefers-reduced-motion: reduce)").matches);
  const [storage, storageOK] = useState(true);
  const audio = useRef<AudioContext | null>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const calm = s.calm || systemCalm;
  const item = byId[trying],
    owned = s.owned.includes(item.id),
    active = s.equipped[slot] === trying;
  const total = Object.values(s.stars).reduce((x, y) => x + y, 0);
  const next = Math.max(0, s.reader?.book ?? books.findIndex((_, i) => !(i in s.stars)));
  const size = Object.keys(s.stars).length;
  useEffect(() => {
    try {
      localStorage.setItem(SAVE_KEY, JSON.stringify(s));
    } catch {
      storageOK(false);
    }
  }, [s]);
  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => say(""), 2450);
    return () => clearTimeout(t);
  }, [toast]);
  useEffect(() => {
    const q = matchMedia("(prefers-reduced-motion: reduce)");
    const cb = () => reduce(q.matches);
    q.addEventListener("change", cb);
    return () => {
      q.removeEventListener("change", cb);
      void audio.current?.close();
    };
  }, []);
  function sound(reward = false, force = false) {
    if (s.muted && !force) return;
    try {
      const a = audio.current ?? (audio.current = new AudioContext());
      void a.resume();
      (reward ? [523, 659, 784, 1047] : [659, 880]).forEach((freq, i) => {
        const o = a.createOscillator(),
          v = a.createGain(),
          start = a.currentTime + 0.079 * i;
        o.type = "sine";
        o.frequency.value = freq;
        o.connect(v);
        v.connect(a.destination);
        v.gain.setValueAtTime(0.0001, start);
        v.gain.exponentialRampToValueAtTime(0.062, start + 0.019);
        v.gain.exponentialRampToValueAtTime(0.0001, start + 0.29);
        o.start(start);
        o.stop(start + 0.31);
      });
    } catch {
      /* Silent playback is supported. */
    }
  }
  function patch(d: Partial<Save>) {
    set((old) => ({ ...old, ...d }));
  }
  function play(id: string) {
    queue((old) => ({ id, seq: old.seq + 1 }));
    if (id) sound(["Cheer", "Dance", "High five", "Trick"].includes(id));
  }
  function go(p: Place, action = "") {
    visitAgain((v) => v + 1);
    location(p);
    open(null);
    category("Tops");
    tryOn(s.equipped.Tops);
    select(0);
    choosePet(s.pet);
    pick("");
    setPreview(false);
    groupMode(false);
    say("");
    play(action);
    requestAnimationFrame(() => {
      heading.current?.focus({ preventScroll: true });
      window.scrollTo(0, 0);
    });
  }
  function muted() {
    patch({ muted: !s.muted });
    if (s.muted) sound(false, true);
  }
  function toy(i: number) {
    if (place !== "park") go("park", prizes[i][1]);
    else play(prizes[i][1]);
    setPreview(!(i in s.stars));
    if (i === 3) open("puzzle");
  }
  function enter() {
    if (!s.reader) patch({ reader: { book: next, page: 0, missed: [] } });
    go("stories");
  }
  function close() {
    open(null);
  }
  function link(p: Place, sm = false) {
    const Icon = icons[p];
    return (
      <button
        key={p}
        onClick={() => go(p)}
        className={"sv-link nav-" + p}
        aria-current={place === p ? "page" : undefined}
      >
        <Icon />
        {sm ? short[p] || places[p] : places[p]}
      </button>
    );
  }
  function action(id: string, text = id, icon?: ReactNode) {
    return (
      <button key={text} onClick={() => play(id)} aria-pressed={cue.id === id}>
        {icon}
        {text}
      </button>
    );
  }
  const display =
    place === "shop"
      ? { ...s, equipped: { ...s.equipped, [slot]: trying } }
      : place === "pets"
        ? { ...s, pet }
        : s;
  const isBook = place === "stories" || place === "collection";
  const MoveIcon = moveIcons[s.equipped.Moves];
  const body = () => {
    if (place === "village")
      return (
        <>
          <div className="sv-quick">
            {quick.map(([name, Icon]) => (
              <button
                className={"sv-quick-" + name}
                key={name}
                onClick={() =>
                  play(
                    name === "Stand"
                      ? ""
                      : name === "Dance"
                        ? s.equipped.Dances
                        : name === "Wave"
                          ? s.equipped.Moves
                          : name,
                  )
                }
              >
                {name === "Wave" ? <MoveIcon /> : <Icon />}
                {name === "Wave"
                  ? byId[s.equipped.Moves].name
                  : name === "Dance"
                    ? byId[s.equipped.Dances].name
                    : name === "Plane"
                      ? 0 in s.stars
                        ? "Fly loop"
                        : "Fly plane"
                      : name}
              </button>
            ))}
          </div>
          <div className="sv-next">
            <Picture book={next} />
            <div>
              <small>{s.reader ? "Keep reading" : "Next adventure"}</small>
              <b>{books[next].title}</b>
            </div>
            <button className="primary" onClick={enter}>
              <Play fill="currentColor" />
              {s.reader ? "Resume" : "Read"}
            </button>
          </div>
          <button className="sv-watch" onClick={() => open("reel")}>
            <Play fill="currentColor" />
            Watch the 40-second tour
          </button>
        </>
      );
    if (place === "avatar")
      return (
        <>
          <div className="sv-tabs">
            {["Face", "Hair", "Extras"].map((n, i) => (
              <button key={n} aria-pressed={tab === i} onClick={() => select(i)}>
                {n}
              </button>
            ))}
          </div>
          {tab !== 2 ? (
            <>
              <h3>{tab ? "Hair colour" : "Skin tone"}</h3>
              <div className="sv-swatches">
                {(tab ? hairColours : skins).map((colour, i) => (
                  <button
                    key={i}
                    style={{ background: colour }}
                    aria-pressed={(tab ? s.hair : s.skin) === i}
                    aria-label={(tab ? "Hair colour " : "Skin tone ") + (i + 1)}
                    onClick={() => patch(tab ? { hair: i } : { skin: i })}
                  >
                    {(tab ? s.hair : s.skin) === i && <Check />}
                  </button>
                ))}
              </div>
              <h3>{tab ? "Hair style" : "Eyes"}</h3>
              <div className="sv-controls">
                {(tab ? hairRows.flat() : eyeShapes.map((_, i) => i)).map((i) => (
                  <button
                    key={i}
                    aria-pressed={(tab ? s.style : s.eyes) === i}
                    onClick={() => patch(tab ? { style: i } : { eyes: i })}
                  >
                    {tab ? styles[i] : eyeShapes[i]}
                  </button>
                ))}
              </div>
            </>
          ) : (
            <div className="sv-controls">
              <button aria-pressed={s.glasses} onClick={() => patch({ glasses: !s.glasses })}>
                <Glasses />
                Glasses
              </button>
              <button aria-pressed={s.chair} onClick={() => patch({ chair: !s.chair })}>
                <Accessibility />
                Wheelchair
              </button>
            </div>
          )}
          <div className="sv-controls">
            {action("", "Stand", <PersonStanding />)}
            {action(s.equipped.Moves, byId[s.equipped.Moves].name, <MoveIcon />)}
            <button className="gold" onClick={() => go("shop")}>
              <Shirt />
              Outfits
            </button>
          </div>
        </>
      );
    if (place === "shop")
      return (
        <>
          <div className="sv-tabs">
            {categories.map((n) => (
              <button
                key={n}
                aria-pressed={slot === n}
                onClick={() => {
                  category(n);
                  tryOn(s.equipped[n]);
                  play("");
                }}
              >
                {n}
              </button>
            ))}
          </div>
          <div className="sv-inventory">
            {catalog
              .filter((i) => i.slot === slot)
              .map((i) => {
                const Icon =
                  slot === "Tops"
                    ? Shirt
                    : slot === "Hats"
                      ? Crown
                      : slot === "Shoes"
                        ? Footprints
                        : slot === "Moves"
                          ? moveIcons[i.id]
                          : slot === "Dances"
                            ? Music2
                            : slot === "Extras"
                              ? Heart
                              : Sparkles;
                return (
                  <button
                    key={i.id}
                    aria-pressed={trying === i.id}
                    onClick={() => {
                      tryOn(i.id);
                      play("");
                    }}
                  >
                    <Icon fill={i.color} stroke="#4a346a" />
                    <span>
                      {i.name}
                      <small>
                        {s.equipped[slot] === i.id
                          ? "Equipped"
                          : s.owned.includes(i.id)
                            ? "Owned"
                            : i.price + " coins"}
                      </small>
                    </span>
                  </button>
                );
              })}
          </div>
          <div className="sv-controls">
            {action("", "Stand", <PersonStanding />)}
            {(slot === "Dances" || slot === "Moves") &&
              action(trying, "Play " + item.name, <Play />)}
            {owned || s.coins >= item.price ? (
              <button
                className="gold"
                disabled={active}
                onClick={() => {
                  set((old) => equip(old, trying));
                  say(owned ? "Equipped " + item.name : item.name + " · −" + item.price + " coins");
                  play("");
                }}
              >
                {active ? <Check /> : <ShoppingBag />}
                {active ? "Equipped" : owned ? "Equip" : "Buy & equip · " + item.price}
              </button>
            ) : (
              <button className="primary" onClick={() => go("stories")}>
                Earn coins
              </button>
            )}
          </div>
        </>
      );
    if (place === "pets")
      return (
        <>
          <div className="sv-controls">
            {pets.map((n, i) => (
              <button
                key={n}
                aria-pressed={pet === i}
                onClick={() => {
                  choosePet(i);
                  play("Love");
                }}
              >
                {i === s.pet && <Check />}
                {n}
              </button>
            ))}
          </div>
          <div className="sv-controls">
            {action("Love", "Pet", <Heart />)}
            {action("Trick")}
            {action("Fetch")}
            {action("Nap")}
            <button onClick={() => patch({ collar: (s.collar + 1) % 4 })}>
              <Palette />
              Collar
            </button>
          </div>
          <button
            className="gold"
            onClick={() => {
              patch({ pet });
              go("village", "Cheer");
              say(pets[pet] + " is coming along!");
            }}
          >
            <PawPrint />
            {s.pet === pet ? "Back to village" : "Adopt " + pets[pet]}
          </button>
        </>
      );
    if (place === "moves")
      return (
        <>
          <div className="sv-tabs">
            {["Brain breaks", "Dances", "Moves", "Expressions"].map((n, i) => (
              <button
                key={n}
                onClick={() => {
                  select(i);
                  play("");
                }}
                aria-pressed={tab === i}
              >
                {n}
              </button>
            ))}
          </div>
          <div className="sv-controls">
            {(tab === 0
              ? breaks
              : tab === 1
                ? [...danceIds]
                : tab === 2
                  ? [...moveIds]
                  : ["Wave", "Laugh", "Think", "Surprise", "Shrug", "Clap", "Cheer"]
            ).map((n) => action(n, byId[n]?.name ?? n))}
          </div>
          <div className="sv-controls">
            {action(cue.id || "Jumping jacks", "Replay", <RotateCcw />)}
            <button onClick={() => play("")}>Stop</button>
            <button className="gold" onClick={() => go("park")}>
              <Gamepad2 />
              Toys
            </button>
          </div>
        </>
      );
    if (place === "room")
      return (
        <>
          <div className="sv-controls">
            {furniture.map((n) => (
              <button
                key={n}
                aria-pressed={placing === n}
                onClick={() => {
                  pick(placing === n ? "" : n);
                  if (!s.decor[n])
                    patch({
                      decor: { ...s.decor, [n]: { x: 540 + furniture.indexOf(n) * 48, y: 415 } },
                    });
                }}
              >
                {s.decor[n] && <Move />}
                {n}
              </button>
            ))}
          </div>
          <div className="sv-controls">
            {placing && (
              <button
                onClick={() => {
                  const d = { ...s.decor };
                  delete d[placing];
                  patch({ decor: d });
                  pick("");
                }}
              >
                Put away {placing.toLowerCase()}
              </button>
            )}
            <button onClick={() => patch({ floor: (s.floor + 1) % 4 })}>
              <Palette />
              Rug
            </button>
            <button onClick={() => patch({ wall: (s.wall + 1) % 4 })}>Room colour</button>
            <button onClick={() => patch({ lights: !s.lights })}>
              {s.lights ? <Moon /> : <Sun />}Lights
            </button>
            {action("Read")}
          </div>
          <button className="gold" onClick={() => go("collection")}>
            <Medal />
            My rewards · {size}/11
          </button>
        </>
      );
    if (place === "park")
      return (
        <>
          <div className="sv-controls">
            {prizes.map(([name, id], i) => (
              <button key={name} aria-pressed={cue.id === id} onClick={() => toy(i)}>
                {i in s.stars && <Check />}
                {name}
              </button>
            ))}
          </div>
          <div className="sv-controls">
            <button className="gold" onClick={() => go("stories")}>
              <BookOpen />
              Collect toys
            </button>
            <button
              onClick={() => {
                play("");
                setPreview(false);
              }}
            >
              Stop
            </button>
          </div>
        </>
      );
    if (place === "club")
      return (
        <>
          <div className="sv-tabs">
            {["Neighbours", "Group of 8", "Guided play"].map((n, i) => (
              <button
                key={n}
                aria-pressed={tab === i}
                onClick={() => {
                  select(i);
                  groupMode(i !== 0);
                  play("Wave");
                }}
              >
                {n}
              </button>
            ))}
          </div>
          <div className="sv-controls">
            {tab === 2 ? (
              <>
                {action("Follow me", "Follow the leader")}
                {action("Frog hops")}
                {action("Stretch")}
                <button onClick={() => open("puzzle")}>
                  <Blocks />
                  Puzzle table
                </button>
              </>
            ) : (
              <>
                {action("Wave", "Wave", <Hand />)}
                {action("Dance", "Dance together", <Music2 />)}
                {action("High five")}
                {action("Pass", "Pass the ball")}
                {action("Cheer")}
              </>
            )}
          </div>
          <div className="sv-controls">
            <button className="gold" onClick={() => go("garden")}>
              <Flower2 />
              Group garden
            </button>
            <button onClick={() => open("safety")}>
              <LockKeyhole />
              Room controls
            </button>
          </div>
        </>
      );
    if (place === "garden") {
      const n = Math.min(8, 2 + size + s.garden);
      return (
        <>
          <h2>{n === 8 ? "The garden is blooming!" : n + " of 8 flower beds"}</h2>
          <div className="sv-track">
            <span style={{ width: (n / 8) * 100 + "%" }} />
          </div>
          <p>
            Each finished story adds flowers. Two beds are already planted by pretend neighbours.
          </p>
          <div className="sv-controls">
            {n < 8 ? (
              <button
                onClick={() => {
                  patch({ garden: s.garden + 1 });
                  play("Water");
                }}
              >
                Simulate a neighbour
              </button>
            ) : (
              action("Bubbles", "Celebrate", <PartyPopper />)
            )}
            <button className="gold" onClick={() => go("stories")}>
              <BookOpen />
              Read a story
            </button>
            <button onClick={() => go("club")}>Clubhouse</button>
          </div>
        </>
      );
    }
  };
  return (
    <div className={"sv-app screen-" + place + (calm ? " sv-calm" : "")}>
      <div className="sv-shell">
        <aside className="sv-rail">
          <button aria-label="Story Pros home" className="sv-brand" onClick={() => go("village")}>
            <img src={logo} alt="Story Pros" />
          </button>
          <nav aria-label="Showcase features">{world.map((p) => link(p))}</nav>
          <button className="sv-guide" onClick={() => open("tour")}>
            <Map />
            Showcase tour
          </button>
        </aside>
        <main className="sv-main">
          <header className="sv-head">
            <div>
              <div className="sv-kicker">
                Story Pros <span>Showcase</span>
              </div>
              <h1 ref={heading} tabIndex={-1}>
                {place === "village" ? "Story Village" : places[place]}
              </h1>
            </div>
            <div className="sv-hud">
              <button
                aria-label={"Rewards, " + s.coins + " coins and " + total + " stars"}
                className="sv-wallet"
                onClick={() => go("collection")}
              >
                <span key={s.coins}>
                  <Coins />
                  {s.coins}
                </span>
                <span>
                  <Star fill="#ffcd3b" />
                  {total}
                </span>
              </button>
              <button
                aria-label={s.muted ? "Enable sounds" : "Mute sounds"}
                className="circle"
                onClick={muted}
              >
                {s.muted ? <VolumeX /> : <Volume2 />}
              </button>
              <button
                aria-label="Showcase settings"
                className="circle"
                onClick={() => open("settings")}
              >
                <Settings2 />
              </button>
            </div>
          </header>
          {!isBook && <div className="sv-hint">{intros[place]}</div>}
          <div
            key={visit}
            className={
              "sv-scene " +
              (isBook ? "sv-book-scene" : place === "village" ? "sv-home-scene" : "sv-split")
            }
          >
            {isBook ? (
              <Reader
                s={s}
                update={set}
                calm={calm}
                cue={cue}
                play={play}
                showCollection={place === "collection"}
                useToy={toy}
                sound={sound}
              />
            ) : (
              <>
                <Stage
                  s={display}
                  place={place}
                  cue={cue}
                  play={play}
                  group={group}
                  go={go}
                  calm={calm}
                  placing={placing}
                  preview={preview}
                  put={(id, pos) => set((old) => ({ ...old, decor: { ...old.decor, [id]: pos } }))}
                />
                <div className="sv-panel">{body()}</div>
              </>
            )}
          </div>
          {!storage && <p>Device storage unavailable. This demo will reset on reload.</p>}
          <nav className="sv-bottom" aria-label="Destinations">
            {link("village", true)}
            {link("avatar", true)}
            {link("park", true)}
            {link("pets", true)}
            <button className="sv-link" onClick={() => open("map")}>
              <Map />
              Explore
            </button>
          </nav>
        </main>
      </div>
      <div role="status" className="sv-toast">
        {toast}
      </div>
      {modal === "map" && (
        <Dialog name="Explore the village" close={close}>
          <div className="sv-grid">
            {world.map((p) => link(p))}
            <button className="sv-link" onClick={() => open("tour")}>
              <Map />
              Tour
            </button>
          </div>
        </Dialog>
      )}
      {modal === "puzzle" && <Puzzle close={close} />}
      {modal === "safety" && (
        <Dialog name="Room controls" close={close}>
          <p>
            Private group simulation. All seven neighbours are fictional. No chat, microphone or
            invitations are connected.
          </p>
          <div className="sv-controls">
            {Array.from({ length: 7 }, (_, i) => (
              <button
                key={i}
                onClick={() =>
                  patch({
                    blocked: s.blocked.includes(i)
                      ? s.blocked.filter((n) => n !== i)
                      : [...s.blocked, i],
                  })
                }
              >
                {s.blocked.includes(i) ? "Show" : "Hide"} guest {i + 1}
              </button>
            ))}
          </div>
          <button
            onClick={() => {
              close();
              say("Demo only · No report sent");
            }}
          >
            <Flag />
            Preview a report
          </button>
          <button className="primary" onClick={() => go("village")}>
            Leave room
          </button>
        </Dialog>
      )}
      {modal === "settings" && (
        <Dialog name="Showcase settings" close={close}>
          <p>
            A private playground with demo coins, sample rewards and simulated characters. Your
            choices stay in this browser.
          </p>
          <div className="sv-controls">
            <button onClick={muted}>Sound {s.muted ? "off" : "on"}</button>
            <button
              aria-pressed={calm}
              disabled={systemCalm}
              onClick={() => patch({ calm: !s.calm })}
            >
              Reduced motion {calm ? "on" : "off"}
            </button>
            <button onClick={() => open("tour")}>
              <Map />
              Take the tour
            </button>
            <button
              onClick={() => {
                patch({ coins: s.coins + 100 });
                close();
                sound(true);
                say("Added 100 demo coins");
              }}
            >
              <Coins />
              Add 100 demo coins
            </button>
            <button onClick={() => open("reset")}>
              <RotateCcw />
              Reset demo
            </button>
          </div>
        </Dialog>
      )}
      {modal === "reset" && (
        <Dialog name="Start over?" close={close}>
          <p>
            Remove this browser’s village outfits, rewards, room and reading progress from the
            showcase?
          </p>
          <div className="sv-controls">
            <button onClick={close}>Keep playing</button>
            <button
              className="primary"
              onClick={() => {
                set(starter());
                go("village");
              }}
            >
              Reset demo
            </button>
          </div>
        </Dialog>
      )}
      {modal === "reel" && (
        <Dialog name="Story Village" close={close}>
          <Tour
            s={s}
            calm={calm}
            visit={(p, id) => {
              if (p === "stories") return enter();
              go(p, id);
              if (p === "club") {
                select(1);
                groupMode(true);
              }
              if (p === "park") setPreview(!((id === "Plane" ? 0 : 5) in s.stars));
              if (p === "pets") choosePet(5);
            }}
          />
        </Dialog>
      )}
      {modal === "tour" && (
        <Dialog name="Showcase tour" close={close}>
          <p>Start anywhere. Each stop uses the same character and demo wallet.</p>
          <button className="primary" onClick={() => open("reel")}>
            <Play fill="currentColor" />
            Watch the 40-second tour
          </button>
          <div className="sv-tour">
            {(
              [
                [
                  "avatar",
                  "Make a character",
                  "Pick hair, skin tone, glasses and mobility options.",
                ],
                ["shop", "Try on a look", "Spend demo coins and wear your picks around town."],
                [
                  "stories",
                  "Go through a portal",
                  "Read a story, answer questions and unlock a toy.",
                ],
                ["park", "Try every toy", "Fly a kite, do a loop or kick a ball."],
                ["moves", "Explore motion", "Try a brain break or a dance."],
                [
                  "room",
                  "Decorate your room",
                  "Drag furniture, switch colours and turn down the lights.",
                ],
                ["pets", "Adopt a friend", "Choose a companion and try fetch."],
                ["club", "Play as a group", "Meet simulated neighbours and try a guided activity."],
                ["garden", "Watch a shared garden grow", "Try a neighbour contribution."],
              ] as [Place, string, string][]
            ).map(([p, title, hint]) => {
              const Icon = icons[p];
              return (
                <button key={p} onClick={() => go(p)}>
                  <Icon />
                  <span>
                    {title}
                    <small>{hint}</small>
                  </span>
                </button>
              );
            })}
          </div>
        </Dialog>
      )}
    </div>
  );
}
