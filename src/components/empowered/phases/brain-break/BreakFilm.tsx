import { useEffect, useRef, useState } from "react";
import { saveData, useStill } from "@/lib/motion";

/** Never wait for the CDN. A complete, approved pose occupies the stage from frame one. */
export function BreakFilm({
  url,
  poses,
  label,
  emoji,
}: {
  url: string;
  poses: (string | null)[];
  label: string;
  emoji?: string;
}) {
  const video = useRef<HTMLVideoElement>(null);
  const [failed, setFailed] = useState(false);
  const [frame, setFrame] = useState(0);
  const quiet = useStill();
  const pictures = poses.filter((src): src is string => Boolean(src));
  const play = !quiet && !failed && !saveData() && Boolean(url);
  useEffect(() => {
    const film = video.current;
    if (!film || !play) return;
    let active = true;
    const timeout = setTimeout(() => {
      if (film.paused || film.readyState < 2) setFailed(true);
    }, 4200);
    film.muted = true;
    void film.play().then(
      () => clearTimeout(timeout),
      () => {
        if (active) setFailed(true);
      },
    );
    return () => {
      active = false;
      clearTimeout(timeout);
      film.pause();
    };
  }, [play, url]);
  useEffect(() => {
    if (play || quiet || pictures.length < 2) return;
    const timer = setInterval(() => setFrame((i) => (i + 1) % pictures.length), 650);
    return () => clearInterval(timer);
  }, [play, quiet, pictures.length]);
  const pose = pictures[quiet ? 0 : frame];
  if (play)
    return (
      <video
        className="break-film"
        ref={video}
        src={url}
        muted
        loop
        playsInline
        poster={pictures[0]}
        onError={() => setFailed(true)}
        aria-label={label}
      />
    );
  return pose ? (
    <img className="break-film" src={pose} alt={label} />
  ) : (
    <span className="text-8xl" aria-hidden>
      {emoji}
    </span>
  );
}
