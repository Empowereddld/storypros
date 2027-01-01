import { useEffect, useRef, useState } from "react";
import {
  ArrowLeft,
  BookOpen,
  Coins,
  Gift,
  House,
  ChartNoAxesColumn,
  Map,
  Menu,
  MessageCircle,
  SlidersHorizontal,
  Sparkles,
  UserRound,
  Volume2,
  VolumeX,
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
import { GrownUpsButton } from "./GrownUpsButton";
import { SpeakButton, useLongPressSpeak } from "./SpeakButton";
import { RoomLoading } from "./village/RoomLoading";
import { setPortalHint, showPortalHint } from "./village/firstVisit";
import { useWarmRooms } from "./village/roomArt";
import { useRoomEntrance } from "./village/useRoomEntrance";
import { StoryVillage, type Place } from "./village/StoryVillage";
import { ReadingDashboard } from "./village/ReadingDashboard";
import { getOutfit } from "@/services/shop";
import { CharacterCreator } from "./village/character/Creator";
import { CharacterModel } from "./village/character/CharacterModel";
import { saveCharacter, useCharacter, useDressedCharacter } from "./village/character/profile";
import { useChildProgressUpdates, useVillageSettings } from "./village/useVillageSettings";
import { VillageOptions } from "./village/VillageOptions";
import "./village/Village.css";

const links = {
  Village: [House, "#8056d4"],
  "Story Portal": [BookOpen, "#227cbe"],
  "My Avatar": [UserRound, "#824bc9"],
  Rewards: [Gift, "#bd791d"],
  "My Progress": [ChartNoAxesColumn, "#6b43be"],
} as const;
type LinkName = keyof typeof links;
type Panel = "Menu" | "Settings" | "My Avatar" | "Community" | "Take Flight" | "My Room";
const dock: LinkName[] = ["My Avatar", "Rewards", "My Progress"];
const villageLinks: LinkName[] = ["Village", "Story Portal", ...dock];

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
  const character = useCharacter(childId);
  const dressed = useDressedCharacter(childId);
  const [editorFor, setEditorFor] = useState<string | null>(null);
  const create = !!childId && ((!dashboard && !character) || editorFor === childId);
  useWarmRooms(childId, !create);
  const firstName = childName.trim().split(/\s+/)[0] || "Story Pro";
  const [panel, setPanel] = useState<Panel | null>(null);
  const opener = useRef<HTMLElement | null>(null);
  const settings = useVillageSettings();
  const { sound, reduce, toggleSound } = settings;
  const title = useRef<HTMLHeadingElement>(null);

  useChildProgressUpdates();
  const coins = getPaperPlanes();

  useEffect(() => {
    setPanel(null);
    window.scrollTo(0, 0);
  }, [dashboard, childId, create]);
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
      case "My Progress":
        setPanel(null);
        onNavigate("dashboard");
        break;
      case "Story Portal":
        setPanel(null);
        onNavigate("library");
        break;
      case "Shop":
        setPanel(null);
        onNavigate("shop");
        break;
      case "Rewards":
        onNavigate("achievements");
        break;
      default:
        show(name);
    }
  }
  if (create)
    return (
      <VillageFrame key={"create-" + childId} title={title} dashboard>
        {() => (
          <CharacterCreator
            key={childId}
            childId={childId}
            name={firstName}
            initial={character}
            sound={sound}
            reduce={reduce}
            onSave={(look) => {
              if (!character) setPortalHint(childId, true);
              saveCharacter(childId, look);
              setEditorFor(null);
            }}
            onExit={() => {
              setEditorFor(null);
              if (!character) onNavigate("settings");
            }}
          />
        )}
      </VillageFrame>
    );
  const guide = !dashboard && showPortalHint(childId);
  const current = dashboard ? "My Progress" : "Village";
  const grown = <GrownUpsButton village onEnter={() => onNavigate("settings")} />;
  const item = (name: LinkName) => (
    <NavButton key={name} name={name} active={name === current} onOpen={() => open(name)} />
  );
  const nav = <nav aria-label="Places">{villageLinks.map(item)}</nav>;

  const renderVillage = (onPaint: () => void) => (
    <div
      className={
        "story-village " + (dashboard ? "onDashboard" : "onHome") + (reduce ? " reduced" : "")
      }
    >
      <div className="frame">
        <div
          className={dashboard ? "app tracker" : "app home"}
          data-find-portal={guide || undefined}
        >
          <aside>
            <button className="logo" onClick={() => open("Village")} aria-label="Story Pros home">
              <img src={logo} alt="Story Pros" />
            </button>
            {nav}
            <div className="skyline">
              <FlightPath />
            </div>
            {grown}
          </aside>
          <main>
            <header className="header">
              <button className="openmenu icon" aria-label="Menu" onClick={() => show("Menu")}>
                <Menu />
              </button>
              <div className="village-heading">
                <h1
                  ref={title}
                  tabIndex={-1}
                  aria-label={dashboard ? "My Progress" : "Hi, " + firstName + "!"}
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
                      My Progress
                    </>
                  ) : (
                    <>
                      <span>Hi, {firstName}!</span>
                      <Sparkles aria-hidden />
                    </>
                  )}
                </h1>
                {guide && (
                  <div className="portal-hint">
                    <SpeakButton text="Tap Story Portal." label="Hear where to go" size="sm" />
                    <span>Tap Story Portal</span>
                  </div>
                )}
              </div>
              <div className="tools">
                <button
                  className="money"
                  aria-label={coins + " coins, open shop"}
                  onClick={() => open("Shop")}
                >
                  <Coins />
                  {coins}
                </button>
                {!guide && (
                  <button
                    className="icon"
                    aria-label="Sound effects"
                    title="Sound effects"
                    aria-pressed={sound}
                    onClick={() => toggleSound(!sound)}
                  >
                    {sound ? <Volume2 /> : <VolumeX />}
                  </button>
                )}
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
                  outfit={getOutfit(childId)}
                  look={dressed}
                  onPaint={onPaint}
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
                <VillageOptions {...settings} />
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
                    {dressed && (
                      <div
                        role="img"
                        aria-label="Your Village avatar"
                        className="mx-auto h-52 w-40"
                      >
                        <CharacterModel look={dressed} reduce={reduce} moment="welcome" />
                      </div>
                    )}
                    <DialogDescription className="text-center text-lg font-bold">
                      {firstName}
                    </DialogDescription>
                    <button
                      type="button"
                      className="min-h-12 rounded-full bg-[#f2ebff] px-6 font-bold text-[#532085]"
                      onClick={() => {
                        setPanel(null);
                        setEditorFor(childId);
                      }}
                    >
                      {character ? "Change my look" : "Create my character"}
                    </button>
                    <button
                      type="button"
                      className="min-h-12 rounded-full bg-[#ffe395] px-6 font-bold text-[#342254]"
                      onClick={() => open("Shop")}
                    >
                      Visit Shop
                    </button>
                  </>
                ) : (
                  <DialogDescription className="py-2 text-base text-[#52366b]">
                    Coming soon to Story Village.
                  </DialogDescription>
                )}
                <DialogClose className="min-h-12 rounded-full bg-[#6735c8] px-6 font-bold text-white">
                  {dashboard ? "Back to My Progress" : "Back to Village"}
                </DialogClose>
              </>
            )}
          </DialogContent>
        )}
      </Dialog>
    </div>
  );
  return (
    <VillageFrame key={dashboard ? "progress" : childId} dashboard={dashboard} title={title}>
      {renderVillage}
    </VillageFrame>
  );
}

function VillageFrame({
  dashboard,
  title,
  children,
}: {
  title: React.RefObject<HTMLHeadingElement | null>;
  dashboard: boolean;
  children: (onPaint: () => void) => React.ReactNode;
}) {
  const { root, onPaint, ready } = useRoomEntrance<HTMLDivElement>(!dashboard);
  useEffect(() => {
    if (!ready) return;
    const heading = title.current ?? root.current?.querySelector<HTMLElement>(".sp-creator h1");
    heading?.focus({ preventScroll: true });
  }, [ready, root, title]);
  return (
    <>
      {!ready && <RoomLoading />}
      <div ref={root} data-village-frame="" inert={!ready} className="contents">
        {children(onPaint)}
      </div>
    </>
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
