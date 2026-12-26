import { useEffect, useRef, useState } from "react";
import { AudioButton } from "../../../AudioButton";
import { useListen } from "../../ListenButton";
import { BreakShell } from "../BreakShell";
import { CHOICE_CARDS, COPY, DURATIONS } from "../config";
import { listColouringPages, resolveBreakArt } from "../breakArt";
import { fillRegion } from "../floodFill";
import { Painting } from "./Painting";

const WIDTH = 900;
const HEIGHT = 600;
const COLOURS = [
  "#521d99",
  "#fdc003",
  "#e5484d",
  "#3b82f6",
  "#22a55b",
  "#ff8c42",
  "#ec4899",
  "#111111",
];

function shuffled<T>(items: T[]): T[] {
  const result = [...items];
  for (let i = result.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}

export function ColouringPage({
  onDone,
  ttsSpeed = "normal",
  guided = false,
}: {
  onDone: () => void;
  ttsSpeed?: "slow" | "normal" | "fast";
  guided?: boolean;
}) {
  const [pages] = useState(() => shuffled(listColouringPages()));
  return (
    <BreakShell
      title={CHOICE_CARDS.paint.label}
      titleAudioText={guided ? CHOICE_CARDS.paint.label : COPY.colouring.instruction}
      buddy="daria"
      startImage={resolveBreakArt("break-daria-paint") ?? undefined}
      buddyImage={resolveBreakArt("break-daria-paint") ?? undefined}
      seconds={DURATIONS.creative}
      onDone={onDone}
      ttsSpeed={ttsSpeed}
      guide={guided ? { instruction: COPY.colouring.instruction } : undefined}
    >
      {({ cheer }) =>
        pages.length === 0 ? (
          <Painting onDone={onDone} />
        ) : (
          <ColouringPlay pages={pages} ttsSpeed={ttsSpeed} cheer={cheer} onDone={onDone} />
        )
      }
    </BreakShell>
  );
}

function ColouringPlay({
  pages,
  ttsSpeed,
  cheer,
  onDone,
}: {
  pages: { name: string; src: string }[];
  ttsSpeed: "slow" | "normal" | "fast";
  cheer: (line?: string) => void;
  onDone: () => void;
}) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const maskRef = useRef<Uint8Array | null>(null);
  const history = useRef<Uint8ClampedArray[]>([]);
  const [pageIndex, setPageIndex] = useState(0);
  const [colour, setColour] = useState(COLOURS[0]);
  const [undoCount, setUndoCount] = useState(0);
  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState(false);
  const { toggle } = useListen(ttsSpeed);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    setReady(false);
    setFailed(false);
    history.current = [];
    setUndoCount(0);
    canvas.width = WIDTH;
    canvas.height = HEIGHT;
    const context = canvas.getContext("2d", { willReadFrequently: true });
    if (!context) {
      setFailed(true);
      return;
    }
    const image = new Image();
    image.onload = () => {
      context.clearRect(0, 0, WIDTH, HEIGHT);
      context.fillStyle = "#ffffff";
      context.fillRect(0, 0, WIDTH, HEIGHT);
      context.imageSmoothingEnabled = true;
      context.drawImage(image, 0, 0, WIDTH, HEIGHT);
      const imageData = context.getImageData(0, 0, WIDTH, HEIGHT);
      const mask = new Uint8Array(WIDTH * HEIGHT);
      for (let pixel = 0; pixel < mask.length; pixel += 1) {
        const offset = pixel * 4;
        const luminance =
          imageData.data[offset] * 0.299 +
          imageData.data[offset + 1] * 0.587 +
          imageData.data[offset + 2] * 0.114;
        const line = luminance < 128;
        mask[pixel] = line ? 1 : 0;
        const value = line ? 0 : 255;
        imageData.data[offset] = value;
        imageData.data[offset + 1] = value;
        imageData.data[offset + 2] = value;
        imageData.data[offset + 3] = 255;
      }
      maskRef.current = mask;
      context.putImageData(imageData, 0, 0);
      setReady(true);
    };
    image.onerror = () => setFailed(true);
    image.src = pages[pageIndex].src;
    return () => {
      image.onload = null;
      image.onerror = null;
    };
  }, [pages, pageIndex]);

  const fillAtPointer = (event: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    const mask = maskRef.current;
    const context = canvas?.getContext("2d", { willReadFrequently: true });
    if (!canvas || !mask || !context || !ready) return;
    const bounds = canvas.getBoundingClientRect();
    const x = Math.max(
      0,
      Math.min(WIDTH - 1, Math.floor(((event.clientX - bounds.left) * WIDTH) / bounds.width)),
    );
    const y = Math.max(
      0,
      Math.min(HEIGHT - 1, Math.floor(((event.clientY - bounds.top) * HEIGHT) / bounds.height)),
    );
    const current = context.getImageData(0, 0, WIDTH, HEIGHT);
    const snapshot = new Uint8ClampedArray(current.data);
    const red = Number.parseInt(colour.slice(1, 3), 16);
    const green = Number.parseInt(colour.slice(3, 5), 16);
    const blue = Number.parseInt(colour.slice(5, 7), 16);
    if (!fillRegion(current.data, WIDTH, HEIGHT, mask, x, y, [red, green, blue, 255])) return;
    history.current = [...history.current.slice(-4), snapshot];
    setUndoCount(history.current.length);
    context.putImageData(current, 0, 0);
    cheer(COPY.colouring.youFilled);
  };

  const undo = () => {
    const snapshot = history.current.pop();
    const context = canvasRef.current?.getContext("2d");
    if (!snapshot || !context) return;
    const restored = context.createImageData(WIDTH, HEIGHT);
    restored.data.set(snapshot);
    context.putImageData(restored, 0, 0);
    setUndoCount(history.current.length);
  };

  const nextPage = () => setPageIndex((index) => (index + 1) % pages.length);

  if (failed) return <Painting onDone={onDone} />;

  return (
    <div className="colouring-board flex w-full flex-col items-center gap-2">
      <div className="flex items-center justify-center gap-2 text-center text-sm font-extrabold text-ink">
        <span>{COPY.colouring.instruction}</span>
        <AudioButton
          ariaLabel={COPY.listen(COPY.colouring.instruction)}
          onClick={() => void toggle(COPY.colouring.instruction)}
          size="sm"
          className="min-h-14 min-w-14"
        />
      </div>
      <canvas
        ref={canvasRef}
        onPointerDown={fillAtPointer}
        aria-label={COPY.colouring.pageLabel(pageIndex + 1)}
        className="aspect-[3/2] w-full max-w-[700px] rounded-[20px] border-2 border-accent bg-white shadow-card touch-none"
        style={{ touchAction: "none" }}
      />
      <div className="paint-palette flex flex-wrap justify-center gap-2">
        {COLOURS.map((swatch) => (
          <button
            key={swatch}
            type="button"
            onClick={() => setColour(swatch)}
            aria-label={COPY.colouring.useColour(swatch)}
            aria-pressed={colour === swatch}
            className={`h-14 w-14 rounded-full border-2 transition-transform active:scale-90 ${colour === swatch ? "border-primary ring-4 ring-primary/30" : "border-ink/15"}`}
            style={{ backgroundColor: swatch }}
          />
        ))}
      </div>
      <div className="flex flex-wrap justify-center gap-2">
        <button
          type="button"
          disabled={undoCount === 0}
          onClick={undo}
          className="min-h-14 rounded-2xl border-2 border-accent px-5 font-bold text-primary disabled:opacity-50"
        >
          {COPY.colouring.undo}
        </button>
        <button
          type="button"
          onClick={nextPage}
          className="min-h-14 rounded-2xl bg-secondary px-5 font-bold text-primary"
        >
          {COPY.colouring.nextPicture}
        </button>
      </div>
      {!ready && <p className="sr-only">{COPY.colouring.loading}</p>}
    </div>
  );
}
