import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";

export function normalize(text) {
  return text.trim().replace(/\s+/g, " ");
}

export function hashText(text) {
  return crypto.createHash("sha1").update(text, "utf8").digest("hex").slice(0, 16);
}

/** Extract every spoken line from content/*.json for the given scope ("slides" | "all"). */
export function collectLines(contentDir, scope) {
  const files = fs.readdirSync(contentDir).filter((f) => f.endsWith(".json"));
  const lines = [];

  const push = (text, source) => {
    if (text) lines.push({ text, source });
  };

  for (const file of files) {
    const storyId = file.replace(/\.json$/, "");
    const story = JSON.parse(fs.readFileSync(path.join(contentDir, file), "utf8"));

    for (const slide of story.slides ?? []) {
      push(slide.text, `${storyId}/slide-${slide.position}/text`);
    }

    if (scope === "all") {
      for (const q of story.comprehension_questions ?? []) {
        push(q.prompt, `${storyId}/comprehension-${q.position}/prompt`);
      }

      story.vocabulary_words?.forEach((word, wi) => {
        // Matches VocabularyIntroPhase's "Hear It" button: speak(word.word, ...).
        push(word.word, `${storyId}/vocab-${wi + 1}/word`);
        const teach = word.sfa_teaching;
        if (teach) {
          push(teach.intro_narration, `${storyId}/vocab-${wi + 1}/intro_narration`);
          teach.slides?.forEach((slide, si) => {
            push(slide.narration, `${storyId}/vocab-${wi + 1}/teach-slide-${si + 1}/narration`);
          });
        }
        word.quiz_questions?.forEach((q) => {
          push(q.prompt, `${storyId}/vocab-${wi + 1}/quiz-${q.position}/prompt`);
        });
      });

      for (const frame of story.sentence_frames ?? []) {
        const root = `${storyId}/sentence-${frame.position}`;
        if (!frame.support) {
          push(frame.frame_text?.replace("___", "blank"), `${root}/frame_text`);
          continue;
        }
        const { question, hint, praise, reason } = frame.support;
        push(frame.frame_text.split("___")[0].trimEnd() + "…", `${root}/frame_text`);
        push(question, `${root}/question`);
        push(hint, `${root}/hint`);
        if (frame.position === 1) push("Brain Check. " + frame.brain_check_prompt, `${root}/check`);
        for (const choice of frame.choices) {
          const sentence = frame.frame_text.replace("___", choice.text);
          push(choice.text, `${root}/choice-${choice.id}`);
          push(sentence, `${root}/sentence-${choice.id}`);
          push(choice.retry, `${root}/retry-${choice.id}`);
          if (choice.correct) push([praise, reason, sentence].join(" "), `${root}/praise`);
        }
      }

      for (const item of story.phonological_items ?? []) {
        push(item.prompt, `${storyId}/phonological/prompt`);
      }

      // In the illustrated joke each line is a separate turn, with a full replay.
      const joke = story.joke;
      if (story.id === "dan-and-the-paper-cut" && joke?.joke_text.includes("\n")) {
        const [question, answer, surprise] = joke.joke_text.split("\n");
        const [first, second] = joke.explanation;
        push(joke.word[0].toUpperCase() + joke.word.slice(1) + ".", `${storyId}/joke/word`);
        push(joke.meaning_1.text, `${storyId}/joke/meaning-1`);
        push(joke.meaning_2.text, `${storyId}/joke/meaning-2`);
        push(question, `${storyId}/joke/setup`);
        push(answer, `${storyId}/joke/answer`);
        push(surprise, `${storyId}/joke/surprise`);
        push(`${answer} ${surprise}`, `${storyId}/joke/reply`);
        push(joke.joke_text, `${storyId}/joke/joke_text`);
        push(`${question} ${first}`, `${storyId}/joke/explanation-1`);
        push(`${surprise} ${second}`, `${storyId}/joke/explanation-2`);
      } else {
        // Matches JokePhase's word "Hear It" button: toggle(joke.word, "word").
        push(story.joke?.word, `${storyId}/joke/word`);
        push(story.joke?.joke_text, `${storyId}/joke/joke_text`);
        // JokePhase speaks only the setup ("...?") until the punchline is revealed,
        // using the same split as its splitJoke().
        const jokeParts = story.joke?.joke_text?.split("? ") ?? [];
        if (jokeParts.length >= 2) push(`${jokeParts[0]}?`, `${storyId}/joke/setup`);
        // "Get the joke?" plays the heading, then each explanation line as its own clip.
        if (story.joke?.explanation?.length) {
          push("Get the joke?", `${storyId}/joke/explanation-heading`);
          story.joke.explanation.forEach((line, li) => {
            push(line, `${storyId}/joke/explanation-${li + 1}`);
          });
        }
      }
      const connection = story.personal_connection;
      const root = `${storyId}/personal_connection`;
      const guide = connection?.guide;
      if (guide) {
        push(`${guide.welcome} ${guide.bridge}`, `${root}/welcome`);
        push(`${connection.prompt} ${guide.instruction}`, `${root}/prompt`);
        for (const choice of guide.choices) {
          push(choice.name, `${root}/${choice.id}/label`);
          push(choice.sentence, `${root}/${choice.id}/sentence`);
        }
        push(guide.example, `${root}/example`);
        push("You can say it with me if you like.", `${root}/repeat`);
        push("You can say it or just think it.", `${root}/think`);
        push("When you’re ready, tap Finish story.", `${root}/finish`);
        push(`You did it! You finished ${story.title}!`, `${root}/complete`);
      } else {
        push(connection?.prompt, `${root}/prompt`);
      }
      push(story.retell_prompts?.immediate, `${storyId}/retell/immediate`);
      push(story.retell_prompts?.delayed, `${storyId}/retell/delayed`);
    }
  }

  return lines;
}

/** Collapse raw {text, source} lines into a Map<id, {text, sources[]}> keyed by content hash. */
export function groupById(rawLines) {
  const byId = new Map();
  for (const { text, source } of rawLines) {
    const normalized = normalize(text);
    if (!normalized) continue;
    const id = hashText(normalized);
    if (!byId.has(id)) byId.set(id, { text: normalized, sources: [source] });
    else byId.get(id).sources.push(source);
  }
  return byId;
}
