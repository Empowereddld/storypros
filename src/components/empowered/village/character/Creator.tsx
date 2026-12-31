import { shirts } from "./shirts";
import { useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowRight,
  BookOpen,
  Check,
  ChevronLeft,
  ChevronRight,
  Ear,
  Glasses,
  Heart,
  RotateCcw,
  RotateCw,
  Star as ShirtStar,
  WandSparkles,
} from "lucide-react";
import { GrownUpsButton } from "../../GrownUpsButton";
import { SpeakButton } from "../../SpeakButton";
import { playSound } from "../sound";
import { CharacterModel } from "./CharacterModel";
import { defaultLook, hairColours, skinTones, type CharacterLook } from "./profile";
import logo from "@/assets/story-pros-logo.png";
import hosts from "@/assets/dan-daria-thumbsup.webp";
import cheers from "@/assets/dan-daria-highfive.webp";
import daria from "@/assets/daria-pointing.webp";
import bright from "./bright.webp";
import gentle from "./gentle.webp";
import soft from "./soft.webp";
import sunny from "./sunny.webp";
import puffs from "./puffs.webp";
import long from "./long.webp";
import braids from "./braids.webp";
import side from "./side.webp";
import curls from "./curls.webp";
import bare from "./bare.webp";
import bun from "./bun.webp";
import ringlets from "./ringlets.webp";
import bob from "./bob.webp";
import locs from "./locs.webp";
import buzz from "./buzz.webp";
import fringe from "./fringe.webp";
import ponytail from "./ponytail.webp";
import cornrows from "./cornrows.webp";
import waves from "./waves.webp";
import fade from "./fade.webp";
import twists from "./twists.webp";
import highfade from "./highfade.webp";
import "./creator.css";

const skinNames = [
  "Fair rose",
  "Light beige",
  "Light olive",
  "Peach",
  "Warm tan",
  "Caramel",
  "Brown",
  "Deep brown",
];
const hairNames = ["Black", "Dark brown", "Chestnut", "Copper", "Golden blond", "Purple"];
const faces = [
  ["bright", "Bright", bright],
  ["gentle", "Gentle", gentle],
  ["soft", "Soft", soft],
  ["sunny", "Sunny", sunny],
] as const;
// Keep related silhouettes together in each row, without gender labels.
const hairstylePages = [
  [
    ["puffs", "Two puffs", puffs],
    ["long", "Long hair", long],
    ["braids", "Braids", braids],
    ["side", "Side part", side],
    ["curls", "Short curls", curls],
    ["bare", "No hair", bare],
  ],
  [
    ["bun", "Bun", bun],
    ["ringlets", "Big curls", ringlets],
    ["bob", "Bob with flower", bob],
    ["locs", "Locs", locs],
    ["buzz", "Buzz cut", buzz],
    ["fringe", "Tousled", fringe],
  ],
  [
    ["ponytail", "Ponytail", ponytail],
    ["cornrows", "Cornrows", cornrows],
    ["waves", "Long waves", waves],
    ["fade", "Fade", fade],
    ["twists", "Twists", twists],
    ["highfade", "High-top fade", highfade],
  ],
] as const satisfies readonly (readonly [CharacterLook["style"], string, string][])[];
const hairstyles = hairstylePages.flat();
function pageFor(style: CharacterLook["style"] | undefined) {
  return Math.max(
    0,
    hairstylePages.findIndex((page) => page.some(([id]) => id === style)),
  );
}
const extras = [
  ["glasses", "Glasses", Glasses],
  ["aids", "Hearing aids", Ear],
] as const;

const steps = [
  ["skin", "Choose a skin tone"],
  ["face", "Choose a face"],
  ["style", "Choose a hairstyle"],
  ["hair", "Choose a hair colour"],
  ["extras", "Want to add anything?"],
  ["outfit", "Choose a shirt"],
] as const;
type Step = (typeof steps)[number][0];
type Props = {
  name: string;
  initial?: CharacterLook;
  onSave: (look: CharacterLook) => void;
  onExit: () => void;
  reduce: boolean;
  sound: boolean;
};

function Star({
  x,
  y,
  c = "#ffbe25",
  size = 26,
}: {
  x: number;
  y: number;
  c?: string;
  size?: number | string;
}) {
  return (
    <svg
      aria-hidden="true"
      className="spark"
      viewBox="0 0 40 46"
      style={{ left: x + "%", top: y + "%", width: size }}
    >
      <path
        d="M18 2Q20 -2 22 2Q25 18 38 21Q42 23 38 25Q24 27 22 44Q20 48 18 44Q16 28 2 25Q-2 23 2 21Q16 18 18 2"
        fill={c}
      />
    </svg>
  );
}
function Sky({ starY = 36, stars = true }: { starY?: number; stars?: boolean }) {
  return (
    <div className="sky" aria-hidden="true">
      <svg className="backdrop" viewBox="0 0 1200 710" preserveAspectRatio="none">
        <g fill="white" opacity=".77">
          <path d="M0 80 Q77 72 90 139 Q155 113 170 164 Q210 150 248 192 H0Z" />
          <path d="M1200 65 Q1140 65 1112 115 Q1064 100 1043 148 Q981 115 944 174 H1200Z" />
          <path d="M0 477Q72 430 123 491 Q185 432 230 503 Q299 474 332 532H0Z" />
        </g>
        <path d="M0 503 Q112 480 292 561 T762 574 Q1100 453 1200 492 V710H0" fill="#e1d9ff" />
        <path
          d="M0 526 Q41 499 70 512 Q114 458 153 523Q204 503 229 551L208 588L0 566Z M1200 457 Q1168 427 1133 473Q1060 397 1028 499L1200 577Z"
          fill="#cec4ff"
        />
        <path d="M0 545Q155 532 390 602T934 563T1200 533V710H0" fill="#c2afff" />
        <path d="M0 608 Q350 523 742 616 T1200 583V710H0" fill="#ede7ff" />
        <path d="M0 675Q312 588 634 656 T1200 613V710H0" fill="#fff9ff" opacity=".85" />
      </svg>
      <svg viewBox="0 0 208 104" className="trail">
        <path
          d="M10 82 C65 74 69 1 97 30 C126 63 28 73 27 50 C26 32 83 73 161 26"
          stroke="#966bcc"
          fill="none"
          strokeWidth="2.4"
          strokeDasharray="6 6"
          strokeLinecap="round"
        />
        <path fill="#fdc728" d="M139 15L201 1 167 43 162 29 151 38 154 25Z" />
        <path d="M151 38 154 25 201 1 162 29Z" fill="#e48e05" />
        <path fill="#fff494" d="M139 15L201 1 154 25Z" />
      </svg>
      {stars && <>
        <Star x={92} y={starY} />
        <Star x={7} y={46} c="#a27bea" size={19} />
        <Star x={82} y={7} c="#a27bea" size={16} />
      </>}
    </div>
  );
}
function Stars() {
  return (
    <>
      <Star x={8} y={24} size={"9%"} />
      <Star x={86} y={20} size={"6%"} c="#a47aea" />
      <Star x={79} y={65} size={"9%"} />
      <Star x={11} y={62} size={"5%"} c="#bc98ff" />
    </>
  );
}

function Shirt({ colour, id }: { colour: string; id: CharacterLook["outfit"] }) {
  return (
    <svg viewBox="0 0 100 84" aria-hidden="true">
      <path
        fill={colour}
        d="M34 4Q50 18 66 4L83 10Q86 11 88 15L98 33L78 43L74 37V78Q50 82 26 78V37L22 43L2 33L12 14Q14 11 17 10Z"
      />
      {id === "ocean" ? (
        <path fill="#a1f1ce" d="M26 24h48v8H26zm0 18h48v8H26zm0 18h48v8H26z" />
      ) : id === "berry" ? (
        <Heart x="32" y="24" width="36" height="36" fill="#fff2c2" stroke="none" />
      ) : (
        <ShirtStar
          x="32"
          y="24"
          width="36"
          height="36"
          fill={id === "star" ? "#fffade" : "#ffdb55"}
          stroke="none"
        />
      )}
    </svg>
  );
}

function Choice({
  label,
  chosen,
  pick,
  children,
}: {
  label: string;
  chosen: boolean;
  pick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      className="cc-option"
      aria-label={label}
      aria-pressed={chosen}
      onClick={pick}
    >
      {children}
      {chosen && (
        <b aria-hidden="true">
          <Check />
        </b>
      )}
    </button>
  );
}

export function CharacterCreator({ name, initial, onSave, onExit, sound, reduce }: Props) {
  // Preview defaults are never treated as the child's choices.
  const [draft, setDraft] = useState<Partial<CharacterLook>>(initial ?? {});
  const [screen, setScreen] = useState<Step | "greet" | "ready">(initial ? "skin" : "greet");
  const [hairPage, setHairPage] = useState(() => pageFor(initial?.style));
  const heading = useRef<HTMLHeadingElement>(null);
  function browse(page: number) {
    setHairPage(page);
    // Move keyboard focus to the newly visible set when a paging control disappears.
    requestAnimationFrame(() => {
      heading.current
        ?.closest("section")
        ?.querySelector<HTMLElement>(".cc-option")
        ?.focus({ preventScroll: true });
    });
  }
  const [yaw, setYaw] = useState(0);
  const look = useMemo(() => ({ ...defaultLook, ...draft }), [draft]);
  const visible = steps.filter(([id]) => id !== "hair" || draft.style !== "bare");
  const index = visible.findIndex(([id]) => id === screen);
  const ready = screen === "ready";
  const intro = screen === "greet";
  const question = visible[index]?.[1];
  const extraHint =
    draft.aids || draft.glasses ? "Tap again to take them off." : "Tap a picture or tap Next.";
  const nextLabel = screen === "outfit" ? "Done" : "Next";
  const title = intro ? (name ? `Hi, ${name}!` : "Hi!") : ready ? "You did it!" : question;
  const narration = intro
    ? `${title} We’re Dan and Daria. Tap Create my character to start.`
    : ready
      ? initial
        ? "Your character is ready. Tap Save my look."
        : "You did it! Your character is ready. Let’s go to Story Village!"
      : screen === "style"
        ? "Tap a hairstyle to try it. Tap Next when you like your hair."
        : screen === "extras"
          ? `${question} ${extraHint} Tap Next when you’re ready.`
          : `${question}. Tap the one you like, then tap ${nextLabel}.`;
  const closeUp = screen !== "outfit" && screen !== "skin";
  const choiceName =
    screen === "style"
      ? hairstyles.find(([id]) => id === draft.style)?.[1]
      : screen === "hair" && draft.hair
        ? hairNames[hairColours.findIndex((c) => c === draft.hair)]
        : undefined;
  function change(choice: Partial<CharacterLook>) {
    setDraft((prev) => ({ ...prev, ...choice }));
    setYaw(0);
  }
  function go(step: typeof screen) {
    if (step === "style") setHairPage(pageFor(draft.style));
    setScreen(step);
    setYaw(0);
  }
  function back() {
    if (ready) go("outfit");
    else if (index > 0) go(visible[index - 1][0]);
    else if (initial) onExit();
    else go("greet");
  }
  function next() {
    go(visible[index + 1]?.[0] ?? "ready");
  }
  // Fetch the 3D character while the child reads the greeting, so the first
  // tap on a skin tone shows the character instead of an empty circle.
  useEffect(() => {
    void import("./stage.js").catch(() => {});
  }, []);
  useEffect(() => {
    heading.current?.focus({ preventScroll: true });
    window.scrollTo(0, 0);
  }, [screen]);
  const headingRow = (
    <div className="cc-heading">
      <h1 tabIndex={-1} ref={heading}>
        {title}
      </h1>
      <SpeakButton
        key={narration}
        tone="soft"
        text={narration}
        label="Listen to instructions"
        size="sm"
      />
    </div>
  );
  const backButton = (
    <button type="button" className="cc-circle" aria-label="Back" onClick={back}>
      <ChevronLeft aria-hidden />
    </button>
  );
  if (intro || ready) {
    return (
      <main className={`sp-creator cc-welcome${ready ? " cc-ready" : ""}`}>
        <Sky starY={ready ? 36 : 19} stars={!intro} />
        <header>
          {intro ? <GrownUpsButton village className="cc-grown" onEnter={onExit} /> : backButton}
          <img alt="Story Pros" src={logo} />
          {initial && (
            <button className="cc-cancel" type="button" onClick={onExit}>
              Cancel
            </button>
          )}
        </header>
        <div className="cc-body">
          <div className="cc-hosts">
            {ready && <Stars />}
            <img alt="Dan and Daria" src={ready ? cheers : hosts} />
          </div>
          <section className="cc-card">
            {headingRow}
            <p>{ready ? "Your character is ready!" : "We’re Dan and Daria."}</p>
            {ready && (
              <div className="cc-spot">
                <Stars />
                <CharacterModel look={look} reduce={reduce} moment="welcome" />
              </div>
            )}
            <button
              type="button"
              className="cc-primary"
              onClick={() => {
                if (intro) go("skin");
                else {
                  if (sound) playSound("door");
                  onSave(look);
                }
              }}
            >
              {ready ? <BookOpen aria-hidden /> : <WandSparkles aria-hidden />}
              {ready ? (initial ? "Save my look" : "Enter Story Village") : "Create my character"}
              <ChevronRight aria-hidden />
            </button>
            {ready && (
              <button type="button" className="cc-change" onClick={() => go("skin")}>
                Change my look
              </button>
            )}
          </section>
        </div>
      </main>
    );
  }
  return (
    <main className={`sp-creator cc-studio cc-${screen}`}>
      <Sky starY={13} />
      <header>
        {backButton}
        <div className="cc-steps">
          <strong>My character</strong>
          <span>
            {index + 1} of {visible.length}
          </span>
          <div aria-hidden="true">
            {visible.map(([id], i) => (
              <i key={id} className={i <= index ? "cc-filled" : ""} />
            ))}
          </div>
        </div>
        {initial ? (
          <button type="button" className="cc-cancel" onClick={onExit}>
            Cancel
          </button>
        ) : (
          <div />
        )}
      </header>
      <div className="cc-body">
        <div className="cc-preview">
          <div className="cc-halo">
            <Stars />
          </div>
          {/* Daria points the way until the first tap, then the child sees
              every choice, starting with skin tone, on their own character. */}
          {!draft.skin ? (
            <img className="cc-guide" src={daria} alt="Daria" />
          ) : (
            <>
              {!closeUp && <div className="cc-podium" />}
              <div className={closeUp ? "cc-portrait" : "cc-figure"}>
                <CharacterModel look={look} reduce={reduce} yaw={yaw} portrait={closeUp} />
              </div>
              <button
                type="button"
                className="cc-circle cc-turn"
                aria-label="Turn left"
                onClick={() => setYaw((a) => a - Math.PI / 4)}
              >
                <RotateCcw aria-hidden />
              </button>
              <button
                type="button"
                className="cc-circle cc-turn cc-right"
                aria-label="Turn right"
                onClick={() => setYaw((a) => a + Math.PI / 4)}
              >
                <RotateCw aria-hidden />
              </button>
              {choiceName && (
                <div className="cc-choice" role="status">
                  <Check aria-hidden />
                  {choiceName}
                </div>
              )}
            </>
          )}
        </div>
        <section className="cc-card">
          {headingRow}
          {screen === "extras" && <p>{extraHint}</p>}
          <div className="cc-options" role="group" aria-label={question}>
            {(screen === "skin" || screen === "hair") &&
              (screen === "skin" ? skinTones : hairColours).map((colour, i) => (
                <Choice
                  key={colour}
                  label={(screen === "skin" ? skinNames : hairNames)[i]}
                  chosen={draft[screen] === colour}
                  pick={() => change({ [screen]: colour })}
                >
                  <span className="cc-swatch" style={{ backgroundColor: colour }} />
                </Choice>
              ))}
            {(screen === "face" || screen === "style") &&
              (screen === "face" ? faces : hairstylePages[hairPage]).map(([id, label, art]) => (
                <Choice
                  key={id}
                  label={label}
                  chosen={draft[screen] === id}
                  pick={() => change({ [screen]: id })}
                >
                  <img alt="" src={art} />
                </Choice>
              ))}
            {screen === "extras" &&
              extras.map(([id, label, Icon]) => (
                <Choice
                  key={id}
                  label={label}
                  chosen={look[id]}
                  pick={() => change({ [id]: !look[id] })}
                >
                  <Icon aria-hidden />
                  {label}
                </Choice>
              ))}
            {screen === "outfit" &&
              shirts.map(([id, label, colour]) => (
                <Choice
                  key={id}
                  label={label}
                  chosen={draft.outfit === id}
                  pick={() => change({ outfit: id })}
                >
                  <Shirt id={id} colour={colour} />
                  {label}
                </Choice>
              ))}
          </div>
          {screen === "style" && (
            <div className="cc-browse" role="group" aria-label="Browse hairstyles">
              {hairPage > 0 && (
                <button
                  type="button"
                  key="previous"
                  className="cc-more"
                  onClick={() => browse(hairPage - 1)}
                >
                  <ChevronLeft aria-hidden /> Previous 6
                </button>
              )}
              {hairPage < hairstylePages.length - 1 && (
                <button
                  type="button"
                  key="more"
                  className="cc-more"
                  onClick={() => browse(hairPage + 1)}
                >
                  More styles <ChevronRight aria-hidden />
                </button>
              )}
              <span className="sr-only" role="status">
                Hairstyles, set {hairPage + 1} of {hairstylePages.length}
              </span>
            </div>
          )}
          <button
            type="button"
            className="cc-primary"
            disabled={screen !== "extras" && !draft[screen]}
            onClick={next}
          >
            {nextLabel}
            {screen === "outfit" ? <Check aria-hidden /> : <ArrowRight aria-hidden />}
          </button>
        </section>
      </div>
    </main>
  );
}
