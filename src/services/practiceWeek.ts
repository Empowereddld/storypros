import type { StoryPhase } from "@/types/story";
import { db, isCloudId, logSyncError } from "./cloud";

// One completed learning section is one activity. Questions, retries,
// instructions, breaks and the end screen never earn separate credit.
const activities: Partial<Record<StoryPhase, string>> = {
  slides: "read-listen",
  comprehension: "comprehension",
  sequencing: "sequencing",
  "vocab-quiz": "vocab_quiz",
  "sentence-builder": "sentence_builder",
  phonological: "phonological",
  joke: "jokes",
  "immediate-retell": "immediate-retell",
  "delayed-retell": "delayed-retell",
  "personal-connection": "personal-connection",
};
type DailyCounts = Record<string, number>;
export type PracticeCounts = Record<string, DailyCounts>;
const weekdays = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

// Match the UTC dates already saved by story_completions and daily_streaks.
export function weekStartsOn(now: Date) {
  const monday = new Date(now);
  monday.setUTCDate(now.getUTCDate() - ((now.getUTCDay() + 6) % 7));
  return monday.toISOString().slice(0, 10);
}

function addActivity(counts: PracticeCounts, date: string, activity: string) {
  const day = (counts[date] ??= {});
  day[activity] = (day[activity] ?? 0) + 1;
}

export function countPracticeActivity(counts: PracticeCounts, phase: StoryPhase, now: Date) {
  const key = activities[phase];
  if (!key) return;
  const start = weekStartsOn(now);
  for (const date of Object.keys(counts)) if (date < start) delete counts[date];
  addActivity(counts, now.toISOString().slice(0, 10), key);
}

// Refresh from the existing history without storing additional child data in
// the cloud. Each scored phase inserts all its attempts in one transaction
// (same server timestamp). Other activities can have a one-time section award.
export async function readPracticeCounts(childId: string, start: string): Promise<PracticeCounts> {
  const counts: PracticeCounts = {};
  if (!isCloudId(childId)) return counts;
  try {
    const [attempts, awards] = await Promise.all([
      db
        .from("activity_attempts")
        .select("created_at,story_id,activity_type")
        .eq("child_id", childId)
        .gte("created_at", start + "T00:00:00Z"),
      db
        .from("coins_ledger")
        .select("created_at,reason")
        .eq("child_id", childId)
        .gte("created_at", start + "T00:00:00Z")
        .like("reason", "coin:%|section"),
    ]);
    const seen = new Set<string>();
    for (const row of attempts.data ?? []) {
      const group = [row.created_at, row.story_id, row.activity_type].join("|");
      if (seen.has(group)) continue;
      seen.add(group);
      addActivity(counts, row.created_at.slice(0, 10), row.activity_type);
    }
    for (const row of awards.data ?? []) {
      const activity = row.reason.split("|")[1];
      if (["read-listen", "jokes", "immediate-retell", "delayed-retell"].includes(activity))
        addActivity(counts, row.created_at.slice(0, 10), activity);
    }
    if (attempts.error || awards.error)
      logSyncError("read practice week")(attempts.error ?? awards.error);
  } catch (error) {
    logSyncError("read practice week")(error);
  }
  return counts;
}

interface Finish {
  storyId: string;
  completedAt: string;
}
export function practiceWeek(
  now: Date,
  completions: Finish[],
  local: PracticeCounts = {},
  remote: PracticeCounts = {},
) {
  const monday = weekStartsOn(now);
  const today = now.toISOString().slice(0, 10);
  const days = weekdays.map((name, index) => {
    const day = new Date(monday + "T00:00:00Z");
    day.setUTCDate(day.getUTCDate() + index);
    const date = day.toISOString().slice(0, 10);
    const a = local[date] ?? {},
      b = remote[date] ?? {};
    // Most activity is present in both caches. Keep the larger tally for
    // each section to include device-local rereads without double counting.
    const keys = new Set([...Object.keys(a), ...Object.keys(b)]);
    let count = 0;
    for (const key of keys) count += Math.max(a[key] ?? 0, b[key] ?? 0);
    const finishes = completions.filter((c) => c.completedAt.slice(0, 10) === date);
    return {
      name,
      date,
      today: date === today,
      activities: count,
      finishes,
      starred: finishes.length > 0 || count >= 3,
    };
  });
  const stars = days.filter((day) => day.starred).length;
  const finished = days.flatMap((day) => day.finishes);
  const total = finished.length;
  let message = stars ? "You practised this week!" : "Finish a story or 3 activities for a star.";
  if (total && finished.every((c) => c.storyId === "dan-and-the-paper-cut")) {
    message =
      total === 1 ? "You finished Dan’s story!" : `You finished Dan’s story ${total} times!`;
  } else if (total) {
    message = total === 1 ? "You finished a story!" : `You finished ${total} stories!`;
  }
  return { days, stars, message };
}
