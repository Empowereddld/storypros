import { useState } from "react";
import {
  BookOpen,
  CalendarDays,
  ChevronRight,
  CircleHelp,
  Coins,
  MessagesSquare,
  RotateCcw,
  Star,
} from "lucide-react";
import treasureChest from "@/assets/treasure-chest.png";
import { getContinueStory } from "@/services/continueStory";
import { getPlayedDates } from "@/services/progress";
import { resolveStoryImage } from "@/services/storyImages";
import type { StoryData } from "@/types/story";
import { SpeakButton } from "../SpeakButton";

const days = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

function ThisWeek() {
  // Use the same UTC day boundaries as the saved playedDates keys.
  const today = new Date();
  const day = (today.getUTCDay() + 6) % 7;
  const played = new Set(getPlayedDates());
  return (
    <section className="whitebox week">
      <h3>
        <CalendarDays />
        This week
      </h3>
      <div className="weekdays">
        {days.map((name, i) => {
          const date = new Date(today);
          date.setUTCDate(today.getUTCDate() - day + i);
          const read = played.has(date.toISOString().slice(0, 10));
          return (
            <div key={name} aria-current={i === day ? "date" : undefined}>
              <i className={read ? "starred" : undefined} aria-hidden="true">
                {read && <Star />}
              </i>
              {name}
              <span className="sr-only">{read ? ", story day" : ""}</span>
            </div>
          );
        })}
      </div>
    </section>
  );
}

function conversation(story?: StoryData) {
  if (story?.id === "dan-and-the-paper-cut") {
    return { question: "What helped Dan feel calm?", answer: "Dan took a deep breath." };
  }
  const prompt =
    story?.comprehension_questions.find((q) => q.story_element === "action") ??
    story?.comprehension_questions[0];
  const answer = prompt?.options.find((option) => option.correct);
  if (prompt && answer) return { question: prompt.prompt, answer: answer.label };
  return {
    question: "What was your favourite part?",
    answer: "You can point to a picture or tell someone about it.",
  };
}

function TalkTogether({ story }: { story?: StoryData }) {
  const [answer, showAnswer] = useState(false);
  const prompt = conversation(story);
  return (
    <section className="whitebox talk">
      <h3>
        <MessagesSquare />
        Talk Together
      </h3>
      <div className="ask">
        <p aria-live="polite">{answer ? prompt.answer : prompt.question}</p>
        <button
          className="icon pale"
          aria-label={answer ? "Show question" : "Show a possible answer"}
          onClick={() => showAnswer(!answer)}
        >
          {answer ? <RotateCcw /> : <CircleHelp />}
        </button>
      </div>
    </section>
  );
}

interface Props {
  childId: string;
  coins: number;
  onNavigate: (destination: "shop" | "story" | "library", storyId?: string) => void;
}
export function ReadingDashboard({ childId, coins, onNavigate }: Props) {
  const cont = getContinueStory(childId);
  const story = cont?.story;
  const cover = story && resolveStoryImage(story.id, story.slides[0]?.image || "slide-01.webp");
  const label =
    cont?.status === "in-progress"
      ? "Continue Reading"
      : cont?.status === "replay"
        ? "Read Again"
        : "Start Story";
  return (
    <div className="dash">
      <article className="whitebox book">
        {cover && <img className="cover" src={cover} alt="" />}
        <div className="bookline">
          <BookOpen />
          <h2>{story?.title ?? "Story Portal"}</h2>
          {story && (
            <SpeakButton
              className="title-audio"
              label="Hear the story title"
              text={story.title}
              tone="soft"
              size="sm"
            />
          )}
        </div>
        {cont?.status === "in-progress" && (
          <div className="progress">
            <div>
              <span>
                {cont.phaseIndex} of {cont.totalPhases} parts
              </span>
              <b>{cont.percent}% complete</b>
            </div>
            <progress aria-label="Story progress" value={cont.phaseIndex} max={cont.totalPhases} />
          </div>
        )}
        <button
          className="solid"
          onClick={() => (story ? onNavigate("story", story.id) : onNavigate("library"))}
        >
          {story ? label : "Choose a story"} <ChevronRight />
        </button>
      </article>
      <ThisWeek />
      <section className="whitebox cash">
        <h3>
          <Coins />
          {coins} {coins === 1 ? "coin" : "coins"}
        </h3>
        <button className="visit-shop" onClick={() => onNavigate("shop")}>
          Visit Shop <ChevronRight />
        </button>
        <img src={treasureChest} alt="" />
      </section>
      <TalkTogether story={story} key={story?.id} />
      {story && story.vocabulary_words.length > 0 && (
        <section className="whitebox words">
          <h3>
            <BookOpen />
            New Words
          </h3>
          {story.vocabulary_words.slice(0, 3).map((w) => {
            const image = resolveStoryImage(story.id, w.image);
            return (
              <div className="word" key={w.word}>
                {image && <img src={image} alt="" />}
                {w.word}
                <SpeakButton text={w.word} tone="soft" size="sm" className="speak" />
              </div>
            );
          })}
        </section>
      )}
    </div>
  );
}
