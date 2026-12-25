/* ─────────────────────────────────────────────
 * Text-to-Speech Service
 * Plays a pre-generated ElevenLabs narrator clip when one exists for the
 * given line; otherwise falls back to the Web Speech API (SpeechSynthesis).
 * Provides speak/stop/isSpeaking functions.
 * ───────────────────────────────────────────── */
import { getClipUrl } from "./storyAudio";
import { stopCoinReward } from "@/lib/coinSound";

export type NarrationPosition = { seconds: number } | { charIndex: number };

export interface TTSOptions {
  onPosition?: (position: NarrationPosition) => void;
  rate: number; // 0.6 = slow, 0.85 = normal, 1.1 = fast
  pitch?: number; // 1.0 default
}

const SPEED_MAP: Record<string, number> = {
  slow: 0.6,
  normal: 0.85,
  fast: 1.1,
};

// A page change can cancel playback while the clip lookup is still pending.
let playbackId = 0;
let currentUtterance: SpeechSynthesisUtterance | null = null;
let currentAudio: HTMLAudioElement | null = null;
let currentAudioFinish: (() => void) | null = null;

/** Check if browser supports speech synthesis */
export function isSupported(): boolean {
  return typeof window !== "undefined" && "speechSynthesis" in window;
}

/** Get a child-friendly voice (prefer female, avoid robotic names) */
function getPreferredVoice(): SpeechSynthesisVoice | null {
  if (!isSupported()) return null;

  const voices = window.speechSynthesis.getVoices();
  if (voices.length === 0) return null;

  // Prefer English voices with friendly names
  const english = voices.filter((v) => v.lang.startsWith("en"));

  // Look for specific good voices
  const preferred = [
    "Samantha",
    "Victoria",
    "Karen",
    "Moira", // macOS/iOS
    "Microsoft Zira",
    "Microsoft Jenny", // Windows
    "Google US English", // Chrome
  ];

  for (const name of preferred) {
    const found = english.find((v) => v.name.includes(name));
    if (found) return found;
  }

  // Fall back to first female-sounding English voice, or just first English
  const female = english.find((v) => /female|woman|girl/i.test(v.name));
  return female ?? english[0] ?? voices[0] ?? null;
}

/** Speak text aloud: plays the generated narrator clip if one exists, else Web Speech */
export async function speak(text: string, options: TTSOptions): Promise<void> {
  stopCoinReward();
  stop();

  const id = playbackId;
  const clipUrl = await getClipUrl(text).catch(() => null);
  if (id !== playbackId) return;
  stopCoinReward();
  if (clipUrl) {
    try {
      await playClip(clipUrl, options);
      return;
    } catch {
      // Clip failed to load/play — fall back to browser TTS below.
    }
  }

  if (id === playbackId) await speakWithBrowserTts(text, options);
}

/** Play a pre-generated narrator clip */
function playClip(url: string, options: TTSOptions): Promise<void> {
  return new Promise((resolve, reject) => {
    const audio = new Audio(url);
    audio.playbackRate = options.rate;

    const finish = () => {
      if (currentAudio !== audio) return;
      currentAudio = null;
      currentAudioFinish = null;
      resolve();
    };

    if (options.onPosition) {
      const report = () => {
        if (currentAudio === audio && !audio.paused)
          options.onPosition?.({ seconds: audio.currentTime });
      };
      audio.onplaying = report;
      audio.ontimeupdate = report;
    }
    audio.onended = finish;
    currentAudioFinish = finish;

    audio.onerror = () => {
      if (currentAudio !== audio) return;
      currentAudio = null;
      currentAudioFinish = null;
      reject(new Error("Audio clip playback failed"));
    };

    currentAudio = audio;
    audio.play().catch((err) => {
      if (currentAudio !== audio) return;
      currentAudio = null;
      currentAudioFinish = null;
      reject(err);
    });
  });
}

/** Speak text aloud via the Web Speech API */
function speakWithBrowserTts(text: string, options: TTSOptions): Promise<void> {
  return new Promise((resolve, reject) => {
    if (!isSupported()) {
      resolve();
      return;
    }

    const utterance = new SpeechSynthesisUtterance(text);
    utterance.rate = options.rate;
    utterance.pitch = options.pitch ?? 1.0;

    const voice = getPreferredVoice();
    if (voice) utterance.voice = voice;

    if (options.onPosition) {
      const report = (event: SpeechSynthesisEvent) => {
        if (currentUtterance === utterance) options.onPosition?.({ charIndex: event.charIndex });
      };
      utterance.onstart = report;
      utterance.onboundary = report;
    }
    utterance.onend = () => {
      if (currentUtterance === utterance) currentUtterance = null;
      resolve();
    };

    utterance.onerror = (event) => {
      if (currentUtterance === utterance) currentUtterance = null;
      // "interrupted" is expected when we call stop()
      if (event.error === "interrupted" || event.error === "canceled") {
        resolve();
      } else {
        reject(new Error(`TTS error: ${event.error}`));
      }
    };

    currentUtterance = utterance;
    window.speechSynthesis.speak(utterance);
  });
}

/** Convert speed label to rate number */
export function speedToRate(speed: "slow" | "normal" | "fast"): number {
  return SPEED_MAP[speed] ?? 0.85;
}

/** Stop any current speech */
export function stop(): void {
  playbackId++;
  if (currentAudio) {
    currentAudio.pause();
    currentAudio.currentTime = 0;
  }
  if (currentAudioFinish) {
    const finish = currentAudioFinish;
    currentAudioFinish = null;
    finish();
  }
  if (isSupported()) {
    window.speechSynthesis.cancel();
  }
  currentUtterance = null;
}

/** Check if currently speaking */
export function isSpeaking(): boolean {
  if (currentAudio && !currentAudio.paused) return true;
  if (!isSupported()) return false;
  return window.speechSynthesis.speaking;
}

/** Preload voices (some browsers need this) */
export function preloadVoices(): void {
  if (!isSupported()) return;
  window.speechSynthesis.getVoices();
  // Chrome loads voices asynchronously
  window.speechSynthesis.onvoiceschanged = () => {
    window.speechSynthesis.getVoices();
  };
}
