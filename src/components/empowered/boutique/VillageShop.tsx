import { useCallback, useMemo, useRef, useState } from "react";
import {
  ArrowLeft,
  Check,
  CircleSlash,
  Coins,
  Crown,
  Footprints,
  Hand,
  Headphones,
  Image as Picture,
  Medal,
  Music2,
  PersonStanding,
  Play,
  Send,
  Shirt,
  ShoppingBag,
  Sparkles,
  Store,
} from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { checkout, earnedWings } from "@/services/checkout";
import { getCatalogByCategory, type Collectible } from "@/services/collectibles";
import {
  byId,
  catalog,
  categories,
  FINAL_ITEM,
  outfitKey,
  TRAIL_DEMO,
  type Item,
  type Slot,
  type Outfit,
} from "@/services/outfit";
import { getPaperPlanes } from "@/services/progress";
import { getOutfit, isOwned } from "@/services/shop";
import { useChildProgressUpdates, useVillageSettings } from "../village/useVillageSettings";
import { Actor } from "./Actor";
import { ProductVisual } from "./ProductVisual";
import { moveIcons } from "./moveIcons";
import room from "./shop.webp";
import "./Shop.css";

const icons = {
  Tops: Shirt,
  Shoes: Footprints,
  Hats: Crown,
  Extras: Headphones,
  Moves: Hand,
  Dances: Music2,
  Trails: Sparkles,
};
const more = [
  { key: "airplane_design", name: "Planes", icon: Send },
  { key: "badge", name: "Badges", icon: Medal },
  { key: "wallpaper", name: "Walls", icon: Picture },
] as const;
type Page = "Shop" | "My clothes" | "Planes & more";
type Product = Item | Collectible;
const productKey = (p: Product) => ("slot" in p ? outfitKey(p.id) : p.id);
const removable = ["none", "bare", "plain"];
const actionSlots = ["Moves", "Dances", "Trails"];

function Price({ amount }: { amount: number }) {
  return (
    <span className="price">
      <Coins aria-hidden />
      {amount}
      <span className="sr-only"> coins</span>
    </span>
  );
}

function Motion({
  outfit,
  slot,
  move,
  setMove,
}: {
  outfit: Outfit;
  slot: Slot;
  move: string;
  setMove: (m: string) => void;
}) {
  const special = actionSlots.includes(slot);
  const action = slot === "Trails" ? TRAIL_DEMO : outfit[slot];
  const MoveIcon = moveIcons[outfit.Moves];
  function toggle(id: string) {
    setMove(move === id ? "" : id);
  }
  return (
    <div className="poses" role="group" aria-label="Preview a move">
      <button aria-pressed={!move} onClick={() => setMove("")}>
        <PersonStanding />
        Stand
      </button>
      {special ? (
        <button
          disabled={slot === "Trails" && outfit.Trails === "plain"}
          aria-pressed={move === action}
          onClick={() => toggle(action)}
        >
          <Play />
          {slot === "Trails" ? "Try trail" : "Play " + byId[action].name}
        </button>
      ) : (
        <>
          <button aria-pressed={move === outfit.Moves} onClick={() => toggle(outfit.Moves)}>
            <MoveIcon />
            {byId[outfit.Moves].name}
          </button>
          <button aria-pressed={move === outfit.Dances} onClick={() => toggle(outfit.Dances)}>
            <Music2 />
            Dance
          </button>
        </>
      )}
    </div>
  );
}

function ProductArt({
  item,
  outfit,
  large = false,
}: {
  item: Product;
  outfit: Outfit;
  large?: boolean;
}) {
  if ("category" in item) return <ProductVisual item={item} size={large ? "xl" : "sm"} />;
  if (removable.includes(item.id) && !large) return <CircleSlash className="remove-icon" />;
  return (
    <Actor
      outfit={{ ...outfit, [item.slot]: item.id }}
      cropped={large && !actionSlots.includes(item.slot) ? undefined : item.slot}
      calm
    />
  );
}

export function VillageShop({ childId, onClose }: { childId: string; onClose: () => void }) {
  useChildProgressUpdates();
  const { reduce } = useVillageSettings();
  const [page, setPage] = useState<Page>("Shop");
  const [slot, setSlot] = useState<Slot>("Tops");
  const [group, setGroup] = useState<(typeof more)[number]["key"]>("airplane_design");
  const [choice, choose] = useState("");
  const [move, setMove] = useState("");
  const [confirm, setConfirm] = useState(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const actionButton = useRef<HTMLButtonElement>(null);
  const doneButton = useRef<HTMLButtonElement>(null);
  const stop = useCallback(() => setMove(""), []);
  const outfit = getOutfit(childId);
  const coins = childId ? getPaperPlanes() : 0;
  const closet = page === "My clothes";
  const collectibles = page === "Planes & more";
  function owned(i: Product) {
    return ("slot" in i && i.price === 0) || isOwned(childId, productKey(i));
  }
  const gift = earnedWings();
  const stock: Product[] = collectibles
    ? getCatalogByCategory(group)
    : catalog.filter((i) => i.slot === slot && (!closet || owned(i)));
  const item =
    stock.find((i) => i.id === choice) ?? stock.find((i) => i.id === outfit[slot]) ?? stock[0];
  const wearing = "slot" in item && outfit[slot] === item.id;
  const freeGift = item.id === FINAL_ITEM && gift && !owned(item);
  const price = freeGift || owned(item) ? 0 : item.price;
  const action = actionSlots.includes(slot);
  const off = removable.includes(item.id);
  const selected = action || off ? "Selected" : "Wearing";
  const preview = useMemo(
    () => ("slot" in item ? { ...outfit, [item.slot]: item.id } : outfit),
    [item, outfit],
  );
  const badge = "category" in item && item.category === "badge";
  const done = wearing || (collectibles && owned(item));
  const need = price - coins;

  function reset(id = "") {
    choose(id);
    stop();
    setError("");
  }
  async function apply(confirmedPrice: number) {
    if (pending || !childId || done || badge || confirmedPrice !== price) return;
    setPending(true);
    setError("");
    stop();
    try {
      if (!(await checkout(childId, productKey(item), confirmedPrice)))
        setError("Check your coins and try again.");
    } catch {
      setError("We couldn’t check your purchase. Try again.");
    } finally {
      setPending(false);
      setConfirm(false);
    }
  }

  return (
    <main className={"village-shop" + (reduce ? " calm" : "")}>
      <div className="shop-wrap">
        <header className="shop-header">
          <button className="back" onClick={onClose} disabled={pending}>
            <ArrowLeft />
            Village
          </button>
          <h1>
            <Store aria-hidden />
            Shop
          </h1>
          <div className="wallet" aria-live="polite">
            <Price amount={coins} />
          </div>
        </header>
        <div className="shop-body">
          <section
            className="fitting"
            aria-label="Fitting room"
            style={{ backgroundImage: "url(" + room + ")" }}
          >
            <div className="fitting-label" role="status">
              {collectibles || off ? null : (
                <>
                  {wearing ? selected : action ? "Preview" : "Trying on"}
                  <span>·</span>
                </>
              )}
              {item.name}
            </div>
            {"category" in item ? (
              <>
                <div className="showcase">
                  <ProductArt item={item} outfit={outfit} large />
                </div>
                <p className="detail">{item.unlockCondition || item.description}</p>
              </>
            ) : (
              <>
                <Actor outfit={preview} calm={reduce} move={move} onRest={stop} />
                <Motion slot={slot} outfit={preview} move={move} setMove={setMove} />
              </>
            )}
          </section>
          <section aria-label="Shop items" className="shelves" aria-busy={pending} inert={pending}>
            <div role="group" aria-label="Collections" className="collections">
              {(["Shop", "My clothes", "Planes & more"] as const).map((name, i) => {
                const Icon = [ShoppingBag, Shirt, Send][i];
                return (
                  <button
                    key={name}
                    onClick={() => {
                      setPage(name);
                      reset();
                    }}
                    aria-pressed={name === page}
                  >
                    <Icon />
                    {name}
                  </button>
                );
              })}
            </div>
            <div
              role="group"
              aria-label="Categories"
              className={"categories" + (collectibles ? " more" : "")}
            >
              {collectibles
                ? more.map(({ key, name, icon: Icon }) => (
                    <button
                      key={key}
                      aria-pressed={group === key}
                      onClick={() => {
                        setGroup(key);
                        reset();
                      }}
                    >
                      <Icon />
                      {name}
                    </button>
                  ))
                : categories.map((k) => {
                    const Icon = icons[k];
                    return (
                      <button
                        key={k}
                        aria-pressed={slot === k}
                        onClick={() => {
                          setSlot(k);
                          reset();
                        }}
                      >
                        <Icon />
                        {k}
                      </button>
                    );
                  })}
            </div>
            <div
              className="catalog"
              key={page + (collectibles ? group : slot)}
              role="group"
              aria-label={collectibles ? "Collectibles" : slot + " to try"}
            >
              {stock.map((product, index) => {
                const current = "slot" in product && outfit[slot] === product.id;
                const earned = "category" in product && product.category === "badge";
                const selectedLabel =
                  actionSlots.includes(slot) || removable.includes(product.id)
                    ? "Selected"
                    : "Wearing";
                const color =
                  "color" in product
                    ? product.color + "22"
                    : ["#f3edff", "#e3f4ff", "#fff3d5", "#e1f5e8", "#ffebed"][index % 5];
                return (
                  <button
                    key={product.id}
                    className="product"
                    aria-pressed={product.id === item.id}
                    onClick={() => reset(product.id)}
                  >
                    <span className="swatch" style={{ backgroundColor: color }}>
                      <ProductArt item={product} outfit={outfit} />
                    </span>
                    <strong>{product.name}</strong>
                    {current ? (
                      <small className="on">
                        <Check />
                        {selectedLabel}
                      </small>
                    ) : owned(product) ? (
                      <small className="owned">Owned</small>
                    ) : earned ? (
                      <small>Earn in stories</small>
                    ) : product.id === FINAL_ITEM && gift ? (
                      <small>Free gift</small>
                    ) : (
                      <Price amount={product.price} />
                    )}
                  </button>
                );
              })}
            </div>
            <div className="actions">
              {error || !childId ? (
                <p role="alert">{error || "Choose a child to save items."}</p>
              ) : item.id === FINAL_ITEM && !owned(item) && !gift ? (
                <p>Or earn these wings by finishing every story.</p>
              ) : null}
              <button ref={doneButton} disabled={pending} className="done" onClick={onClose}>
                Done
              </button>
              {done || badge ? (
                <span role="status" className="saved">
                  {done ? (
                    <>
                      <Check />
                      {wearing ? (off ? item.name : selected + " " + item.name) : "Owned"}
                    </>
                  ) : (
                    <>
                      <Medal />
                      Earn in stories
                    </>
                  )}
                </span>
              ) : (
                <button
                  ref={actionButton}
                  className="buy"
                  disabled={!childId || need > 0 || pending}
                  onClick={() => {
                    stop();
                    if (price > 0) setConfirm(true);
                    else void apply(0);
                  }}
                >
                  {pending ? (
                    "Saving…"
                  ) : need > 0 ? (
                    <>
                      Need {need} more <Coins />
                      <span className="sr-only">coins</span>
                    </>
                  ) : freeGift ? (
                    "Collect wings"
                  ) : price === 0 ? (
                    <>
                      <Check />
                      {off ? "Take off" : action ? "Select" : "Wear"}
                    </>
                  ) : (
                    <>
                      {collectibles ? "Buy" : action ? "Buy & use" : "Buy & wear"}{" "}
                      <Price amount={price} />
                    </>
                  )}
                </button>
              )}
            </div>
          </section>
        </div>
      </div>
      <Dialog
        open={confirm}
        onOpenChange={(value) => {
          if (!pending) setConfirm(value);
        }}
      >
        <DialogContent
          className="shop-confirm"
          onCloseAutoFocus={(e) => {
            e.preventDefault();
            (actionButton.current ?? doneButton.current)?.focus();
          }}
        >
          <div className="confirm-art">
            <ProductArt item={item} outfit={outfit} large />
          </div>
          <DialogTitle>Buy {item.name}?</DialogTitle>
          <DialogDescription>
            {price} coins · {Math.max(0, coins - price)} left
          </DialogDescription>
          <div className="confirm-actions">
            <button className="done" disabled={pending} onClick={() => setConfirm(false)}>
              Cancel
            </button>
            <button
              className="buy"
              disabled={pending || done || need > 0}
              onClick={() => void apply(price)}
            >
              {pending ? "Saving…" : "Buy"}
            </button>
          </div>
        </DialogContent>
      </Dialog>
    </main>
  );
}
