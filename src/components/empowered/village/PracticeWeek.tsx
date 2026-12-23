import { useEffect, useState } from "react";
import { CalendarDays, Info, Star } from "lucide-react";
import {
  Dialog,
  DialogTrigger,
  DialogTitle,
  DialogDescription,
  DialogContent,
} from "@/components/ui/dialog";
import { getProgress } from "@/services/progress";
import {
  practiceWeek,
  readPracticeCounts,
  weekStartsOn,
  type PracticeCounts,
} from "@/services/practiceWeek";

export function PracticeWeek({ childId }: { childId: string }) {
  const [remote, setRemote] = useState<PracticeCounts>({});
  const [now, setNow] = useState(() => new Date());
  const start = weekStartsOn(now);
  useEffect(() => {
    const next = new Date(now);
    next.setUTCHours(24, 0, 0, 0);
    const update = () => setNow(new Date());
    const timer = window.setTimeout(update, next.getTime() - now.getTime());
    window.addEventListener("focus", update);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener("focus", update);
    };
  }, [now]);
  useEffect(() => {
    let active = true;
    void readPracticeCounts(childId, start).then((counts) => {
      if (active) setRemote(counts);
    });
    return () => {
      active = false;
    };
  }, [childId, start]);
  const { completions, practice } = getProgress();
  const { days, stars, message } = practiceWeek(now, completions, practice, remote);
  return (
    <section className="whitebox week">
      <div className="weekTitle">
        <h3>
          <CalendarDays aria-hidden />
          This week
        </h3>
        {stars > 0 && (
          <b>
            {stars} practice {stars === 1 ? "day" : "days"}
          </b>
        )}
        <Dialog>
          <DialogTrigger asChild>
            <button aria-label="About this week">
              <Info />
            </button>
          </DialogTrigger>
          <DialogContent className="max-h-[88dvh] w-[92vw] max-w-sm overflow-auto rounded-[26px] border-0 bg-[#fff9ea] p-6 text-[#271849] sm:rounded-[26px] [&>button:last-child]:size-11 [&>button:last-child]:grid [&>button:last-child]:place-items-center [&>button:last-child]:rounded-full [&>button:last-child]:bg-[#f1e9ff]">
            <DialogTitle className="pr-10 text-2xl font-extrabold">This week</DialogTitle>
            <DialogDescription className="text-base text-inherit">
              <strong>One star a day</strong>
              <br />
              Finish a story or complete 3 activities. You can take breaks.
            </DialogDescription>
            <p>Every time you finish a story counts, even if you read it again.</p>
            <ul>
              {days.map(({ name, date, activities, finishes, starred }) =>
                activities || finishes.length ? (
                  <li
                    className="flex items-center gap-3 border-t border-[#e2d3fb] py-3 text-sm"
                    key={date}
                  >
                    <b className="w-9">{name}</b>
                    <span>
                      {[
                        finishes.length
                          ? `${finishes.length} ${finishes.length === 1 ? "story" : "stories"} finished`
                          : "",
                        activities
                          ? `${activities} ${activities === 1 ? "activity" : "activities"}`
                          : "",
                      ]
                        .filter(Boolean)
                        .join(" · ")}
                    </span>
                    {starred && (
                      <Star
                        className="ml-auto shrink-0 fill-[#ffcf42] stroke-[#7b4706]"
                        aria-label="Star earned"
                      />
                    )}
                  </li>
                ) : null,
              )}
            </ul>
          </DialogContent>
        </Dialog>
      </div>
      <div className="weekdays">
        {days.map(({ name, date, today, starred, activities }) => (
          <div key={date} aria-current={today ? "date" : undefined}>
            <i className={starred ? "starred" : activities ? "partial" : undefined} aria-hidden>
              {starred && <Star />}
            </i>
            {name}
            <span className="sr-only">
              {starred ? ", earned a star" : activities ? ", practice started" : ""}
            </span>
          </div>
        ))}
      </div>
      <p className="weekText">{message}</p>
    </section>
  );
}
