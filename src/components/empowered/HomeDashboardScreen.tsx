import { useEffect, useRef, useState } from "react";
import {
  ArrowLeft,
  Armchair,
  BookOpen,
  Coins,
  Gift,
  House,
  LayoutDashboard,
  Map,
  Menu,
  MessageCircle,
  Send,
  SlidersHorizontal,
  Sparkles,
  Store,
  UserRound,
  Volume2,
  VolumeX,
  Wind,
} from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import { getPaperPlanes } from "@/services/progress";
import logo from "@/assets/story-pros-logo.png";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@/components/ui/dialog";
import { Switch } from "@/components/ui/switch";
import { GrownUpsButton } from "./GrownUpsButton";
import { useLongPressSpeak } from "./SpeakButton";
import { useMedia } from "./village/useMedia";
import { StoryVillage, type Place } from "./village/StoryVillage";
import { ReadingDashboard } from "./village/ReadingDashboard";
import { drawAvatar } from "./village/avatar";
import { stopSound } from "./village/sound";
import "./village/Village.css";

const links = {
  Village: [House, "#8056d4"],
  "Story Portal": [BookOpen, "#227cbe"],
  "Take Flight": [Send, "#008670"],
  "My Avatar": [UserRound, "#824bc9"],
  "My Room": [Armchair, "#d85148"],
  Shop: [Store, "#dd6939"],
  Rewards: [Gift, "#bd791d"],
  Dashboard: [LayoutDashboard, "#6b43be"],
} as const;
type LinkName = keyof typeof links;
type Panel = "Menu" | "Settings" | "My Avatar" | "Community" | "Take Flight" | "My Room";
const dock: LinkName[] = ["My Avatar", "Rewards", "Dashboard"];
const villageLinks: LinkName[] = ["Village", "Story Portal", ...dock];
const dashboardLinks = Object.keys(links) as LinkName[];

function NavButton({
  name,
  active,
  onOpen,
}: {
  name: LinkName;
  active: boolean;
  onOpen: () => void;
}) {
  const [Icon, color] = links[name];
  const { handlers, didSpeak } = useLongPressSpeak(name);
  return (
    <button
      {...handlers}
      aria-current={active ? "page" : undefined}
      onClick={(e) => {
        if (!e.detail || !didSpeak()) onOpen();
      }}
    >
      <Icon aria-hidden style={{ color: active ? "white" : color }} />
      {name}
    </button>
  );
}

function usePreference(key: string, fallback: boolean) {
  const [enabled, set] = useState(() => {
    try {
      return (window.localStorage.getItem(key) ?? String(fallback)) === "true";
    } catch {
      return fallback;
    }
  });
  function update(value: boolean) {
    set(value);
    try {
      window.localStorage.setItem(key, String(value));
    } catch {
      /* Keep the in-memory setting. */
    }
  }
  return [enabled, update] as const;
}

function AvatarPortrait() {
  const canvas = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const ctx = canvas.current?.getContext("2d");
    if (!ctx) return;
    ctx.setTransform(1, 0, 0, 1, 160, 404);
    ctx.clearRect(-160, -404, 320, 440);
    drawAvatar(ctx, 2, 0, 0, 0);
  }, []);
  return (
    <canvas
      aria-label="Your Village avatar"
      role="img"
      className="mx-auto w-40"
      ref={canvas}
      width={320}
      height={440}
    />
  );
}

interface HomeDashboardScreenProps {
  childName: string;
  dashboard: boolean;
  onNavigate: (
    destination:
      | "home"
      | "dashboard"
      | "library"
      | "map"
      | "achievements"
      | "shop"
      | "feedback"
      | "story"
      | "settings",
    storyId?: string,
  ) => void;
}
export function HomeDashboardScreen({
  childName,
  dashboard,
  onNavigate,
}: HomeDashboardScreenProps) {
  const { activeChild, children } = useAuth();
  const childId = activeChild?.id ?? children[0]?.id ?? "";
  const firstName = childName.trim().split(/\s+/)[0] || "Story Pro";
  const [panel, setPanel] = useState<Panel | null>(null);
  const opener = useRef<HTMLElement | null>(null);
  const [sound, setSound] = usePreference("storypros_village_sound", true);
  const [quietMotion, setQuietMotion] = usePreference("storypros_village_reduce_motion", false);
  const systemReduce = useMedia("(prefers-reduced-motion: reduce)");
  const reduce = systemReduce || quietMotion;
  const title = useRef<HTMLHeadingElement>(null);

  const [, refresh] = useState(0);
  useEffect(() => {
    const update = () => refresh((prior) => prior + 1);
    const events = [
      "progress-updated",
      "subscriptions-updated",
      "collectibles-updated",
      "coin-earned",
    ];
    for (const event of events) window.addEventListener("storypros:" + event, update);
    update();
    return () => {
      for (const event of events) window.removeEventListener("storypros:" + event, update);
    };
  }, []);
  const coins = getPaperPlanes();

  useEffect(() => {
    setPanel(null);
    title.current?.focus({ preventScroll: true });
    window.scrollTo(0, 0);
  }, [dashboard, childId]);
  function toggleSound(enabled: boolean) {
    if (!enabled) stopSound();
    setSound(enabled);
  }
  function show(which: Panel) {
    if (!panel) opener.current = document.activeElement as HTMLElement | null;
    setPanel(which);
  }
  function open(name: LinkName | Place) {
    switch (name) {
      case "Village":
        setPanel(null);
        onNavigate("home");
        break;
      case "Dashboard":
        setPanel(null);
        onNavigate("dashboard");
        break;
      case "Story Portal":
        onNavigate("library");
        break;
      case "Shop":
        onNavigate("shop");
        break;
      case "Rewards":
        onNavigate("achievements");
        break;
      default:
        show(name);
    }
  }
  const current = dashboard ? "Dashboard" : "Village";
  const grown = <GrownUpsButton village onEnter={() => onNavigate("settings")} />;
  const item = (name: LinkName) => (
    <NavButton key={name} name={name} active={name === current} onOpen={() => open(name)} />
  );
  const nav = (
    <nav aria-label="Places">{(dashboard ? dashboardLinks : villageLinks).map(item)}</nav>
  );

  return (
    <div
      className={
        "story-village " + (dashboard ? "onDashboard" : "onHome") + (reduce ? " reduced" : "")
      }
    >
      <div className="frame">
        <div className={dashboard ? "app" : "app home"}>
          <aside>
            <button className="logo" onClick={() => open("Village")} aria-label="Story Pros home">
              <img src={logo} alt="Story Pros" />
            </button>
            {nav}
            {!dashboard && (
              <div className="skyline">
                <FlightPath />
              </div>
            )}
            {grown}
          </aside>
          <main>
            <header className="header">
              <button className="openmenu icon" aria-label="Menu" onClick={() => show("Menu")}>
                <Menu />
              </button>
              <h1
                ref={title}
                tabIndex={-1}
                aria-label={dashboard ? "Dashboard" : "Hi, " + firstName + "!"}
              >
                {dashboard ? (
                  <>
                    <button
                      className="back icon"
                      aria-label="Back to Village"
                      onClick={() => open("Village")}
                    >
                      <ArrowLeft />
                    </button>
                    Dashboard
                  </>
                ) : (
                  <>
                    <span>Hi, {firstName}!</span>
                    <Sparkles aria-hidden />
                  </>
                )}
              </h1>
              <div className="tools">
                <button
                  className="money"
                  aria-label={coins + " coins, open shop"}
                  onClick={() => open("Shop")}
                >
                  <Coins />
                  {coins}
                </button>
                <button
                  className="icon"
                  aria-label="Sound effects"
                  title="Sound effects"
                  aria-pressed={sound}
                  onClick={() => toggleSound(!sound)}
                >
                  {sound ? <Volume2 /> : <VolumeX />}
                </button>
                <button
                  className="icon"
                  aria-label="Settings"
                  title="Settings"
                  onClick={() => show("Settings")}
                >
                  <SlidersHorizontal />
                </button>
              </div>
            </header>
            {dashboard ? (
              <ReadingDashboard
                key={childId}
                childId={childId}
                coins={coins}
                onNavigate={onNavigate}
              />
            ) : (
              <>
                <StoryVillage
                  key={childId}
                  onVisit={open}
                  sound={sound}
                  reduce={reduce}
                  paused={!!panel}
                />
                <div role="navigation" aria-label="Shortcuts" className="mobileDock">
                  {dock.map(item)}
                  {grown}
                </div>
              </>
            )}
          </main>
        </div>
      </div>
      <Dialog
        open={!!panel}
        onOpenChange={(value) => {
          if (!value) setPanel(null);
        }}
      >
        {panel && (
          <DialogContent
            className="max-h-[86dvh] w-[92vw] max-w-sm overflow-auto rounded-[26px] border-0 bg-white p-6 text-[#372059] sm:rounded-[26px] [&>button:last-child]:grid [&>button:last-child]:size-11 [&>button:last-child]:place-items-center [&>button:last-child]:rounded-full [&>button:last-child]:bg-[#f1e9ff]"
            onCloseAutoFocus={(e) => {
              if (opener.current?.isConnected) {
                e.preventDefault();
                opener.current.focus({ preventScroll: true });
              }
            }}
          >
            <DialogTitle className="pr-10 text-2xl font-extrabold">{panel}</DialogTitle>
            {panel === "Settings" ? (
              <>
                <label className="flex min-h-12 items-center gap-3 font-bold">
                  <Volume2 /> Sound effects
                  <Switch className="ml-auto" checked={sound} onCheckedChange={toggleSound} />
                </label>
                <label className="flex min-h-12 items-center gap-3 font-bold">
                  <Wind /> Reduce motion
                  <Switch
                    className="ml-auto"
                    checked={reduce}
                    disabled={systemReduce}
                    onCheckedChange={setQuietMotion}
                  />
                </label>
                <DialogDescription>
                  {systemReduce && "Your device has reduced motion on. "}You can still tap a speaker
                  to hear the words.
                </DialogDescription>
                <div className="flex flex-wrap gap-2 border-t pt-3">
                  <button
                    className="flex min-h-12 flex-1 items-center justify-center gap-2 rounded-full bg-[#f2ebff] font-bold"
                    onClick={() => onNavigate("map")}
                  >
                    <Map size={19} />
                    Map
                  </button>
                  <button
                    className="flex min-h-12 flex-1 items-center justify-center gap-2 rounded-full bg-[#f2ebff] font-bold"
                    onClick={() => onNavigate("feedback")}
                  >
                    <MessageCircle size={19} />
                    Feedback
                  </button>
                </div>
              </>
            ) : panel === "Menu" ? (
              <>
                <DialogDescription className="sr-only">Story Village shortcuts</DialogDescription>
                <div className="story-village village-menu">
                  {nav}
                  {grown}
                </div>
              </>
            ) : (
              <>
                {panel === "My Avatar" ? (
                  <>
                    <AvatarPortrait />
                    <DialogDescription className="text-center text-lg font-bold">
                      {firstName}
                    </DialogDescription>
                  </>
                ) : (
                  <DialogDescription className="py-2 text-base text-[#52366b]">
                    Coming soon to Story Village.
                  </DialogDescription>
                )}
                <DialogClose className="min-h-12 rounded-full bg-[#6735c8] px-6 font-bold text-white">
                  {dashboard ? "Back to Dashboard" : "Back to Village"}
                </DialogClose>
              </>
            )}
          </DialogContent>
        )}
      </Dialog>
    </div>
  );
}
function FlightPath() {
  return (
    <svg className="paperpath" viewBox="0 0 180 100" fill="none" aria-hidden="true">
      <path
        d="M-14 75 Q23 92 61 71 C103 47 63 27 52 49 C39 76 90 84 130 38"
        stroke="#c2a6ed"
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeDasharray="4 6"
      />
      <path d="M116 25 L164 6 L145 51 L135 33Z" fill="#ffca22" />
      <path d="M135 33 L164 6 L128 31 L130 42Z" fill="#fa9703" />
      <path d="M164 6 L135 33 L145 51Z" fill="#ffba0e" />
      <path d="M128 31 L130 42 L135 33 L164 6Z" fill="#ffc036" />
      <path d="M130 42 L135 33 L138 37Z" fill="#de8800" />
      <path
        d="M109 7L111 13L117 15L111 17L109 23L107 17L101 15L107 13Z M160 44L162 49L167 51L162 53L160 58L158 53L153 51L158 49Z"
        fill="#f9bc00"
      />
    </svg>
  );
}
