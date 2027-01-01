import { starterShirt } from "../village/character/shirts";
import type { CharacterLook } from "../village/character/profile";
import { useCallback, useLayoutEffect, useMemo, useRef, useState } from "react";
import {
  ArrowLeft,
  Check,
  CircleSlash,
  Coins,
  Crown,
  Footprints,
  ChevronLeft,
  ChevronRight,
  Undo2,
  Headphones,
  Image as Picture,
  Medal,
  type LucideIcon,
  PersonStanding,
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
  catalog,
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
import { useCharacter } from "../village/character/profile";
import { RoomLoading } from "../village/RoomLoading";
import { useRoomEntrance } from "../village/useRoomEntrance";
import { Actor } from "./Actor";
import { ProductVisual } from "./ProductVisual";
import room from "./shop.webp";
import "./Shop.css";

// Present a single Actions shelf while preserving both saved movement slots.
const sections: { name: string; icon: LucideIcon; slots: Slot[] }[] = [
  { name: "Clothes", icon: Shirt, slots: ["Tops"] },
  { name: "Shoes", icon: Footprints, slots: ["Shoes"] },
  { name: "Hats", icon: Crown, slots: ["Hats"] },
  { name: "Extras", icon: Headphones, slots: ["Extras"] },
  { name: "Actions", icon: PersonStanding, slots: ["Moves", "Dances"] },
  { name: "Trails", icon: Sparkles, slots: ["Trails"] },
];
const PAGE_SIZE = 6;
const more = [
  { key: "airplane_design", name: "Planes", icon: Send },
  { key: "badge", name: "Badges", icon: Medal },
  { key: "wallpaper", name: "Walls", icon: Picture },
] as const;
type Page = "Shop" | "My clothes" | "Planes";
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

function ProductArt({
  item,
  look,
  outfit,
  large = false,
}: {
  item: Product;
  look?: CharacterLook;
  outfit: Outfit;
  large?: boolean;
}) {
  if ("category" in item) return <ProductVisual item={item} size={large ? "xl" : "sm"} />;
  if (removable.includes(item.id) && !large) return <CircleSlash className="remove-icon" />;
  return (
    <Actor
      look={look}
      outfit={{ ...outfit, [item.slot]: item.id }}
      cropped={large && !actionSlots.includes(item.slot) ? undefined : item.slot}
      calm
    />
  );
}

export function VillageShop({ childId, onClose }: { childId: string; onClose: () => void }) {
  useChildProgressUpdates();
  const { reduce } = useVillageSettings();
  const entrance = useRoomEntrance<HTMLElement>(true, room);
  const title = useRef<HTMLHeadingElement>(null);
  useLayoutEffect(() => {
    if (entrance.ready) title.current?.focus({ preventScroll: true });
  }, [entrance.ready]);
  const [page, setPage] = useState<Page>("Shop");
  const [section, setSection] = useState(sections[0]);
  const [sheet, setSheet] = useState(0);
  const [playback, replay] = useState(0);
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
  const character = useCharacter(childId);
  function productName(product: Product) {
    return product.id === "sun" && character
      ? (starterShirt(character.outfit)?.[1] ?? product.name)
      : product.name;
  }
  const coins = childId ? getPaperPlanes() : 0;
  const closet = page === "My clothes";
  const collectibles = page === "Planes";
  function owned(i: Product) {
    return ("slot" in i && i.price === 0) || isOwned(childId, productKey(i));
  }
  const gift = earnedWings();
  const stock: Product[] = collectibles
    ? getCatalogByCategory(group)
    : catalog.filter((i) => section.slots.includes(i.slot) && (!closet || owned(i)));
  const sheetCount = Math.max(1, Math.ceil(stock.length / PAGE_SIZE));
  const index = Math.min(sheet, sheetCount - 1);
  const visible = stock.slice(index * PAGE_SIZE, (index + 1) * PAGE_SIZE);

  // Browsing a new page never puts a paid item on the avatar.
  const item =
    visible.find((i) => i.id === choice) ??
    (collectibles ? visible[0] : stock.find((i) => "slot" in i && outfit[i.slot] === i.id));
  const wearing = item && "slot" in item && outfit[item.slot] === item.id;
  const freeGift = item?.id === FINAL_ITEM && gift && !owned(item);
  const price = !item || freeGift || owned(item) ? 0 : item.price;
  const action = item && "slot" in item && actionSlots.includes(item.slot);
  const off = item && removable.includes(item.id);
  const selected = action || off ? "In use" : "Wearing";
  const preview = useMemo(
    () => (item && "slot" in item ? { ...outfit, [item.slot]: item.id } : outfit),
    [item, outfit],
  );
  const badge = item && "category" in item && item.category === "badge";
  const done = !item || wearing || (collectibles && owned(item));
  const canUndo = !collectibles && !!choice && !done;
  const need = price - coins;

  function reset(nextSheet = 0) {
    setSheet(nextSheet);
    choose("");
    stop();
    setError("");
  }

  function tryOn(product: Product) {
    choose(product.id);
    setError("");
    if ("slot" in product && actionSlots.includes(product.slot) && product.id !== "plain") {
      setMove(product.slot === "Trails" ? TRAIL_DEMO : product.id);
      replay((count) => count + 1);
    } else stop();
  }

  async function apply(confirmedPrice: number) {
    if (pending || !childId || !item || done || badge || confirmedPrice !== price) return;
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

  const content = (
    <main
      ref={entrance.root}
      inert={!entrance.ready}
      className={"village-shop" + (reduce ? " calm" : "")}
    >
      <div className="shop-wrap">
        <header className="shop-header">
          <button className="back" onClick={onClose} disabled={pending}>
            <ArrowLeft />
            Village
          </button>
          <h1 ref={title} tabIndex={-1} className="outline-none">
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
            <span role="status" className="sr-only">
              {item && productName(item)}
              {canUndo ? ", no coins spent" : ""}
            </span>
            {item && "category" in item ? (
              <>
                <div className="fitting-label">{item.name}</div>
                <div className="showcase">
                  <ProductArt look={character} item={item} outfit={outfit} large />
                </div>
                <p className="detail">{item.unlockCondition || item.description}</p>
              </>
            ) : (
              <>
                <Actor
                  onPaint={entrance.onPaint}
                  playback={playback}
                  look={character}
                  outfit={preview}
                  calm={reduce}
                  move={move}
                  onRest={stop}
                  stage
                />
              </>
            )}
          </section>
          <section aria-label="Shop items" className="shelves" aria-busy={pending} inert={pending}>
            <div role="group" aria-label="Collections" className="collections">
              {(["Shop", "My clothes", "Planes"] as const).map((name, i) => {
                const Icon = [ShoppingBag, Shirt, Send][i];
                return (
                  <button
                    key={name}
                    onClick={() => {
                      setPage(name);
                      setGroup("airplane_design");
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
                : sections.map((shelf) => {
                    const Icon = shelf.icon;
                    return (
                      <button
                        key={shelf.name}
                        aria-pressed={section === shelf}
                        onClick={() => {
                          setSection(shelf);
                          reset();
                        }}
                      >
                        <Icon />
                        {shelf.name}
                      </button>
                    );
                  })}
            </div>
            <div
              className="catalog"
              key={page + (collectibles ? group : section.name) + index}
              role="group"
              aria-label={collectibles ? "Collectibles" : section.name + " to try"}
            >
              {visible.map((product, position) => {
                const current =
                  "slot" in product &&
                  outfit[product.slot] === product.id &&
                  preview[product.slot] === product.id;
                const earned = "category" in product && product.category === "badge";
                const selectedLabel =
                  "slot" in product &&
                  (actionSlots.includes(product.slot) || removable.includes(product.id))
                    ? "In use"
                    : "Wearing";
                const color =
                  "color" in product
                    ? product.color + "22"
                    : ["#f3edff", "#e3f4ff", "#fff3d5", "#e1f5e8", "#ffebed"][position % 5];
                return (
                  <button
                    key={product.id}
                    className="product"
                    aria-pressed={product.id === item?.id}
                    onClick={() => tryOn(product)}
                  >
                    <span className="swatch" style={{ backgroundColor: color }}>
                      <ProductArt look={character} item={product} outfit={outfit} />
                    </span>
                    <strong>{productName(product)}</strong>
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
            {sheetCount > 1 && (
              <nav className="sheet-controls" aria-label="Shop pages">
                <button
                  type="button"
                  aria-label="Previous items"
                  onClick={() => reset((index + sheetCount - 1) % sheetCount)}
                >
                  <ChevronLeft aria-hidden />
                </button>
                <span aria-live="polite" aria-atomic="true">
                  {index + 1} of {sheetCount}
                </span>
                <button
                  type="button"
                  aria-label="Next items"
                  onClick={() => reset((index + 1) % sheetCount)}
                >
                  <ChevronRight aria-hidden />
                </button>
              </nav>
            )}
            <div className="actions">
              {error || !childId ? (
                <p role="alert">{error || "Choose a child to save items."}</p>
              ) : item?.id === FINAL_ITEM && !owned(item) && !gift ? (
                <p>Or earn these wings by finishing every story.</p>
              ) : null}
              <button
                ref={doneButton}
                disabled={pending}
                className="done"
                onClick={canUndo ? () => reset(index) : onClose}
              >
                {canUndo ? (
                  <>
                    <Undo2 aria-hidden /> Undo
                  </>
                ) : (
                  "Done"
                )}
              </button>
              {done || badge ? (
                <span role="status" className="saved">
                  {done ? (
                    <>
                      <Check />
                      {!item ? "My outfit" : wearing ? (off ? item.name : selected) : "Owned"}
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
                  className={price > 0 ? "buy" : "buy use"}
                  aria-haspopup={price > 0 ? "dialog" : undefined}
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
                      {off ? "Take off" : action ? "Use" : "Wear"}
                    </>
                  ) : (
                    <>
                      Buy
                      <Price amount={price} />
                    </>
                  )}
                </button>
              )}
            </div>
          </section>
        </div>
      </div>
      {item && (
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
              <ProductArt look={character} item={item} outfit={outfit} large />
            </div>
            <DialogTitle>Buy {item.name}?</DialogTitle>
            <DialogDescription>
              <Price amount={coins} />
              <ChevronRight aria-hidden />
              <span>{Math.max(0, coins - price)} left</span>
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
                {pending ? (
                  "Saving…"
                ) : (
                  <>
                    Buy <Price amount={price} />
                  </>
                )}
              </button>
            </div>
          </DialogContent>
        </Dialog>
      )}
    </main>
  );
  return (
    <>
      {!entrance.ready && <RoomLoading />}
      {content}
    </>
  );
}
