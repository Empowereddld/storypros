import { useEffect, useState } from "react";

type AudioState = {
  status: "idle" | "requesting" | "recording" | "paused" | "stopping" | "playing";
  error: string | null;
  clips: number[];
};

type Take = {
  stream?: MediaStream;
  recorder?: MediaRecorder;
  stopTimer?: number;
};

const unavailable = "The mic isn’t available. You can still tell your story out loud.";
const failed = "That didn’t record. Try again or say it out loud.";

function recorderOptions(): MediaRecorderOptions {
  const formats = ["audio/webm;codecs=opus", "audio/mp4", "audio/webm", "audio/ogg;codecs=opus"];
  const mimeType = formats.find((type) => MediaRecorder.isTypeSupported?.(type));
  return mimeType ? { mimeType } : {};
}

// One private session per mounted retell. Only clip keys reach React state.
// Key 0 is the original story, followed by the added details in recording order.
function createSession(update: (state: AudioState) => void) {
  const clips = new Map<number, Blob>();
  let take: Take | null = null;
  let player: HTMLAudioElement | null = null;
  let playbackUrl: string | undefined;

  function report(status: AudioState["status"], error: string | null = null) {
    update({ status, error, clips: [...clips.keys()] });
  }

  function releaseMic() {
    if (!take) return;
    const { recorder, stream, stopTimer } = take;
    take = null;
    window.clearTimeout(stopTimer);
    if (recorder) {
      recorder.ondataavailable = recorder.onerror = recorder.onstop = null;
      if (recorder.state !== "inactive") {
        try {
          recorder.stop();
        } catch {
          // An interrupted device may already be stopping.
        }
      }
    }
    stream?.getTracks().forEach((track) => track.stop());
  }

  function cancelRecording() {
    if (!take) return;
    releaseMic();
    report("idle");
  }

  function releasePlayer() {
    if (!player) return;
    player.onended = player.onerror = null;
    player.pause();
    player.removeAttribute("src");
    player.load();
    player = null;
    if (playbackUrl) URL.revokeObjectURL(playbackUrl);
    playbackUrl = undefined;
  }

  function stopPlayback() {
    if (!player) return;
    releasePlayer();
    report("idle");
  }

  async function start(key: number) {
    if (take || document.hidden) return;
    releasePlayer();
    const current: Take = {};
    take = current;
    report("requesting");

    function fail() {
      if (take !== current) return;
      releaseMic();
      report("idle", current.recorder ? failed : unavailable);
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      // A permission dialog may outlive the activity or a cancelled attempt.
      if (take !== current) {
        stream.getTracks().forEach((track) => track.stop());
        return;
      }
      current.stream = stream;
      if (document.hidden) return cancelRecording();
      const recorder = new MediaRecorder(stream, recorderOptions());
      current.recorder = recorder;
      const chunks: Blob[] = [];
      recorder.ondataavailable = ({ data }) => {
        if (data.size) chunks.push(data);
      };
      recorder.onerror = fail;
      recorder.onstop = () => {
        if (take !== current) return;
        if (!chunks.length) return fail();
        const blob = new Blob(chunks, { type: recorder.mimeType || chunks[0].type });
        releaseMic();
        // A failed or cancelled redo leaves the previous take intact.
        if (key !== 0) clips.delete(key);
        clips.set(key, blob);
        report("idle");
      };
      recorder.start();
      report("recording");
    } catch {
      fail();
    }
  }

  function stop() {
    if (!take?.recorder || take.stopTimer !== undefined) return;
    const current = take;
    function fail() {
      if (take !== current) return;
      releaseMic();
      report("idle", failed);
    }
    report("stopping");
    // Don't leave the activity locked if a browser fails to flush the last chunk.
    current.stopTimer = window.setTimeout(fail, 5000);
    try {
      take.recorder.stop();
      current.stream?.getTracks().forEach((track) => track.stop());
    } catch {
      fail();
    }
  }

  // Mute at the source as well as pausing the recorder. A hint must never
  // enter a child's take, even on browsers that queue the recorder's events.
  function pause() {
    const recorder = take?.recorder;
    if (!recorder || recorder.state !== "recording" || take?.stopTimer !== undefined) return;
    for (const track of recorder.stream.getAudioTracks()) track.enabled = false;
    try {
      recorder.pause();
      report("paused");
    } catch {
      // Preserve what was recorded if a device can't pause in place.
      stop();
    }
  }

  function resume() {
    const recorder = take?.recorder;
    if (
      !recorder ||
      recorder.state !== "paused" ||
      take?.stopTimer !== undefined ||
      document.hidden
    )
      return;
    try {
      recorder.resume();
      for (const track of recorder.stream.getAudioTracks()) track.enabled = true;
      report("recording");
    } catch {
      stop();
    }
  }

  function play(key?: number) {
    if (take || document.hidden) return;
    const queue = key === undefined ? [...clips.keys()] : [key];
    if (!queue.length || !clips.has(queue[0])) return;
    releasePlayer();
    const audio = new Audio();
    player = audio;
    report("playing");

    function fail() {
      if (player !== audio) return;
      releasePlayer();
      report("idle", "That didn’t play. Try again or keep going.");
    }

    // Reuse one player so touch browsers can continue into the extra clips.
    function next() {
      if (player !== audio) return;
      const id = queue.shift();
      const clip = id === undefined ? undefined : clips.get(id);
      if (!clip) return stopPlayback();
      try {
        if (playbackUrl) URL.revokeObjectURL(playbackUrl);
        playbackUrl = URL.createObjectURL(clip);
        audio.src = playbackUrl;
        void audio.play().catch(fail);
      } catch {
        fail();
      }
    }

    audio.onerror = fail;
    audio.onended = next;
    next();
  }

  function remove(key: number) {
    releaseMic();
    releasePlayer();
    clips.delete(key);
    report("idle");
  }

  function dispose() {
    releaseMic();
    releasePlayer();
    clips.clear();
  }

  function clear() {
    dispose();
    report("idle");
  }

  function onVisibility() {
    if (!document.hidden) return;
    stopPlayback();
    if (take?.recorder) stop();
    else cancelRecording();
  }

  // Requested only by the grown-up export action. No URLs or uploads here.
  function getClips() {
    return [...clips.values()];
  }

  return {
    controls: {
      start,
      pause,
      resume,
      stop,
      play,
      stopPlayback,
      remove,
      clear,
      cancelRecording,
      getClips,
    },
    onVisibility,
    dispose,
  };
}

export function useRetellAudio() {
  const [state, setState] = useState<AudioState>({ status: "idle", clips: [], error: null });
  const [session] = useState(() => createSession(setState));
  const [supported, setSupported] = useState(false);

  useEffect(() => {
    setSupported(typeof MediaRecorder !== "undefined" && !!navigator.mediaDevices?.getUserMedia);
    document.addEventListener("visibilitychange", session.onVisibility);
    window.addEventListener("pagehide", session.controls.clear);
    return () => {
      document.removeEventListener("visibilitychange", session.onVisibility);
      window.removeEventListener("pagehide", session.controls.clear);
      session.dispose();
    };
  }, [session]);

  return { ...state, supported, ...session.controls };
}

export type RetellAudio = ReturnType<typeof useRetellAudio>;
