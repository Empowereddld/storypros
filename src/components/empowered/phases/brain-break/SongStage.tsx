import { useEffect, useRef } from "react";
import danDariaImg from "@/assets/dan-daria-celebrate.webp";
import { CHECK_IN_SONG_URL, COPY } from "./config";

const NO_SONG_POP_IN_MS = 2600;

export function SongStage({ onDone }: { onDone: () => void }) {
  const audioRef = useRef<HTMLAudioElement | null>(null);

  useEffect(() => {
    if (!CHECK_IN_SONG_URL) {
      const timeout = window.setTimeout(onDone, NO_SONG_POP_IN_MS);
      return () => window.clearTimeout(timeout);
    }
    const audio = new Audio(CHECK_IN_SONG_URL);
    audioRef.current = audio;
    audio.onended = onDone;
    audio.play().catch(() => onDone());
    return () => {
      audio.pause();
      audio.onended = null;
    };
  }, [onDone]);

  return (
    <div className="break-song flex flex-col items-center text-center">
      <img src={danDariaImg} alt="Dan and Daria popping in to sing" className="h-[220px] w-auto animate-bounce-in object-contain sm:h-[300px]" draggable={false} />
      <div className="mt-4 flex items-center gap-2 text-3xl animate-pop-in" aria-hidden>
        <span className="animate-bob">🎵</span><span className="animate-bob [animation-delay:200ms]">🎶</span><span className="animate-bob [animation-delay:400ms]">🎵</span>
      </div>
      <h1 className="mt-3 font-display text-[28px] font-extrabold leading-tight text-primary sm:text-[34px]">{COPY.songTitle}</h1>
      <p className="mt-1 text-lg font-bold text-ink-soft">{COPY.songSubtitle}</p>
      <button type="button" onClick={onDone} className="mt-6 text-sm font-bold text-muted-foreground underline underline-offset-4">{COPY.skipSong}</button>
    </div>
  );
}
