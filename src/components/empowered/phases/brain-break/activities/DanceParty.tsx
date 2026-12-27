import { useEffect, useRef, useState } from "react";
import {
  ArrowRight,
  Check,
  ChevronRight,
  Hand,
  Music,
  Pause,
  Play,
  RotateCcw,
  Sparkle,
} from "lucide-react";
import { useVillageSettings } from "@/components/empowered/village/useVillageSettings";
import { ListenButton } from "../../ListenButton";
import { ActivityHeader } from "../ActivityHeader";
import { CHOICE_CARDS, COPY } from "../config";
import { syncOnStart, useDancePlayback } from "./useDancePlayback";
import waving from "@/assets/daria-waving.webp";
import dance from "@/assets/brain-breaks/videos/daria-dance.mp4";
import stretch from "@/assets/brain-breaks/videos/daria-stretch.mp4";
import move1 from "@/assets/brain-breaks/dance-daria-1.webp";
import move2 from "@/assets/brain-breaks/dance-daria-2.webp";
import move3 from "@/assets/brain-breaks/dance-daria-3.webp";
import pose from "@/assets/brain-breaks/dance-daria-4.webp";
import star from "@/assets/brain-breaks/dance/star.webp";
import robot from "@/assets/brain-breaks/dance/robot.webp";
import silly from "@/assets/brain-breaks/dance/silly.webp";
import still from "@/assets/brain-breaks/dance/still.webp";
import reach from "@/assets/brain-breaks/dance/reach.webp";
import lower from "@/assets/brain-breaks/dance/lower.webp";
import relax from "@/assets/brain-breaks/dance/relax.webp";
import "./dance-party.css";

type Playback = ReturnType<typeof useDancePlayback>;
const prompts = {
  hello: "Let’s play Dance & Freeze! Watch me!",
  choice: "Your turn! Dance your way. You can sit, stand, or just watch.",
};
const rounds = [
  { image: star, alt: "Daria stands like a star." },
  { image: robot, alt: "Daria freezes like a robot." },
  { image: silly, alt: "Daria makes a silly face." },
];
const moves = [move1, move2, move3];
const stretchCues = [
  "That was fun!",
  "Let’s stretch.",
  "Reach up high.",
  "Slowly bring your arms down.",
  "And relax.",
];

function Sparkles() {
  return (
    <span className="df-stars" aria-hidden>
      <Sparkle />
      <Sparkle />
      <Sparkle />
    </span>
  );
}

function Introduction({ playback }: { playback: Playback }) {
  const { scene, go, playing, listen } = playback;
  const welcome = scene === "hello";
  const speaker = (
    <ListenButton
      ariaLabel={COPY.listen(welcome ? prompts.hello : prompts.choice)}
      tone={welcome ? "quiet" : "primary"}
      playing={playing}
      onClick={listen}
    />
  );
  if (welcome)
    return (
      <div className="df-welcome">
        <div className="df-portrait">
          <div>
            <img src={waving} alt="Daria waves hello" />
          </div>
          <Sparkles />
          <Music aria-hidden />
          <Music aria-hidden />
        </div>
        <div className="df-invite">
          <div className="df-speech">
            <h2>
              Let’s play
              <br />
              <strong>Dance &amp; Freeze!</strong>
            </h2>
            <p>Watch me!</p>
            {speaker}
          </div>
          <button type="button" className="df-btn df-primary" onClick={() => go("demo")}>
            <Play fill="currentColor" /> Watch Daria
          </button>
        </div>
      </div>
    );
  return (
    <div className="df-choice">
      <div className="df-title">
        <h2>Your turn!</h2>
        {speaker}
      </div>
      <div className="df-cards">
        <figure>
          <img src={move2} alt="" />
          <figcaption>
            <Music aria-hidden />
            Dance!
          </figcaption>
        </figure>
        <figure>
          <img src={pose} alt="" />
          <figcaption>
            <Hand aria-hidden />
            Freeze!
          </figcaption>
        </figure>
      </div>
      <p>
        <strong>Dance your way.</strong> You can sit, stand, or just watch.
      </p>
      <div className="df-actions">
        <button type="button" className="df-btn" onClick={() => go("demo")}>
          <RotateCcw /> Show me again
        </button>
        <button type="button" className="df-btn df-primary" onClick={() => go("round1")}>
          Start <ArrowRight />
        </button>
      </div>
    </div>
  );
}

function Motion({
  playback,
  reduce,
  round,
}: {
  playback: Playback;
  reduce: boolean;
  round: number;
}) {
  const video = useRef<HTMLVideoElement>(null);
  const [failed, setFailed] = useState(false);
  const [step, setStep] = useState(0);
  const { scene, cue, stopped, elapsed, rate } = playback;
  const stretching = scene === "stretch";
  // Start on different beats of the same eight-beat dance, as in the demo.
  const offset = stretching ? -5 : scene === "demo" ? -3.6 : round * 1.2;
  const alt = stretching ? "Daria slowly stretches her arms." : "Daria dances from side to side.";
  const poster = stretching ? still : moves[round];

  useEffect(() => {
    if (stopped || reduce) return;
    if (failed && !stretching) {
      const id = window.setInterval(() => setStep((s) => (s + 1) % moves.length), 1200);
      return () => window.clearInterval(id);
    }
    const player = video.current;
    if (!player) return;
    let active = true;
    const cleanup = syncOnStart(player, () => {
      const t = Math.max(0, elapsed() / 1000 + offset);
      return stretching ? Math.min(t, 7.6) : t % 4.8;
    });
    player.defaultPlaybackRate = player.playbackRate = rate;
    void player.play().catch(() => {
      if (active) setFailed(true);
    });
    return () => {
      active = false;
      cleanup();
      player.pause();
    };
  }, [stopped, failed, reduce, elapsed, offset, stretching, rate]);

  if (failed || reduce) {
    const image = stretching ? (cue === 2 ? reach : lower) : moves[(round + step) % moves.length];
    return <img src={image} alt={alt} />;
  }
  return (
    <video
      ref={video}
      src={stretching ? stretch : dance}
      poster={poster}
      loop={!stretching}
      muted
      playsInline
      aria-label={alt}
      onError={() => setFailed(true)}
    />
  );
}

function Stage({
  playback,
  reduce,
  onDone,
}: {
  playback: Playback;
  reduce: boolean;
  onDone: () => void;
}) {
  const { scene, cue, go, stopped, setPaused } = playback;
  const demo = scene === "demo";
  const stretching = scene === "stretch";
  const round = scene === "round2" ? 1 : scene === "round3" ? 2 : 0;
  const freeze = !stretching && cue === (demo ? 2 : 1);
  const paused = stopped && !stretching;
  const tone = paused ? "pause" : stretching ? "stretch" : freeze ? "freeze" : "dance";
  const Icon = paused ? Pause : freeze ? Hand : Music;
  const title = paused
    ? "Paused"
    : stretching
      ? stretchCues[Math.min(4, cue)]
      : demo
        ? ["When the music plays, I dance.", "Dance!", "When it stops, I freeze!"][cue]
        : freeze
          ? "Freeze!"
          : "Dance!";
  const frozen = demo ? { image: pose, alt: "Daria holds one hand up." } : rounds[round];

  function illustration() {
    if (freeze) return <img src={frozen.image} alt={frozen.alt} />;
    if (demo && cue === 0) return <img src={move2} alt="Daria shows a dance move." />;
    if (stretching) {
      if (cue === 0) return <img src={pose} alt="Daria smiles." />;
      if (cue === 1)
        return <img className="df-still" src={still} alt="Daria gets ready to stretch." />;
      if (cue >= 4) return <img src={relax} alt="Daria relaxes with her arms at her sides." />;
    }
    return <Motion playback={playback} round={round} reduce={reduce} />;
  }

  return (
    <div className="df-field" data-tone={tone}>
      <div className="df-title" data-long={title.length > 9 || undefined}>
        {!stretching && <Icon aria-hidden />}
        <h2 aria-live="polite" aria-atomic="true">
          {title}
        </h2>
      </div>
      <div className="df-studio">
        <Sparkles />
        {illustration()}
      </div>
      {!demo && !stretching && (
        <div className="df-rounds" role="img" aria-label={`Round ${round + 1} of 3`}>
          {rounds.map((r, i) => (
            <span
              key={r.image}
              data-progress={i === round ? "now" : i < round ? "past" : undefined}
            />
          ))}
        </div>
      )}
      <div className="df-actions">
        {stretching ? (
          cue < 5 ? (
            <button type="button" className="df-btn df-link" onClick={onDone}>
              Skip stretch <ChevronRight />
            </button>
          ) : (
            <>
              <button type="button" className="df-btn" onClick={() => go("stretch")}>
                <RotateCcw /> Stretch again
              </button>
              <button type="button" className="df-btn df-primary" onClick={onDone}>
                Continue <ChevronRight />
              </button>
            </>
          )
        ) : (
          <>
            <button
              type="button"
              className={paused ? "df-btn df-primary" : "df-btn"}
              onClick={() => setPaused(!paused)}
            >
              {paused ? (
                <>
                  <Play fill="currentColor" /> Resume
                </>
              ) : (
                <>
                  <Pause fill="currentColor" /> Pause
                </>
              )}
            </button>
            {demo ? (
              <button type="button" className="df-btn df-link" onClick={() => go("choice")}>
                Skip demo <ChevronRight />
              </button>
            ) : (
              <button
                type="button"
                className={paused ? "df-btn" : "df-btn df-primary"}
                onClick={() => go("stretch")}
              >
                <Check /> I’m done
              </button>
            )}
          </>
        )}
      </div>
    </div>
  );
}

interface Props {
  onDone: () => void;
  onRestart?: () => void;
  ttsSpeed?: "slow" | "normal" | "fast";
  automatic?: boolean;
}

export function DanceParty({ onDone, onRestart, automatic, ttsSpeed = "normal" }: Props) {
  const { sound, reduce } = useVillageSettings();
  const [localSound, setLocalSound] = useState(sound);
  const enabled = automatic ?? localSound;
  const playback = useDancePlayback(enabled, ttsSpeed);
  const { scene } = playback;
  const area = useRef<HTMLDivElement>(null);
  useEffect(() => {
    area.current?.focus({ preventScroll: true });
    area.current?.scrollTo(0, 0);
  }, [scene]);

  return (
    <section className="daria-dance" data-scene={scene} aria-label={CHOICE_CARDS.dance.label}>
      {automatic === undefined && (
        <ActivityHeader
          title={CHOICE_CARDS.dance.label}
          soundLabel="Music and voice"
          enabled={enabled}
          onToggle={() => setLocalSound(!enabled)}
          onDone={onDone}
          onRestart={onRestart}
        />
      )}
      <audio {...playback.soundProps} preload="auto" />
      <div className="df-area" ref={area} tabIndex={-1}>
        {scene === "hello" || scene === "choice" ? (
          <Introduction playback={playback} />
        ) : (
          <Stage playback={playback} onDone={onDone} reduce={reduce} />
        )}
      </div>
    </section>
  );
}
