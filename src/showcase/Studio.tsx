import { useState, type ReactNode } from "react";
import {
  Check,
  ChevronLeft,
  Footprints,
  Hand,
  Music2,
  Redo,
  Sparkles,
  Star,
  Glasses,
  Accessibility,
  Shirt,
  ShoppingBag,
  Undo,
} from "lucide-react";
import { Actor } from "./Actor";
import { builds } from "./doorways";
import {
  byId,
  catalog,
  categories,
  equip,
  hairColours,
  skins,
  styles,
  type Slot,
  type Save,
} from "./model";
import shop from "./shop.webp";
import reading from "../assets/dan-daria-reading.webp";
type StudioProps = {
  s: Save;
  calm: boolean;
  save: (s: Save) => void;
  done: () => void;
  sound: (reward?: boolean) => void;
};
const cuts = [...styles, "Full curls", "Waves"];
const presets = [
  { title: "Dan style", props: { style: 7, hair: 7, skin: 0, eyes: 0, glasses: true } },
  { title: "Daria style", props: { style: 6, hair: 6, skin: 5, eyes: 0, glasses: false } },
];
function Group({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="sp-group">
      <h3>{title}</h3>
      <div className="sp-group-row">{children}</div>
    </section>
  );
}
function Motion({
  move,
  onChange,
  custom,
}: {
  move: string;
  onChange: (m: string) => void;
  custom: string;
}) {
  return (
    <div className="sp-motion">
      {(
        [
          ["Walk", Footprints],
          ["Wave", Hand],
          [custom, Music2],
        ] as const
      ).map(([m, Icon]) => (
        <button key={m} aria-pressed={move === m} onClick={() => onChange(move === m ? "" : m)}>
          <Icon />
          {m}
        </button>
      ))}
    </div>
  );
}
export function Avatar({ s, calm, save, done, sound }: StudioProps) {
  const [tab, setTab] = useState("Build"),
    [move, setMove] = useState("Walk"),
    [initial] = useState(s);
  const [before, setBefore] = useState<Save[]>([]),
    [after, setAfter] = useState<Save[]>([]);
  function change(changes: Partial<Save>) {
    setBefore((b) => [...b.slice(-29), s]);
    setAfter([]);
    save({ ...s, ...changes });
    sound();
  }
  function colours(field: "skin" | "hair", title: string, values: string[]) {
    return (
      <Group title={title}>
        {values.map((color, index) => (
          <button
            className="sp-colour"
            key={color}
            style={{ background: color }}
            aria-label={title + " " + (index + 1)}
            aria-pressed={index === s[field]}
            onClick={() => change({ [field]: index })}
          >
            {index === s[field] && <Check />}
          </button>
        ))}
      </Group>
    );
  }
  return (
    <div className="sp-studio">
      <div className="sp-fitting">
        <div className="sp-mirrors" key={tab}>
          {(tab === "Build" ? [0, 1, 2] : [s.build]).map((build) => (
            <button
              key={build}
              aria-label={
                tab === "Build"
                  ? "Choose " + builds[build]
                  : move
                    ? "Pause movement"
                    : "Start walking"
              }
              aria-pressed={build === s.build}
              onClick={() => (tab === "Build" ? change({ build }) : setMove(move ? "" : "Walk"))}
            >
              <Actor player={{ ...s, build }} move={move} calm={calm} compare={tab === "Build"} />
              {tab === "Build" && (
                <span>
                  {build === s.build && <Check />}
                  {builds[build]}
                </span>
              )}
            </button>
          ))}
        </div>
        <Motion custom={s.equipped.Moves} move={move} onChange={setMove} />
      </div>
      <div className="sp-editor">
        <div className="sp-tabs">
          {["Build", "Hair", "Face"].map((x) => (
            <button key={x} aria-pressed={tab === x} onClick={() => setTab(x)}>
              {x}
            </button>
          ))}
          <button
            className="sp-undo"
            disabled={!before.length}
            aria-label="Undo"
            onClick={() => {
              setBefore(before.slice(0, -1));
              setAfter([...after, s]);
              save(before.at(-1)!);
            }}
          >
            <Undo />
          </button>
          <button
            className="sp-undo"
            disabled={!after.length}
            aria-label="Redo"
            onClick={() => {
              setAfter(after.slice(0, -1));
              setBefore([...before, s]);
              save(after.at(-1)!);
            }}
          >
            <Redo />
          </button>
        </div>
        <div className="sp-scroll" key={tab}>
          {tab === "Build" && (
            <>
              <h2>Choose your build</h2>
              <div className="sp-builds">
                {builds.map((v, n) => (
                  <button key={v} aria-pressed={s.build === n} onClick={() => change({ build: n })}>
                    {v}
                  </button>
                ))}
              </div>
              <div className="sp-inspire">
                <img alt="Dan and Daria reading together" src={reading} />
                <div>
                  <h3>Try a story look</h3>
                  {presets.map((m) => (
                    <button key={m.title} onClick={() => change({ ...m.props, build: 2 })}>
                      {m.title}
                    </button>
                  ))}
                </div>
              </div>
              <button onClick={() => change({ chair: !s.chair })} aria-pressed={s.chair}>
                <Accessibility />
                Wheelchair
              </button>
            </>
          )}
          {tab === "Hair" && (
            <>
              {colours("hair", "Hair colour", hairColours)}
              <Group title="Hairstyle">
                {cuts.map((name, i) => (
                  <button
                    aria-pressed={s.style === i}
                    className="sp-cut"
                    key={name}
                    onClick={() => change({ style: i })}
                  >
                    <Actor
                      player={{
                        ...s,
                        style: i,
                        equipped: { ...s.equipped, Hats: "none", Extras: "bare" },
                      }}
                      calm
                      still
                      cropped="Face"
                    />
                    {name}
                  </button>
                ))}
              </Group>
            </>
          )}
          {tab === "Face" && (
            <>
              {colours("skin", "Skin tone", skins)}
              <Group title="Eyes">
                {["Round", "Soft", "Ocean"].map((n, i) => (
                  <button
                    aria-pressed={s.eyes === i}
                    className="sp-cut"
                    key={n}
                    onClick={() => change({ eyes: i })}
                  >
                    <Actor player={{ ...s, eyes: i }} calm still cropped="Face" />
                    {n}
                  </button>
                ))}
              </Group>
              <button onClick={() => change({ glasses: !s.glasses })} aria-pressed={s.glasses}>
                <Glasses />
                Glasses
              </button>
            </>
          )}
        </div>
        <div className="sp-buy">
          <button
            onClick={() => {
              save(initial);
              done();
            }}
          >
            <ChevronLeft />
            Cancel
          </button>
          <button
            className="primary"
            onClick={() => {
              sound(true);
              done();
            }}
          >
            <Check />
            Done
          </button>
        </div>
      </div>
    </div>
  );
}
export function Shop({ s, calm, save, done, sound }: StudioProps) {
  const [slot, setSlot] = useState<Slot>("Tops"),
    [id, pick] = useState(s.equipped.Tops === "sun" ? "plum" : s.equipped.Tops),
    [closet, setCloset] = useState(false);
  const [move, setMove] = useState("Wave"),
    [bought, setBought] = useState("");
  const item = byId[id],
    owned = s.owned.includes(id),
    wearing = s.equipped[slot] === id;
  const model = { ...s, equipped: { ...s.equipped, [slot]: id } };
  function select(next: string) {
    const k = byId[next].slot;
    pick(next);
    setSlot(k);
    setBought("");
    setMove(k === "Moves" ? next : k === "Shoes" || k === "Trails" ? "Walk" : "Wave");
    sound();
  }
  function group(k: Slot) {
    select(
      (!closet && catalog.find((i) => i.slot === k && !s.owned.includes(i.id))?.id) ||
        s.equipped[k],
    );
  }
  return (
    <div className="sp-studio">
      <div className="sp-fitting store" style={{ backgroundImage: "url(" + shop + ")" }}>
        <span className="sp-try">
          {wearing ? "Wearing" : "Trying on"} · {item.name}
        </span>
        <Actor player={model} calm={calm} move={move} />
        <Motion custom={model.equipped.Moves} move={move} onChange={setMove} />
        {bought && (
          <div key={id} role="status" className="sp-purchased">
            <Sparkles /> {bought}
          </div>
        )}
      </div>
      <div className="sp-editor">
        <div className="sp-tabs">
          <button aria-pressed={!closet} onClick={() => setCloset(false)}>
            <ShoppingBag />
            Shop
          </button>
          <button
            aria-pressed={closet}
            onClick={() => {
              setCloset(true);
              select(s.equipped[slot]);
            }}
          >
            <Shirt />
            My clothes
          </button>
        </div>
        <div className="sp-cats">
          {categories.map((k) => (
            <button key={k} aria-pressed={k === slot} onClick={() => group(k)}>
              {k}
            </button>
          ))}
        </div>
        <div className="sp-scroll" key={slot + closet}>
          <div className="sp-stock">
            {catalog
              .filter((i) => i.slot === slot && (!closet || s.owned.includes(i.id)))
              .map((i) => (
                <button
                  key={i.id}
                  className="sp-item"
                  aria-pressed={id === i.id}
                  onClick={() => select(i.id)}
                >
                  <span style={{ background: i.color + "29" }}>
                    <Actor
                      player={{ ...s, equipped: { ...s.equipped, [slot]: i.id } }}
                      calm
                      still
                      cropped={slot}
                    />
                    {slot === "Moves" && <Music2 />}
                  </span>
                  <strong>{i.name}</strong>
                  <small>
                    {s.equipped[slot] === i.id ? (
                      <>
                        <Check />
                        Wearing
                      </>
                    ) : s.owned.includes(i.id) ? (
                      "Owned"
                    ) : (
                      <>
                        <Star />
                        {i.price}
                      </>
                    )}
                  </small>
                </button>
              ))}
          </div>
        </div>
        <div className="sp-buy">
          <button onClick={done}>Done</button>
          {wearing ? (
            <span role="status">
              <Check />
              Wearing {item.name}
            </span>
          ) : (
            <button
              className="gold"
              disabled={!owned && s.coins < item.price}
              onClick={() => {
                save(equip(s, id));
                sound(true);
                setMove(slot === "Moves" ? id : "Dance");
                setBought(owned ? "Outfit changed!" : "Added to my clothes!");
              }}
            >
              {owned ? (
                <>
                  <Check />
                  Wear
                </>
              ) : s.coins >= item.price ? (
                <>
                  Buy &amp; wear <Star />
                  {item.price}
                </>
              ) : (
                <>
                  Need {item.price - s.coins} more <Star />
                </>
              )}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
