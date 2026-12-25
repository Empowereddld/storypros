import { useCallback, useEffect, useRef, useState } from "react";
import { getClipUrl } from "@/services/storyAudio";
import { stopCoinReward } from "@/lib/coinSound";
import { speedToRate } from "@/services/tts";
import type { StoryElement, StoryPhaseProps, StorySlide } from "@/types/story";

import welcome from "@/assets/put-in-order/welcome.mp3";
import ask from "@/assets/put-in-order/ask.mp3";
import aid from "@/assets/put-in-order/aid.mp3";
import breath from "@/assets/put-in-order/breath.mp3";
import check from "@/assets/put-in-order/check.mp3";
import hint from "@/assets/put-in-order/hint.mp3";
import model from "@/assets/put-in-order/model.mp3";
import praise from "@/assets/put-in-order/praise.mp3";
import retry from "@/assets/put-in-order/retry.mp3";
import character from "@/assets/put-in-order/character.mp3";
import place from "@/assets/put-in-order/place.mp3";
import problem from "@/assets/put-in-order/problem.mp3";
import feeling from "@/assets/put-in-order/feeling.mp3";
import action from "@/assets/put-in-order/action.mp3";
import result from "@/assets/put-in-order/result.mp3";

const prompts = { welcome, ask, aid, breath, check, hint, model, praise, retry };
const labels = { character, place, problem, emotion: feeling, action, result };

export type Prompt = keyof typeof prompts;
type Track = Prompt | StorySlide | StoryElement;
type Source = Prompt | "story" | `picture-${number}`;

function isElement(track: StoryElement | Prompt): track is StoryElement {
  return track in labels;
}

function clearPlayer(player: HTMLAudioElement | null) {
  if (!player) return;
  player.onended = player.onerror = player.ontimeupdate = null;
  player.pause();
}

// One player for the whole activity, including the six original narrated pages.
// Reusing it lets a single tap play a queue on touch devices.
export function useOrderAudio(
  slides: StorySlide[],
  speed: StoryPhaseProps["ttsSpeed"],
  sound: boolean,
) {
  const [automatic, setAutomatic] = useState(sound);
  const audio = useRef<HTMLAudioElement | null>(null);
  const generation = useRef(0);
  const urls = useRef(new Map<string, string | null>());
  const [active, setActive] = useState<Source | null>(null);
  const [highlight, setHighlight] = useState<StoryElement | null>(null);
  const [page, setPage] = useState(slides[0]);
  const [paused, setPaused] = useState(false);
  const [ended, setEnded] = useState(false);
  const [error, setError] = useState(false);

  const cancelPlayback = useCallback(() => {
    generation.current++;
    clearPlayer(audio.current);
  }, []);

  useEffect(() => {
    // Resolve beforehand so the first play can run in the tap event itself.
    for (const slide of slides) {
      getClipUrl(slide.text)
        .then((url) => urls.current.set(slide.text, url))
        .catch(() => urls.current.set(slide.text, null));
    }
    function onHidden() {
      if (document.hidden && audio.current && !audio.current.paused) {
        audio.current.pause();
        setPaused(true);
      }
    }
    document.addEventListener("visibilitychange", onHidden);
    return () => {
      document.removeEventListener("visibilitychange", onHidden);
      cancelPlayback();
    };
  }, [slides, cancelPlayback]);

  function stop() {
    cancelPlayback();
    setActive(null);
    setHighlight(null);
    setPaused(false);
    setEnded(false);
    setError(false);
  }

  function fail(token: number) {
    if (generation.current !== token) return;
    stop();
    setError(true);
  }

  function play(source: Source, tracks: Track[], auto = false) {
    stop();
    if (auto ? !automatic : source === active && source !== "story" && !paused) return;
    stopCoinReward();
    const token = generation.current;
    const player = (audio.current ??= new Audio());
    setActive(source);

    function playAt(index: number) {
      if (generation.current !== token) return;
      const track = tracks[index];
      let url: string | null | undefined;
      player.ontimeupdate = null;
      if (typeof track !== "string") {
        if (source === "story") setPage(track);
        setHighlight(track.story_element);
        url = urls.current.get(track.text);
      } else if (isElement(track)) {
        setHighlight(track);
        url = labels[track];
      } else {
        url = prompts[track];
        if (track === "hint") setHighlight("problem");
        if (track === "model") {
          setHighlight("emotion");
          // Time in the recording where "Then he asked ..." begins.
          player.ontimeupdate = () =>
            setHighlight(player.currentTime >= 2.73 ? "action" : "emotion");
        }
      }
      if (!url) {
        fail(token);
        return;
      }
      player.onended = () => {
        if (generation.current !== token) return;
        if (index + 1 < tracks.length) {
          playAt(index + 1);
          return;
        }
        stop();
        if (source === "story") setEnded(true);
      };
      player.onerror = () => fail(token);
      player.src = url;
      player.playbackRate = speedToRate(speed ?? "normal");
      player.play().catch(() => fail(token));
    }
    playAt(0);
  }

  function prompt(name: Prompt, auto = false) {
    play(name, name === "praise" ? ["praise", "model"] : [name], auto);
  }

  function toggleVoice() {
    if (automatic) stop();
    setAutomatic(!automatic);
  }

  function toggleReplay() {
    const player = audio.current;
    if (!player || active !== "story") {
      play("story", ended ? slides : slides.slice(slides.indexOf(page)));
    } else if (paused) {
      const token = generation.current;
      setPaused(false);
      player.play().catch(() => fail(token));
    } else {
      player.pause();
      setPaused(true);
    }
  }

  return {
    automatic,
    toggleVoice,
    stop,
    prompt,
    play,
    toggleReplay,
    active,
    highlight,
    page,
    paused,
    ended,
    error,
  };
}
