import { useMemo, useState, useRef, useEffect, useLayoutEffect, type ReactNode } from "react";
import { StoryArt, liftCover } from "./StoryArt";
import { cn } from "@/lib/utils";
import { useAuth } from "@/contexts/AuthContext";
import { getAllStories } from "@/services/stories";
import { getCompletedStoryIds, getPaperPlanes } from "@/services/progress";
import { getCheckpoint } from "@/services/checkpoint";
import { canAccessStory, isPremium } from "@/services/subscription";
import { storyPercent } from "@/services/storySequence";
import { resolveStoryImage } from "@/services/storyImages";
import { MiniPlane, Star, StoryProsLogo, LockIcon, UserIcon } from "./StoryProsBrand";
import {
  AppBottomNav,
  BookCheckIcon,
  BookIcon,
  ChevronRightIcon,
  CurrencyBadge,
  PaperPlaneIcon,
} from "./StoryProsUi";

interface LibraryScreenProps {
  onNavigate: (destination: string, storyId?: string) => void;
}

type FilterTab = "all" | "available" | "inProgress" | "completed";

const TABS: { key: FilterTab; label: string }[] = [
  { key: "all", label: "All" },
  { key: "available", label: "Available" },
  { key: "inProgress", label: "In Progress" },
  { key: "completed", label: "Completed" },
];

interface CardStory {
  id: string;
  title: string;
  theme: string;
  level: number;
  image: string | null;
  num: number;
  isCompleted: boolean;
  inProgress: boolean;
  percent: number;
  locked: boolean;
}

// Session-only, scoped to the current child. No new persistent profile data.
let shelf: { child: string; filter: FilterTab; offset: number; focus?: string } | undefined;
export function LibraryScreen({ onNavigate }: LibraryScreenProps) {
  const { activeChild, children } = useAuth();
  const childId = activeChild?.id ?? children[0]?.id ?? "";
  const [filter, setFilter] = useState<FilterTab>(() =>
    shelf?.child === childId ? shelf.filter : "all",
  );
  const list = useRef<HTMLDivElement>(null);
  const [revision, refresh] = useState(0);
  useEffect(() => {
    const sync = () => refresh((n) => n + 1);
    window.addEventListener("storypros:progress-updated", sync);
    return () => window.removeEventListener("storypros:progress-updated", sync);
  }, []);
  useLayoutEffect(() => {
    const el = list.current;
    if (!el) return;
    if (shelf?.child === childId && filter === shelf.filter) {
      el.scrollTop = shelf.offset;
      if (shelf.focus)
        el.querySelector<HTMLElement>(`[data-cover="${shelf.focus}"]`)?.focus({
          preventScroll: true,
        });
    }
    return () => {
      shelf = {
        child: childId,
        filter,
        offset: el.scrollTop,
        focus: (document.activeElement as HTMLElement)?.dataset.cover,
      };
    };
  }, [childId, filter]);
  const planes = getPaperPlanes();

  const stories = useMemo<CardStory[]>(() => {
    const completed = new Set(getCompletedStoryIds());
    return getAllStories().map((story, index) => {
      const isCompleted = completed.has(story.id);
      const checkpoint = !isCompleted && childId ? getCheckpoint(childId, story.id) : null;
      const percent = checkpoint
        ? storyPercent(checkpoint.phaseIndex, checkpoint.step?.index, story.slides.length)
        : isCompleted
          ? 100
          : 0;

      return {
        id: story.id,
        title: story.title,
        theme: story.theme,
        level: story.level,
        image: resolveStoryImage(story.id, story.slides[0]?.image || "slide-01.webp"),
        num: index + 1,
        isCompleted,
        inProgress: !!checkpoint,
        percent,
        locked: childId ? !canAccessStory(childId, story.id) : false,
      };
    });
  }, [childId, revision]);

  const startedStory = stories.find(
    (story) => story.inProgress && !story.isCompleted && !story.locked,
  );
  const featured = startedStory;
  const paid = childId ? isPremium(childId) : false;

  const filtered = useMemo(() => {
    switch (filter) {
      case "available":
        return stories.filter((story) => !story.locked && !story.isCompleted && !story.inProgress);
      case "inProgress":
        return stories.filter((story) => story.inProgress && !story.isCompleted);
      case "completed":
        return stories.filter((story) => story.isCompleted);
      default:
        return stories;
    }
  }, [stories, filter]);

  const completedCount = stories.filter((story) => story.isCompleted).length;

  return (
    <div className="relative flex h-full flex-col overflow-hidden bg-background">
      <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden>
        <div className="absolute inset-0 bg-gradient-to-b from-white via-white to-accent/35" />
        <div className="absolute -right-20 top-32 h-44 w-56 rounded-full bg-accent/60 blur-3xl" />
        <div className="absolute -left-20 bottom-24 h-48 w-56 rounded-full bg-sky/40 blur-3xl" />
        <Star className="absolute left-8 top-24 h-4 w-4 text-secondary animate-sparkle" />
        <Star className="absolute right-24 top-28 h-7 w-7 text-secondary animate-sparkle" />
        <Star className="absolute right-14 top-52 h-5 w-5 text-primary/25 animate-sparkle" />
        <MiniPlane className="absolute right-11 top-40 h-12 w-12 rotate-[18deg] text-secondary drop-shadow-md animate-float" />
      </div>

      {/* App-style header for phones/tablets — laptop uses the top DesktopNav */}
      <header className="relative z-30 flex items-center justify-between px-5 pb-1 pt-4 lg:hidden">
        <StoryProsLogo layout="row" size="sm" />
        <div className="flex items-center gap-2">
          <CurrencyBadge
            count={planes}
            onClick={() => onNavigate("shop")}
            className="bg-card shadow-card"
          />
          <button
            onClick={() => onNavigate("settings")}
            aria-label="Settings"
            className="press-pop flex h-11 w-11 items-center justify-center rounded-full bg-primary text-primary-foreground shadow-card"
          >
            <UserIcon className="h-5 w-5" />
          </button>
        </div>
      </header>

      <div ref={list} className="shelf relative z-10 flex-1 overflow-y-auto">
        <section>
          <h1 className="text-[40px] font-extrabold leading-none text-primary">Story Library</h1>
        </section>

        {featured && (
          <section className="mt-5">
            <button
              data-cover="featured"
              onClick={() => onNavigate("story", featured.id)}
              className="library-feature hover-lift mt-3 block w-full overflow-hidden rounded-[30px] border-[5px] border-card bg-card text-left shadow-soft active:scale-[0.99]"
            >
              <div className="relative h-[230px] overflow-hidden rounded-[23px] bg-accent lg:h-[300px]">
                {featured.image ? (
                  <StoryArt
                    src={featured.image}
                    alt=""
                    className="h-full w-full object-cover object-[center_30%]"
                  />
                ) : (
                  <FallbackCover />
                )}
                <div className="absolute inset-0 bg-gradient-to-t from-primary/90 via-primary/25 to-transparent" />
                <span className="absolute right-4 top-4 flex h-12 w-12 items-center justify-center rounded-full bg-card/95 text-primary shadow-card">
                  {featured.locked ? <LockIcon /> : <ChevronRightIcon className="h-6 w-6" />}
                </span>
                <div className="absolute inset-x-0 bottom-0 flex flex-col gap-3 p-5 text-white">
                  <h3 className="text-[22px] font-extrabold leading-[1.1] drop-shadow text-balance sm:text-[31px]">
                    {featured.title}
                  </h3>
                  <div className="flex flex-wrap items-center gap-2">
                    <StoryPill>Level {featured.level}</StoryPill>
                    <span className="rounded-full bg-secondary/90 px-3 py-1 text-xs font-extrabold text-secondary-foreground shadow-card">
                      {settingLabel(featured)}
                    </span>
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-gray-100 px-3 py-1 text-xs font-extrabold text-gray-700">
                      {skillLabel(featured)}
                    </span>
                  </div>
                </div>
              </div>

              <div className="px-4 pb-4 pt-3">
                <div className="flex items-center justify-between text-xs font-extrabold">
                  <span className="text-ink-soft">{statusCopy(featured)}</span>
                  <span className="text-primary">
                    {featured.locked ? "Premium" : `${featured.percent}% complete`}
                  </span>
                </div>
                <div className="mt-2 h-3 overflow-hidden rounded-full bg-accent/70">
                  <div
                    className={cn(
                      "h-full rounded-full transition-all duration-500",
                      featured.isCompleted ? "bg-success" : "bg-primary",
                    )}
                    style={{ width: `${featured.locked ? 0 : featured.percent}%` }}
                  />
                </div>
              </div>
            </button>
          </section>
        )}

        <div className="shelf-tabs">
          <div className="grid grid-cols-2 min-[400px]:grid-cols-4 gap-1">
            {TABS.map((tab) => (
              <button
                key={tab.key}
                aria-pressed={filter === tab.key}
                onClick={() => setFilter(tab.key)}
                className={cn(
                  "press-pop min-h-11 rounded-[20px] px-1.5 py-2 text-[11px] font-extrabold transition-colors sm:px-2 sm:text-xs",
                  filter === tab.key
                    ? "bg-primary text-primary-foreground shadow-[0_4px_0_0_var(--primary-deep)]"
                    : "text-ink-soft hover:bg-accent/60 hover:text-primary",
                )}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        <div className="shelf-summary">
          <div>
            <h2 className="text-[24px] font-extrabold text-primary">
              {paid ? "Available Now" : "More Stories"}
            </h2>
            <p className="mt-1 max-w-[420px] text-sm font-medium text-ink-soft">
              {paid
                ? "Choose from your unlocked stories. Complete one to unlock another."
                : "Unlock the full Story Pros experience to keep exploring."}
            </p>
          </div>
          <span className="mt-1 shrink-0 rounded-full bg-secondary/25 px-3 py-1 text-xs font-extrabold text-secondary-foreground">
            {completedCount} of {stories.length} completed
          </span>
        </div>

        {filtered.length === 0 ? (
          <EmptyLibraryState filter={filter} />
        ) : (
          <div className="bookshelf">
            {filtered.map((story) => (
              <StoryCard
                key={story.id}
                story={story}
                onOpen={() => onNavigate("story", story.id)}
              />
            ))}
          </div>
        )}
      </div>

      <AppBottomNav active="library" onNavigate={onNavigate} />
    </div>
  );
}

function StoryCard({ story, onOpen }: { story: CardStory; onOpen: () => void }) {
  return (
    <button
      data-cover={story.id}
      data-locked={story.locked}
      onClick={(event) => {
        if (!story.locked && !story.inProgress) liftCover(event.currentTarget.querySelector("img"));
        onOpen();
      }}
      className="hover-lift flex min-h-[215px] flex-col overflow-hidden rounded-[26px] border border-accent/50 bg-card text-left shadow-card active:scale-[0.98]"
    >
      <div className="shelf-cover relative aspect-video w-full overflow-hidden bg-accent">
        {story.image ? (
          <StoryArt
            loading={story.num > 4 ? "lazy" : "eager"}
            src={story.image}
            alt=""
            className="h-full w-full object-cover object-[center_30%]"
          />
        ) : (
          <FallbackCover compact />
        )}
        <div className="hidden" />
        <StateBadge story={story} />
        <span className="absolute bottom-2 right-2 flex h-7 w-7 items-center justify-center rounded-full bg-card/95 text-[11px] font-extrabold text-primary shadow-card">
          {story.num}
        </span>
      </div>

      <div className="shelf-label flex flex-1 flex-col p-4">
        <h3 className="text-[15px] font-extrabold leading-snug text-ink">{story.title}</h3>
        <div className="mt-2 flex flex-wrap items-center gap-1.5">
          <span className="rounded-full bg-accent px-2.5 py-0.5 text-[11px] font-extrabold text-primary">
            Level {story.level}
          </span>
          <SettingPill story={story} />
        </div>

        <div className="mt-auto pt-3">
          {story.locked ? (
            <span className="inline-flex items-center gap-1 text-[11px] font-extrabold text-ink-soft">
              <LockIcon className="h-3.5 w-3.5" />
              Premium story
            </span>
          ) : story.isCompleted ? (
            <span className="inline-flex items-center gap-1 text-[11px] font-extrabold text-success">
              <BookCheckIcon className="h-3.5 w-3.5" />
              Completed
            </span>
          ) : story.inProgress ? (
            <div>
              <div className="flex items-center justify-between text-[11px] font-extrabold">
                <span className="text-ink-soft">Continue</span>
                <span className="text-primary">{story.percent}%</span>
              </div>
              <div className="mt-1 h-2 overflow-hidden rounded-full bg-accent/70">
                <div
                  className="h-full rounded-full bg-primary"
                  style={{ width: `${story.percent}%` }}
                />
              </div>
            </div>
          ) : (
            <span className="inline-flex items-center gap-1 text-[11px] font-extrabold text-primary">
              Start story <ChevronRightIcon className="h-3.5 w-3.5" />
            </span>
          )}
        </div>
      </div>
    </button>
  );
}

function StateBadge({ story }: { story: CardStory }) {
  if (story.isCompleted) {
    return (
      <Badge className="bg-success text-white">
        <BookCheckIcon className="h-3 w-3" /> Completed
      </Badge>
    );
  }

  if (story.inProgress) {
    return <Badge className="bg-primary text-white">{story.percent}%</Badge>;
  }

  if (story.locked) {
    return (
      <Badge className="bg-ink/80 text-white">
        <LockIcon className="h-3 w-3" /> Locked
      </Badge>
    );
  }

  return null;
}

function Badge({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <span
      className={cn(
        "absolute left-2 top-2 inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[10px] font-extrabold uppercase tracking-wide shadow-card",
        className,
      )}
    >
      {children}
    </span>
  );
}

function StoryPill({ children }: { children: ReactNode }) {
  return (
    <span className="rounded-full bg-card/90 px-3 py-1 text-xs font-extrabold text-primary shadow-card">
      {children}
    </span>
  );
}

const SKILL_BY_ID: Record<string, string> = {
  "story-01-dan-and-the-paper-cut": "Flexible Thinking",
  "story-02-darias-carnival-ticket": "Planning",
  "story-03-dan-joins-the-game": "Self-Control",
  "story-05-dan-and-darias-treasure-hunt": "Planning",
  "story-06-the-kite-in-the-tree": "Problem Solving",
  "story-07-the-sandcastle-and-the-wave": "Emotional Control",
};

function skillLabel(story: { id: string }) {
  return SKILL_BY_ID[story.id] ?? "Working Memory";
}

const SETTING_BY_ID: Record<string, string> = {
  "story-01-dan-and-the-paper-cut": "At Home",
  "story-02-darias-carnival-ticket": "Social",
  "story-03-dan-joins-the-game": "Social",
  "story-04-daria-and-the-puzzle-piece": "At Home",
  "story-05-dan-and-darias-treasure-hunt": "Social",
  "story-06-the-kite-in-the-tree": "Social",
  "story-07-the-sandcastle-and-the-wave": "Social",
  "story-08-dan-talks-about-recess": "At School",
  "story-09-daria-asks-for-the-next-step": "At School",
  "story-10-dans-lunchroom-moment": "At School",
  "story-11-daria-asks-again": "At School",
};

function settingLabel(story: { id: string; theme: string }) {
  if (SETTING_BY_ID[story.id]) return SETTING_BY_ID[story.id];
  if (story.theme === "at-school") return "At School";
  if (story.theme === "at-home") return "At Home";
  return "Social";
}

function SettingPill({ story }: { story: { id: string; theme: string } }) {
  return (
    <span className="rounded-full bg-secondary/25 px-2.5 py-0.5 text-[11px] font-extrabold text-secondary-foreground">
      {settingLabel(story)}
    </span>
  );
}

function EmptyLibraryState({ filter }: { filter: FilterTab }) {
  const copy =
    filter === "completed"
      ? "No completed stories yet. Pick an available story to begin."
      : filter === "inProgress"
        ? "No stories in progress right now."
        : filter === "available"
          ? "No available stories right now."
          : "No stories match this filter.";

  return (
    <div className="mt-8 rounded-[28px] bg-card p-6 text-center shadow-card">
      <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-[22px] bg-accent text-primary">
        <BookIcon className="h-8 w-8" />
      </div>
      <p className="mt-3 text-sm font-bold text-ink-soft">{copy}</p>
    </div>
  );
}

function FallbackCover({ compact = false }: { compact?: boolean }) {
  return (
    <div
      className={cn(
        "flex h-full w-full items-center justify-center bg-gradient-to-br from-accent to-sky text-primary",
        compact ? "text-primary" : "text-primary",
      )}
    >
      <PaperPlaneIcon className={compact ? "h-10 w-10" : "h-16 w-16"} />
    </div>
  );
}

function statusCopy(story: CardStory) {
  if (story.locked) return "Unlock with premium";
  if (story.isCompleted) return "Completed";
  if (story.inProgress) return "Continue story";
  return "Ready to start";
}
