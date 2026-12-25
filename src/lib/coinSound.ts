// One quiet bell for a completed activity. The soft attack and short decay
// leave room for the story's voices, which can stop the bell at any point.
let context: AudioContext | undefined;
let active: AudioBufferSourceNode | undefined;

let bell: AudioBuffer | undefined;
let generation = 0;

function createBell(audio: AudioContext) {
  const rate = audio.sampleRate;
  const buffer = audio.createBuffer(1, Math.ceil(rate * 0.44), rate);
  const samples = buffer.getChannelData(0);
  // Rounded glass resonance, with a little glint just after the strike.
  for (const [start, hz, level, decay] of [
    [0, 587, 0.083, 0.092],
    [0.003, 1178, 0.016, 0.057],
    [0.072, 880, 0.057, 0.097],
    [0.075, 1761, 0.008, 0.046],
  ]) {
    for (let i = Math.ceil(start * rate); i < samples.length; i++) {
      const t = i / rate - start;
      const fade = Math.min(1, (samples.length - i) / (0.035 * rate));
      samples[i] +=
        level *
        (1 - Math.exp(-t / 0.008)) *
        Math.exp(-t / decay) *
        Math.sin(2 * Math.PI * hz * t) *
        fade;
    }
  }
  return buffer;
}

export function stopCoinReward() {
  generation++;
  const node = active;
  active = undefined;
  if (!node) return;
  try {
    node.stop();
  } catch {
    // A detached audio context should never block the next spoken prompt.
  }
}

export async function playCoinReward() {
  if (typeof window === "undefined" || document.hidden) return;
  try {
    if (localStorage.getItem("storypros_village_sound") === "false") return;
    const Audio =
      window.AudioContext ??
      (window as Window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Audio) return;
    stopCoinReward();
    context ??= new Audio();
    if (context.state !== "running") {
      // Discard late playback if a mobile device waits for another gesture.
      const id = generation;
      const start = performance.now();
      await context.resume();
      if (id !== generation || document.hidden || performance.now() - start > 250) return;
    }

    const node = context.createBufferSource();
    node.buffer = bell ??= createBell(context);
    node.connect(context.destination);
    node.onended = () => {
      node.disconnect();
      if (active === node) active = undefined;
    };
    node.start();
    active = node;
  } catch {
    // A device with no audio output can still show the reward.
  }
}
