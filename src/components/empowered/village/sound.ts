// Precompute soft sound effects without a recording, download or external service.
const pi2 = Math.PI * 2;
type Effect = "door" | "portal";
const rate = 44100;
function renderSound(type: Effect) {
  const portal = type === "portal";
  const pcm = new Float32Array(Math.round(rate * 1.05));
  let seed = 438;
  const noise = () => (seed = (seed * 16807) % 2147483647) / 1073741824 - 1;
  function add(start: number, duration: number, fn: (t: number) => number) {
    const first = Math.round(start * rate);
    for (let i = first; i < Math.min(pcm.length, first + duration * rate); i++)
      pcm[i] += fn((i - first) / rate);
  }
  function ring(start: number, f: number, a: number, decay: number, attack = 0.005) {
    const dur = Math.min(6 * decay, pcm.length / rate - start);
    add(
      start,
      dur,
      (t) =>
        a *
        (1 - Math.exp(-t / attack)) *
        Math.exp(-t / decay) *
        Math.sin(pi2 * f * t) *
        Math.min(1, (dur - t) / 0.024),
    );
  }
  if (!portal) {
    // A latch followed by a quieter, warm wood resonance and a breath of air.
    for (const [at, v] of [
      [0, 0.73],
      [0.06, 1],
    ]) {
      ring(at, 255 + 100 * v, 0.087 * v, 0.023, 0.0016);
      ring(at, 481 + 98 * v, 0.052 * v, 0.012, 0.001);
      ring(at, 923 + 270 * v, 0.019 * v, 0.013, 0.001);
      ring(at, 1756 - 196 * v, 0.014 * v, 0.009, 0.0008);
      let m = 0;
      add(
        at,
        0.06,
        (t) =>
          (m = m * 0.46 + noise() * 0.54) *
          0.056 *
          v *
          Math.exp(-t / 0.008) *
          (1 - Math.exp(-t / 0.0007)),
      );
    }
    let m = 0,
      h = 0;
    add(0.056, 0.34, (t) => {
      const n = noise();
      m = m * 0.963 + n * 0.037;
      h = h * 0.84 + n * 0.16;
      return 0.027 * (m - h) * Math.sin((Math.PI * t) / 0.34) ** 2;
    });
    add(
      0.067,
      0.223,
      (t) =>
        0.012 *
        Math.sin(pi2 * (318 * t - 153 * t * t) + 0.26 * Math.sin(184 * t)) *
        Math.sin((Math.PI * t) / 0.223) ** 2,
    );
  }
  // One tiny doorbell blossom, a longer two-note sparkle at the Story Portal.
  const at = portal ? 0 : 0.125;
  if (portal) {
    ring(0, 523.25, 0.041, 0.195, 0.018);
    ring(0.092, 659.25, 0.033, 0.166, 0.01);
  }
  ring(portal ? 0.18 : at, portal ? 784 : 698.46, portal ? 0.04 : 0.031, 0.172, 0.008);
  ring(portal ? 0.189 : at + 0.002, portal ? 1570 : 1399, 0.009, 0.11);
  ring(portal ? 0.315 : at + 0.042, 1046.5, portal ? 0.021 : 0.009, 0.117, 0.01);
  return pcm;
}
let ctx: AudioContext | undefined,
  playing: AudioBufferSourceNode | null = null;
export function stopSound() {
  playing?.stop();
  playing = null;
}
export function playSound(type: Effect, wait = 0) {
  try {
    ctx ??= new AudioContext();
    if (ctx.state !== "running") ctx.resume().catch(() => {});
    stopSound();
    const a = renderSound(type);
    const data = ctx.createBuffer(1, a.length, rate);
    data.copyToChannel(a, 0);
    const node = ctx.createBufferSource();
    node.buffer = data;
    node.connect(ctx.destination);
    node.onended = () => {
      if (playing === node) playing = null;
      node.disconnect();
    };
    node.start(ctx.currentTime + wait);
    playing = node;
  } catch {
    /* Navigation still works when sound is blocked. */
  }
}
