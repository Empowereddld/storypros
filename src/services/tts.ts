/* ─────────────────────────────────────────────
 * Text-to-Speech Service
 * Plays a pre-generated ElevenLabs narrator clip when one exists for the
 * given line; otherwise falls back to the Web Speech API (SpeechSynthesis).
 * Provides speak/stop/isSpeaking functions.
 * ───────────────────────────────────────────── */
// Keep the clip manifest off entry routes. Warm it at the first listening
// control, without fetching any audio bytes or starting playback.
const loadClips = () => import("./storyAudio");

export interface TTSOptions {
  rate: number; // 0.6 = slow, 0.85 = normal, 1.1 = fast
  pitch?: number;
  onPlaying?: () => void;
  onInterrupt?: () => void; // 1.0 default
}

const SPEED_MAP: Record<string, number> = {
  slow: 0.6,
  normal: 0.85,
  fast: 1.1,
};

let request = 0;
let release: (() => void) | undefined;
let interrupt: (() => void) | undefined;
let active = false;
export function ownsChannel(id: number) {
  return request === id;
}
export function claimChannel(cancel: () => void) {
  stop();
  release = cancel;
  return request;
}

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
  stop();
  const mine = request;
  if (document.hidden) return;
  interrupt = options.onInterrupt;
  const playing = () => {
    if (mine !== request) return;
    active = true;
    options.onPlaying?.();
  };
  try {
    const clip = await loadClips()
      .then(({ getClipUrl }) => (mine === request ? getClipUrl(text) : null))
      .catch(() => null);
    if (mine !== request) return;
    if (clip) {
      try {
        await new Promise<void>((resolve, reject) => {
          const audio = new Audio(clip);
          audio.playbackRate = options.rate;
          const done = (failed = false) => {
            if (release !== cancel) return;
            release = undefined;
            audio.onended = audio.onerror = audio.onplaying = null;
            if (failed) reject(new Error("Audio clip playback failed"));
            else resolve();
          };
          const cancel = () => {
            audio.pause();
            done();
            audio.removeAttribute("src");
            audio.load();
          };
          release = cancel;
          audio.onplaying = playing;
          audio.onended = () => done();
          audio.onerror = () => done(true);
          audio.play().catch(() => done(true));
        });
        return;
      } catch {
        if (mine !== request) return;
      }
    }
    if (!isSupported()) return;
    await new Promise<void>((resolve, reject) => {
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.rate = options.rate;
      utterance.pitch = options.pitch ?? 1;
      const voice = getPreferredVoice();
      if (voice) utterance.voice = voice;
      const finish = (error?: string) => {
        if (release !== cancel) return;
        release = undefined;
        utterance.onstart = utterance.onend = utterance.onerror = null;
        if (error && error !== "interrupted" && error !== "canceled")
          reject(new Error(`TTS error: ${error}`));
        else resolve();
      };
      const cancel = () => finish();
      release = cancel;
      utterance.onstart = playing;
      utterance.onend = cancel;
      utterance.onerror = (event) => finish(event.error);
      window.speechSynthesis.speak(utterance);
    });
  } finally {
    if (request === mine) {
      release = interrupt = undefined;
      active = false;
    }
  }
}

/** Convert speed label to rate number */
export function speedToRate(speed: "slow" | "normal" | "fast"): number {
  return SPEED_MAP[speed] ?? 0.85;
}

/** Stop any current speech */
export function stop(): void {
  request++;
  active = false;
  const cancel = release;
  const notify = interrupt;
  interrupt = undefined;
  cancel?.();
  release = undefined;
  if (isSupported()) window.speechSynthesis.cancel();
  notify?.();
}
export function isSpeaking(): boolean {
  return active || !!release || !!interrupt || (isSupported() && window.speechSynthesis.speaking);
}
export function preloadVoices(): void {
  void loadClips().catch(() => undefined);
  if (isSupported()) window.speechSynthesis.getVoices();
}
