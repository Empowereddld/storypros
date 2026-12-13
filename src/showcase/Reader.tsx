import { useEffect, useState } from "react";
import {
  BookOpen,
  Star,
  Volume2,
  VolumeX,
  Check,
  RotateCcw,
  Gift,
  Play,
  X,
  Pause,
  Coins,
} from "lucide-react";
import { getStoriesByLevel } from "../services/stories";
import { resolveStoryImage, bundledFallback } from "../services/storyImages";
import { Stage, type Cue } from "./Stage";
import { breaks, finish, prizes, type Save } from "./model";
import celebration from "../assets/dan-daria-celebrate.webp";
const books = getStoriesByLevel(1);
export function Picture({ book, index = 0 }: { book: number; index?: number }) {
  const story = books[book],
    file = story.slides[index].image;
  const primary = resolveStoryImage(story.id, file);
  const bundled = primary ? (bundledFallback(primary) ?? primary) : undefined;
  return (
    <img
      src={(import.meta.env.MODE === "village" ? bundled : primary) || bundled || undefined}
      alt=""
      onError={(e) => {
        if (bundled && e.currentTarget.getAttribute("src") !== bundled)
          e.currentTarget.src = bundled;
      }}
    />
  );
}
export function Stars({ n }: { n: number }) {
  return (
    <span className="sv-stars" aria-label={n + " of 3 stars"}>
      {[1, 2, 3].map((i) => (
        <Star
          key={i}
          fill={i <= n ? "#ffc33b" : "#e7deed"}
          color={i <= n ? "#bd6908" : "#ad9dbb"}
        />
      ))}
    </span>
  );
}
type ReaderProps = {
  onRoom?: () => void;
  onShop?: () => void;
  newDoor?: string;

  s: Save;
  update: (s: Save) => void;
  calm: boolean;
  showCollection: boolean;
  cue: Cue;
  play: (a: string) => void;
  useToy: (i: number) => void;
  sound: (reward?: boolean) => void;
};
export function Reader({
  onRoom,
  onShop,
  newDoor,
  s,
  update,
  calm,
  showCollection,
  cue,
  play,
  useToy: playToy,
  sound,
}: ReaderProps) {
  const [open, setOpen] = useState(s.reader !== null && !showCollection);
  const [won, setWon] = useState<{ i: number; first: boolean } | null>(null);
  const [answer, setAnswer] = useState<string>();
  const [playing, setPlaying] = useState(false);
  const [voice, setVoice] = useState(true);
  const r = s.reader;
  const stop = () => {
    if (typeof speechSynthesis !== "undefined") speechSynthesis.cancel();
    setPlaying(false);
  };
  useEffect(() => {
    setVoice(typeof speechSynthesis !== "undefined");
    return () => {
      if (typeof speechSynthesis !== "undefined") speechSynthesis.cancel();
    };
  }, []);
  function read(text: string) {
    if (playing) {
      stop();
      return;
    }
    try {
      const speech = new SpeechSynthesisUtterance(text);
      speech.rate = 0.87;
      speech.lang = "en-CA";
      speech.onend = () => setPlaying(false);
      speech.onerror = () => {
        setVoice(false);
        setPlaying(false);
      };
      speechSynthesis.speak(speech);
      setPlaying(true);
    } catch {
      setVoice(false);
    }
  }
  function start(book: number) {
    stop();
    setAnswer(undefined);
    setWon(null);
    setOpen(true);
    const reader = r?.book === book ? r : { book, page: 0, missed: [] };
    play("");
    update({ ...s, reader });
  }
  if (won)
    return (
      <article className="sv-celebrate">
        <img alt="" src={celebration} />
        <div>
          <Stars n={s.stars[won.i]} />
          <h2>{books[won.i].title}</h2>
          {onRoom ? (
            <>
              <p>{won.first ? "You earned 50 stars!" : "Your best score is saved."}</p>
              {newDoor && <p>New doorway · {newDoor}</p>}
              <button className="gold" onClick={onRoom}>
                <BookOpen />
                Story Room
              </button>
              <button onClick={onShop}>
                <Gift />
                Star shop
              </button>
            </>
          ) : (
            <>
              <p>
                {won.first
                  ? "You earned 50 coins and a new toy!"
                  : "You already collected this toy. Your best stars are saved."}
              </p>
              <button className="gold" onClick={() => playToy(won.i)}>
                <Gift />
                {"Play · " + prizes[won.i][0]}
              </button>
              <button onClick={() => setWon(null)}>
                <BookOpen />
                All stories
              </button>
            </>
          )}
        </div>
      </article>
    );
  if (!open || !r)
    return (
      <section className="sv-library">
        <div className="sv-meta">
          <div>
            <h2>{showCollection ? "My story rewards" : "Choose a story"}</h2>
            <p>
              {showCollection
                ? "Earn a toy and 50 demo coins the first time you finish each story."
                : "Six pages, six questions and two movement breaks."}
            </p>
          </div>
          {r && (
            <button className="primary" onClick={() => start(r.book)}>
              <Play />
              Resume
            </button>
          )}
        </div>
        {showCollection && (
          <div className="sv-controls">
            <b>Paper plane</b>
            {["Classic", "Sunset", "Ocean"].map((n, i) => (
              <button
                key={n}
                aria-pressed={i === s.plane}
                onClick={() => update({ ...s, plane: i })}
              >
                {n}
              </button>
            ))}
          </div>
        )}
        <div className="sv-books">
          {books.map((book, i) => (
            <button
              key={book.id}
              onClick={() => (showCollection && i in s.stars ? playToy(i) : start(i))}
            >
              <Picture book={i} />
              <span>
                <b>{book.title}</b>
                <small>
                  <Gift />
                  {prizes[i][0]}
                </small>
                {i in s.stars ? (
                  <Stars n={s.stars[i]} />
                ) : r?.book === i ? (
                  <em>Continue</em>
                ) : showCollection ? (
                  <em>Read to collect</em>
                ) : (
                  <small>
                    <Coins />
                    +50
                  </small>
                )}
              </span>
            </button>
          ))}
        </div>
      </section>
    );
  const { page, book, missed } = r;
  const data = books[book],
    slide = data.slides[page],
    isBreak = page === 6 || page === 10,
    qIndex = page - (page < 10 ? 7 : 8),
    q = data.comprehension_questions[qIndex];
  const correct = q?.options.some((o) => o.id === answer && o.correct);
  const activity = breaks[page === 6 ? 0 : 1];
  function step(n: number) {
    if (!r) return;
    stop();
    setAnswer(undefined);
    if (n === 14) {
      const first = !(book in s.stars);
      update(finish(s, book, missed.length));
      setWon({ i: book, first });
      setOpen(false);
      sound(true);
      return;
    }
    if (n === 6 || n === 10 || isBreak) play("");
    update({ ...s, reader: { ...r, page: n } });
  }
  return (
    <article className="sv-reader">
      <div className="sv-meta">
        <b>{data.title}</b>
        <button
          onClick={() => {
            stop();
            if (onRoom) onRoom();
            else setOpen(false);
          }}
        >
          <X />
          {onRoom ? "Story Room" : "All stories"}
        </button>
      </div>
      <div className="sv-track">
        <span style={{ width: ((page + 1) / 14) * 100 + "%" }} />
      </div>
      {isBreak ? (
        <div className="sv-rest">
          <Stage
            key={activity}
            s={s}
            place="moves"
            cue={cue.id === activity ? cue : { id: "", seq: cue.seq }}
            go={() => {}}
            play={play}
            breakMode
            calm={calm}
          />
          <div>
            <h2>{activity}</h2>
            <p>Brain break {page === 6 ? "1" : "2"} of 2</p>
            <button onClick={() => play(activity)}>
              {cue.id === activity ? (
                <>
                  <RotateCcw />
                  Again
                </>
              ) : (
                <>
                  <Play />
                  Play
                </>
              )}
            </button>
            <button onClick={() => play("")}>Stand</button>
            <button className="primary" onClick={() => step(page + 1)}>
              Continue
            </button>
          </div>
        </div>
      ) : (
        <div className="sv-page" key={page}>
          <div className="sv-picture">
            <Picture book={book} index={slide ? page : qIndex} />
          </div>
          <div className="sv-text">
            <div className="sv-meta">
              <strong>
                {slide
                  ? "Read & Listen · " + (page + 1) + "/6"
                  : "Question Time · " + (qIndex + 1) + "/6"}
              </strong>
              {voice ? (
                <button
                  className="circle"
                  aria-label={playing ? "Pause narration" : "Listen"}
                  onClick={() => read(slide ? slide.text : q.prompt)}
                >
                  {playing ? <Pause /> : <Volume2 />}
                </button>
              ) : (
                <span className="sv-fine">
                  <VolumeX />
                  Voice unavailable
                </span>
              )}
            </div>
            <h2>{slide ? slide.text : q.prompt}</h2>
            {slide ? (
              <div className="sv-controls">
                {page > 0 && <button onClick={() => step(page - 1)}>Back</button>}
                <button className="primary" onClick={() => step(page + 1)}>
                  {page === 5 ? "Brain break" : "Next page"}
                </button>
              </div>
            ) : (
              <>
                {q.options.map((o) => (
                  <button
                    className={"answer " + (answer === o.id ? (o.correct ? "right" : "retry") : "")}
                    key={o.id}
                    disabled={!!correct}
                    onClick={() => {
                      stop();
                      setAnswer(o.id);
                      sound(!!o.correct);
                      if (!o.correct && !missed.includes(qIndex))
                        update({ ...s, reader: { ...r, missed: [...missed, qIndex] } });
                    }}
                  >
                    {o.label}
                    {answer === o.id && o.correct && <Check />}
                  </button>
                ))}
                <p role="status">
                  {answer ? (correct ? q.brain_check_correct : q.brain_check_wrong) : ""}
                </p>
                {correct && (
                  <button className="primary" onClick={() => step(page + 1)}>
                    {page === 13 ? "Collect reward" : "Continue"}
                  </button>
                )}
              </>
            )}
          </div>
        </div>
      )}
    </article>
  );
}
