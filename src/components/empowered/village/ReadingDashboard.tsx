import { useState } from "react";
import { BookOpen, ChevronRight, CircleHelp, Coins, MessagesSquare, RotateCcw } from "lucide-react";
import treasureChest from "@/assets/treasure-chest.png";
import { getContinueStory } from "@/services/continueStory";
import { getProgress } from "@/services/progress";
import { getStory } from "@/services/stories";
import { PracticeWeek } from "./PracticeWeek";
import { useWarmReader } from "./roomArt";
import { StoryAction } from "../StoryAction";
import { resolveStoryCover, resolveStoryImage, storyCoverPosition } from "@/services/storyImages";
import type { StoryData } from "@/types/story";
import { SpeakButton } from "../SpeakButton";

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
  useWarmReader(cont);
  const story = cont?.story;
  const cover = story && resolveStoryCover(story);
  const last = getProgress().completions.at(-1);
  const finished = last && getStory(last.storyId);
  return (
    <div className={finished ? "dash" : "dash waiting"}>
      <article className="whitebox book">
        {story && cover && (
          <img
            className="cover"
            src={cover}
            alt=""
            style={{ objectPosition: storyCoverPosition(story.id) }}
          />
        )}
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
              {cont.slideIndex != null
                ? `Page ${cont.slideIndex + 1} of ${cont.story.slides.length}`
                : `${cont.phaseIndex} of ${cont.totalPhases} parts`}
            </div>
            <progress
              aria-label="Story progress"
              value={cont.slideIndex != null ? cont.slideIndex + 1 : cont.phaseIndex}
              max={cont.slideIndex != null ? cont.story.slides.length : cont.totalPhases}
            />
          </div>
        )}
        <button
          className="goldbtn playChoice"
          onClick={() => (story ? onNavigate("story", story.id) : onNavigate("library"))}
        >
          {cont ? <StoryAction status={cont.status} /> : "Choose a story"}
        </button>
      </article>
      <PracticeWeek key={childId} childId={childId} />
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
      {finished && <TalkTogether story={finished} key={finished.id} />}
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
