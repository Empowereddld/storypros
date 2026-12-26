const sampleRate = 24_000;
const gapBytes = Math.round(0.35 * sampleRate) * 2;

// Bound temporary copies on phones. These limits apply only to WAV conversion,
// never to telling or listening to the story.
const maxInputBytes = 12 * 1024 * 1024;
const maxPcmBytes = 32 * 1024 * 1024;

function wavHeader(dataBytes: number) {
  const header = new DataView(new ArrayBuffer(44));
  function tag(offset: number, text: string) {
    for (let i = 0; i < text.length; i++) header.setUint8(offset + i, text.charCodeAt(i));
  }
  tag(0, "RIFF");
  header.setUint32(4, 36 + dataBytes, true);
  tag(8, "WAVEfmt ");
  header.setUint32(16, 16, true);
  header.setUint16(20, 1, true); // PCM
  header.setUint16(22, 1, true); // mono
  header.setUint32(24, sampleRate, true);
  header.setUint32(28, sampleRate * 2, true);
  header.setUint16(32, 2, true);
  header.setUint16(34, 16, true);
  tag(36, "data");
  header.setUint32(40, dataBytes, true);
  return header;
}

function mono16(audio: AudioBuffer) {
  const channels = Array.from({ length: audio.numberOfChannels }, (_, i) =>
    audio.getChannelData(i),
  );
  const pcm = new DataView(new ArrayBuffer(audio.length * 2));
  for (let i = 0; i < audio.length; i++) {
    let sum = 0;
    for (const channel of channels) sum += channel[i];
    const sample = Math.max(-1, Math.min(1, sum / channels.length));
    pcm.setInt16(i * 2, Math.round(sample * (sample < 0 ? 32768 : 32767)), true);
  }
  return pcm;
}

/** Prepare a local audio file in playback order, without exposing any child or account identifiers. */
export async function makeRetellDownload(
  clips: Blob[],
  signal: AbortSignal,
): Promise<{ blob: Blob; extension: string }> {
  signal.throwIfAborted();
  if (!clips.length || clips.some((clip) => !clip.size)) throw new Error("Missing recording.");

  try {
    if (clips.reduce((sum, clip) => sum + clip.size, 0) > maxInputBytes) {
      throw new Error("Recording too large to decode.");
    }

    // decodeAudioData resamples each clip to this context's rate. Decode one
    // at a time so we never hold every full-size floating-point buffer at once.
    const decoder = new OfflineAudioContext(1, 1, sampleRate);
    const parts: BlobPart[] = [];
    const silence = new Uint8Array(gapBytes);
    let bytes = 0;
    for (const clip of clips) {
      const data = await clip.arrayBuffer();
      signal.throwIfAborted();
      const audio = await decoder.decodeAudioData(data);
      signal.throwIfAborted();
      if (parts.length) {
        parts.push(silence);
        bytes += gapBytes;
      }
      bytes += audio.length * 2;
      if (!audio.length || bytes > maxPcmBytes) throw new Error("Cannot convert recording.");
      parts.push(mono16(audio));
    }
    return {
      blob: new Blob([wavHeader(bytes), ...parts], { type: "audio/wav" }),
      extension: "wav",
    };
  } catch {
    signal.throwIfAborted();
    // Some browsers can play their own recorder output but cannot decode it
    // in Web Audio. Never silently omit an added detail to make a file.
    if (clips.length === 1) {
      const blob = clips[0];
      const formats: Record<string, string> = {
        "audio/mp4": "m4a",
        "audio/webm": "webm",
        "audio/ogg": "ogg",
        "audio/aac": "aac",
      };
      const extension = formats[blob.type.split(";")[0].trim()];
      if (extension) return { blob, extension };
    }
    throw new Error("Could not prepare a single audio file.");
  }
}
