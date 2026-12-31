import { useRouter } from "@tanstack/react-router";
import { getOutfit } from "@/services/shop";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import {
  ArrowLeft,
  ChevronLeft,
  ChevronRight,
  Coins,
  SlidersHorizontal,
  Volume2,
  VolumeX,
} from "lucide-react";
import { Dialog, DialogTrigger, DialogTitle, DialogContent } from "@/components/ui/dialog";
import { useAuth } from "@/contexts/AuthContext";
import { getPaperPlanes } from "@/services/progress";
import { getStoryChoices, storyAction } from "@/services/continueStory";
import { useChildProgressUpdates, useVillageSettings } from "./village/useVillageSettings";
import { VillageOptions } from "./village/VillageOptions";
import { playSound, stopSound } from "./village/sound";
import { useDressedCharacter } from "./village/character/profile";
import { RoomLoading } from "./village/RoomLoading";
import { setPortalHint, showPortalHint } from "./village/firstVisit";
import { useRoomEntrance } from "./village/useRoomEntrance";
import { PortalAvatar, WALK_MS } from "./portal/PortalAvatar";
import { Gold, Rim } from "./portal/PortalArt";
import { StoryDoor } from "./portal/StoryDoor";
import { useStorySwipe } from "./portal/useStorySwipe";
import { hallImage } from "./village/roomArt";
import "./portal/Portal.css";

interface LibraryScreenProps {
  onBack: () => void;
  onStart: (id: string) => void;
}

export function LibraryScreen(props: LibraryScreenProps) {
  const { activeChild, children } = useAuth();
  const childId = activeChild?.id ?? children[0]?.id ?? "";
  return <StoryPortal {...props} key={childId} childId={childId} />;
}

function StoryPortal({ childId, onBack, onStart }: LibraryScreenProps & { childId: string }) {
  useChildProgressUpdates();
  const entrance = useRoomEntrance<HTMLElement>();
  const router = useRouter();
  const settings = useVillageSettings();
  const look = useDressedCharacter(childId);
  const { sound, toggleSound, reduce } = settings;
  const [ceiling, setCeiling] = useState(hallImage);
  useLayoutEffect(() => {
    const resize = () => setCeiling(hallImage());
    window.addEventListener("resize", resize);
    return () => window.removeEventListener("resize", resize);
  }, []);
  const [open, setOpen] = useState(false);
  const [entering, setEntering] = useState<string | null>(null);
  const [selection, select] = useState<{ id: string; step: number }>();
  const title = useRef<HTMLHeadingElement>(null);
  const stage = useRef<HTMLElement>(null);
  const restoreFocus = useRef(false);
  const { choices, current, fresh } = getStoryChoices(childId);
  const seenKey = "storypros_seen_door_" + childId;
  const [seen, setSeen] = useState(() => {
    try {
      return localStorage.getItem(seenKey);
    } catch {
      return null;
    }
  });
  const newest = fresh?.story.id !== seen ? fresh?.story.id : undefined;
  const coins = getPaperPlanes();
  const total = choices.length;
  const only = total <= 1;
  const ready = entrance.ready && !entering && !open;
  const selected = choices.find((item) => item.story.id === selection?.id) ?? current;
  const selectedId = selected?.story.id;
  useEffect(() => {
    if (!entrance.ready || !selectedId) return;
    if (showPortalHint(childId)) setPortalHint(childId, false);
    // Prepare the reader code only. Never start a reading session or touch a checkpoint here.
    void router
      .preloadRoute({ to: "/story/$storyId", params: { storyId: selectedId } })
      .catch(() => {});
  }, [entrance.ready, childId, router, selectedId]);
  const index = selected ? choices.indexOf(selected) : 0;
  const at = (delta: number) => choices[(((index + delta) % total) + total) % total];
  function turn(direction: number) {
    if (only || !ready) return;
    restoreFocus.current = !!document.activeElement?.classList.contains("turnDoor");
    const id = at(direction).story.id;
    select({ id, step: (selection?.step ?? 0) + direction });
    if (id === newest) {
      setSeen(id);
      try {
        localStorage.setItem(seenKey, id);
      } catch {
        /* Keep this visit's state. */
      }
    }
  }
  // Even a single door should ignore a drag rather than launch the story.
  const swipe = useStorySwipe(ready, reduce || only, turn);
  useLayoutEffect(() => {
    if (!entrance.ready) return;
    title.current?.focus({ preventScroll: true });
    window.scrollTo(0, 0);
  }, [entrance.ready]);
  useLayoutEffect(() => {
    if (restoreFocus.current) {
      stage.current?.querySelector<HTMLButtonElement>(".mainDoor")?.focus({ preventScroll: true });
      restoreFocus.current = false;
    }
  }, [selection]);

  // Use a timer independent of the canvas so a slow display never blocks reading.
  useEffect(() => {
    if (!entering) return;
    const timer = window.setTimeout(() => onStart(entering), reduce ? 0 : WALK_MS);
    return () => window.clearTimeout(timer);
  }, [entering, onStart, reduce]);
  useEffect(() => {
    function key(e: KeyboardEvent) {
      // Settings can close before its Escape event reaches the portal.
      if (e.defaultPrevented || open || e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return;
      if (e.key === "Escape") {
        if (!entering) {
          onBack();
          return;
        }
        stopSound();
        setEntering(null);
      } else if (!only && (e.key === "ArrowRight" || e.key === "ArrowLeft")) {
        e.preventDefault();
        if (!e.repeat) turn(e.key === "ArrowRight" ? 1 : -1);
      }
    }
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  });
  function start(id: string) {
    if (!ready) return;
    if (sound) playSound("portal", reduce ? 0 : 0.49);
    if (reduce) onStart(id);
    else setEntering(id);
  }
  const content = (
    <main
      ref={entrance.root}
      inert={!entrance.ready}
      className={"story-portal" + (reduce ? " calm" : "")}
    >
      <Gold />
      <Rim />
      <header className="bar">
        <button
          className="lightbtn"
          aria-label="Back to Village"
          onClick={() => {
            stopSound();
            onBack();
          }}
        >
          <ArrowLeft />
          <span>Village</span>
        </button>
        <h1 ref={title} tabIndex={-1}>
          Story Portal
        </h1>
        <div className="tools">
          <div className="wallet">
            <Coins aria-hidden />
            {coins}
            <span className="sr-only"> coins</span>
          </div>
          <button
            className="round"
            aria-label="Sound effects"
            aria-pressed={sound}
            onClick={() => toggleSound(!sound)}
          >
            {sound ? <Volume2 /> : <VolumeX />}
          </button>
          <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild>
              <button className="round" aria-label="Settings" disabled={!!entering}>
                <SlidersHorizontal />
              </button>
            </DialogTrigger>
            <DialogContent className="max-h-[86dvh] w-[92vw] max-w-sm overflow-auto rounded-[26px] border-0 bg-white p-6 text-[#372059] sm:rounded-[26px] [&>button:last-child]:grid [&>button:last-child]:size-11 [&>button:last-child]:place-items-center [&>button:last-child]:rounded-full [&>button:last-child]:bg-[#f1e9ff]">
              <DialogTitle className="pr-10 text-2xl font-extrabold">Settings</DialogTitle>
              <VillageOptions {...settings} />
            </DialogContent>
          </Dialog>
        </div>
      </header>
      <div className="stage">
        <section
          className={"hall" + (entering ? " walking" : "")}
          aria-label="Choose a story"
          aria-roledescription={only ? undefined : "carousel"}
          aria-busy={!!entering}
          ref={stage}
          {...swipe}
        >
          <img
            className="ceiling"
            alt=""
            draggable="false"
            src={ceiling}
            key={ceiling}
            onError={(event) => {
              event.currentTarget.hidden = true;
            }}
            data-room-art=""
            fetchPriority="high"
          />
          {!only && (
            <button
              className="change prev"
              aria-label={"Previous story, " + at(-1).story.title}
              onClick={() => turn(-1)}
            >
              <ChevronLeft />
            </button>
          )}
          {selected &&
            (only ? [0] : [-2, -1, 0, 1, 2]).map((offset) => {
              const choice = at(offset);
              return (
                <StoryDoor
                  key={(selection?.step ?? 0) + offset}
                  only={only}
                  offset={offset}
                  choice={choice}
                  fresh={choice.story.id === newest}
                  onChoose={() => (offset ? turn(offset) : start(choice.story.id))}
                />
              );
            })}
          {!only && (
            <button
              className="change next"
              aria-label={"Next story, " + at(1).story.title}
              onClick={() => turn(1)}
            >
              <ChevronRight />
              {at(1).story.id === newest && <span className="tagNew">New</span>}
            </button>
          )}
          {!only && (
            <div className="dots" aria-hidden>
              {choices.map(({ story }) => (
                <i
                  key={story.id}
                  className={
                    story.id === selected?.story.id
                      ? "here"
                      : story.id === newest
                        ? "justAdded"
                        : ""
                  }
                />
              ))}
            </div>
          )}
          {selected && (
            <span className="sr-only" aria-live="polite" aria-atomic>
              {selected.story.title +
                ". " +
                (only ? "" : index + 1 + " of " + total + ". ") +
                storyAction(selected.status) +
                ". " +
                (newest ? "New story available." : "")}
            </span>
          )}
          <PortalAvatar
            onPaint={entrance.onPaint}
            look={look}
            outfit={getOutfit(childId)}
            walking={!!entering && !reduce}
          />
        </section>
      </div>
    </main>
  );
  return (
    <>
      <RoomLoading reduce={reduce} ready={entrance.ready} onComplete={entrance.onFlightComplete} />
      {content}
    </>
  );
}
