import { useEffect, useState, type ReactNode } from "react";
import {
  Check,
  ChevronLeft,
  PersonStanding,
  ZoomIn,
  ZoomOut,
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
import { books, completedLibrary, wearPreview } from "./doorways";
import {
  byId,
  catalog,
  categories,
  hairColours,
  skins,
  styles,
  hairRows,
  eyeShapes,
  irisColours,
  FINAL_ITEM,
  type Slot,
  type Save,
} from "./model";
import shop from "./shop.webp";

type StudioProps = {
  s: Save;
  calm: boolean;
  save: (s: Save) => void;
  done: () => void;
  sound: (reward?: boolean) => void;
  paused: boolean;
};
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
          ["", PersonStanding],
          ["Wave", Hand],
          [custom, Music2],
        ] as const
      ).map(([m, Icon]) => (
        <button key={m} aria-pressed={move === m} onClick={() => onChange(move === m ? "" : m)}>
          <Icon />
          {m === "" ? "Stand" : m === "Wave" ? "Wave" : "Dance"}
        </button>
      ))}
    </div>
  );
}
export function Avatar({ s, calm, save, done, sound, paused }: StudioProps) {
  const [tab, setTab] = useState("Hair"),
    [zoom, setZoom] = useState(false),
    [move, setMove] = useState(""),
    [initial] = useState(s);
  useEffect(() => {
    if (paused) setMove("");
  }, [paused]);
  const [before, setBefore] = useState<Save[]>([]),
    [after, setAfter] = useState<Save[]>([]);
  function change(changes: Partial<Save>) {
    setMove("");
    setBefore((b) => [...b.slice(-29), s]);
    setAfter([]);
    save({ ...s, ...changes });
    sound();
  }
  function colours(field: "skin" | "hair" | "iris", title: string, values: string[]) {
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
        <div className="sp-mannequin">
          <Actor
            player={s}
            move={move}
            calm={calm}
            portrait={zoom && !move}
            paused={paused}
            onRest={() => setMove("")}
          />
        </div>
        <button
          className="sp-zoom circle"
          aria-label={zoom ? "Full avatar" : "Close-up"}
          onClick={() => {
            setMove("");
            setZoom(!zoom);
          }}
        >
          {zoom ? <ZoomOut /> : <ZoomIn />}
        </button>
        <Motion custom={s.equipped.Dances} move={move} onChange={setMove} />
      </div>
      <div className="sp-editor">
        <div className="sp-tabs">
          {["Hair", "Face"].map((x) => (
            <button
              key={x}
              aria-pressed={tab === x}
              onClick={() => {
                setMove("");
                setTab(x);
              }}
            >
              {x}
            </button>
          ))}
          <button
            className="sp-undo"
            disabled={!before.length}
            aria-label="Undo"
            onClick={() => {
              setBefore(before.slice(0, -1));
              setMove("");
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
              setMove("");
              setBefore([...before, s]);
              save(after.at(-1)!);
            }}
          >
            <Redo />
          </button>
        </div>
        <div className="sp-scroll" key={tab}>
          {tab === "Hair" && (
            <>
              {colours("hair", "Hair colour", hairColours)}
              {s.equipped.Hats !== "none" && (
                <button
                  className="sp-unhat"
                  onClick={() => change({ equipped: { ...s.equipped, Hats: "none" } })}
                >
                  Take off hat
                </button>
              )}
              <Group title="Hairstyle">
                {hairRows.flat().map((i) => (
                  <button
                    key={i}
                    className="sp-cut"
                    aria-pressed={s.style === i}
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
                    {styles[i]}
                  </button>
                ))}
              </Group>
            </>
          )}
          {tab === "Face" && (
            <>
              {colours("skin", "Skin tone", skins)}
              <Group title="Eye shape">
                {eyeShapes.map((n, i) => (
                  <button
                    className="sp-cut sp-eyes"
                    key={n}
                    aria-pressed={s.eyes === i}
                    onClick={() => change({ eyes: i })}
                  >
                    <Actor
                      player={{
                        ...s,
                        eyes: i,
                        glasses: false,
                        equipped: { ...s.equipped, Hats: "none", Extras: "bare" },
                      }}
                      calm
                      still
                      cropped="Eyes"
                    />
                    {n}
                  </button>
                ))}
              </Group>
              {colours("iris", "Eye colour", irisColours)}
              <div className="sp-options-row">
                <button onClick={() => change({ glasses: !s.glasses })} aria-pressed={s.glasses}>
                  <Glasses />
                  Glasses
                </button>
                <button onClick={() => change({ chair: !s.chair })} aria-pressed={s.chair}>
                  <Accessibility />
                  Wheelchair
                </button>
              </div>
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
export function Shop({ s, calm, save, done, sound, paused }: StudioProps) {
  const [slot, setSlot] = useState<Slot>("Tops"),
    [id, pick] = useState(s.equipped.Tops),
    [closet, setCloset] = useState(false);
  const [move, setMove] = useState(""),
    [bought, setBought] = useState("");
  useEffect(() => {
    if (paused) setMove("");
  }, [paused]);
  const grand = id === FINAL_ITEM;
  const item = byId[id],
    owned = s.owned.includes(id),
    wearing = s.equipped[slot] === id;
  const collected = completedLibrary(s),
    gift = grand && collected && !owned;
  const dancing = slot === "Dances";
  const badge = dancing ? "Selected" : "Wearing";
  const model = { ...s, equipped: { ...s.equipped, [slot]: id } };
  function select(next: string) {
    const k = byId[next].slot;
    pick(next);
    setSlot(k);
    setBought("");
    setMove("");
    sound();
  }
  function group(k: Slot) {
    select(s.equipped[k]);
  }
  return (
    <div className="sp-studio sp-boutique">
      <div className="sp-fitting store" style={{ backgroundImage: "url(" + shop + ")" }}>
        <span className="sp-try">
          {wearing ? badge : dancing ? "Preview" : "Trying on"} · {item.name}
        </span>
        <Actor player={model} calm={calm} move={move} paused={paused} onRest={() => setMove("")} />
        <Motion custom={model.equipped.Dances} move={move} onChange={setMove} />
        {bought && !calm && (
          <div key={id} role="status" className="sp-purchased">
            <Sparkles /> {bought}
          </div>
        )}
      </div>
      <div className="sp-editor">
        <div className="sp-tabs">
          <button
            aria-pressed={!closet}
            onClick={() => {
              setCloset(false);
              setMove("");
            }}
          >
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
        <div
          className={"sp-scroll sp-shelf " + (slot === "Tops" ? "sp-tops" : "")}
          key={slot + closet}
        >
          {(slot === "Extras" || (!closet && slot === "Tops")) &&
            (!closet || s.owned.includes(FINAL_ITEM)) && (
              <button
                className="sp-treasure"
                aria-pressed={grand}
                onClick={() => select(FINAL_ITEM)}
              >
                <Actor
                  player={{ ...s, equipped: { ...s.equipped, Extras: FINAL_ITEM } }}
                  calm
                  still
                />
                <span>
                  <strong>{byId[FINAL_ITEM].name}</strong>
                  <small>
                    {s.owned.includes(FINAL_ITEM) ? (
                      s.equipped.Extras === FINAL_ITEM ? (
                        "Wearing"
                      ) : (
                        "Owned"
                      )
                    ) : collected ? (
                      "Ready to collect"
                    ) : (
                      <>
                        {" "}
                        <Star />
                        {byId[FINAL_ITEM].price} or finish all {books.length} stories
                      </>
                    )}
                  </small>
                </span>
                {grand && <Check />}
              </button>
            )}
          <div className="sp-stock">
            {catalog
              .filter(
                (i) =>
                  i.id !== FINAL_ITEM && i.slot === slot && (!closet || s.owned.includes(i.id)),
              )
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
                    {slot === "Dances" && <Music2 />}
                  </span>
                  <strong>{i.name}</strong>
                  <small>
                    {s.equipped[slot] === i.id ? (
                      <>
                        <Check />
                        {badge}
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
              {badge} {item.name}
            </span>
          ) : (
            <button
              className="gold"
              disabled={!gift && !owned && s.coins < item.price}
              onClick={() => {
                save(wearPreview(s, id));
                sound(true);
                setMove("");
                setBought(
                  dancing ? "Dance selected!" : owned ? "Outfit changed!" : "Added to my clothes!",
                );
              }}
            >
              {gift ? (
                "Collect wings"
              ) : owned ? (
                <>
                  <Check />
                  {dancing ? "Select" : "Wear"}
                </>
              ) : s.coins >= item.price ? (
                <>
                  {dancing ? "Buy dance" : "Buy & wear"} <Star />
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
