import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties,
  type ReactNode,
} from "react";
import { Check, Download, Image as Pictures, Undo2, ZoomIn, ZoomOut } from "lucide-react";
import wave from "@/assets/daria-waving.webp";
import pose from "@/assets/brain-breaks/dance-daria-3.webp";
import { PaintArt } from "./PaintArt";
import { paintPictures, palette, type PaintColour, type Fills } from "./paintPictures";

const colours = Object.keys(palette) as PaintColour[];
const tilts = [-8, 6, -4, 8, 4, -6, 4, -8];

export function Swatches({
  selected,
  onPick,
}: {
  selected?: PaintColour;
  onPick?: (colour: PaintColour) => void;
}) {
  return (
    <div className="swatches" role="group" aria-label="Paint colours">
      {colours.map((colour, i) => (
        <button
          key={colour}
          className="dot"
          disabled={!onPick}
          style={{ "--c": palette[colour], "--rot": tilts[i] + "deg" } as CSSProperties}
          aria-label={colour}
          aria-pressed={selected === colour}
          onClick={() => onPick?.(colour)}
        >
          <span>
            <Check aria-hidden strokeWidth={3.3} />
          </span>
        </button>
      ))}
    </div>
  );
}

type Props = {
  index: number;
  fills: Fills;
  selected: PaintColour;
  listen: ReactNode;
  onPick: (colour: PaintColour) => void;
  onFill: (part: string) => void;
  onUndo: () => void;
  onGallery: () => void;
  onFinish: () => void;
};

export function ColouringPage({
  index,
  fills,
  selected,
  listen,
  onPick,
  onFill,
  onUndo,
  onGallery,
  onFinish,
}: Props) {
  const sheet = useRef<HTMLDivElement>(null);
  const [zoom, setZoom] = useState(false);
  const [happy, setHappy] = useState(false);
  const count = Object.keys(fills).length;

  useLayoutEffect(() => {
    const frame = sheet.current;
    if (frame && zoom)
      frame.scrollTo(
        (frame.scrollWidth - frame.clientWidth) / 2,
        (frame.scrollHeight - frame.clientHeight) / 2,
      );
    else frame?.scrollTo(0, 0);
  }, [zoom]);

  useEffect(() => {
    if (!happy) return;
    const timer = setTimeout(() => setHappy(false), 1500);
    return () => clearTimeout(timer);
  }, [happy]);

  return (
    <div className="paintView">
      <div className="cue">
        <span className="portrait">
          <img src={happy ? pose : wave} alt="" />
        </span>
        <h3>
          Pick a colour. <br />
          Then tap your picture.
        </h3>
        {listen}
        <button
          className="speak zoom"
          aria-label={zoom ? "Zoom out" : "Zoom in"}
          onClick={() => setZoom(!zoom)}
        >
          {zoom ? <ZoomOut className="ic" aria-hidden /> : <ZoomIn className="ic" aria-hidden />}
        </button>
      </div>
      <div ref={sheet} id="sheet" className={zoom ? "paper big" : "paper"}>
        <PaintArt
          index={index}
          fills={fills}
          onFill={(part) => {
            if (fills[part] === selected) return;
            if (!fills[part] && (!count || (count + 1) % 4 === 0)) setHappy(true);
            onFill(part);
          }}
        />
      </div>
      <Swatches selected={selected} onPick={onPick} />
      <div className="tools">
        <button className="btn outline" onClick={onGallery}>
          <Pictures className="ic" aria-hidden />
          Pictures
        </button>
        <button className="btn outline" disabled={!count} onClick={onUndo}>
          <Undo2 className="ic" aria-hidden />
          Undo
        </button>
        <button className="btn main" onClick={onFinish}>
          <Check className="ic" aria-hidden />
          I’m done
        </button>
      </div>
    </div>
  );
}

// Rasterise just the finished SVG. Keep the file on this device and release both
// local URLs on exit. The second link allows long-press saving on mobile Safari.
export function SavePainting({
  index,
  artwork,
}: {
  index: number;
  artwork: { current: HTMLDivElement | null };
}) {
  const [file, setFile] = useState("");
  const [failed, setFailed] = useState(false);
  const [showLink, setShowLink] = useState(false);

  useEffect(() => {
    const drawing = artwork.current?.querySelector("svg")?.cloneNode(true) as
      SVGSVGElement | undefined;
    if (!drawing) return;
    const canvas = document.createElement("canvas");
    canvas.width = 1920;
    canvas.height = 1360;
    drawing.setAttribute("width", String(canvas.width));
    drawing.setAttribute("height", String(canvas.height));
    const svg = new Blob([new XMLSerializer().serializeToString(drawing)], {
      type: "image/svg+xml;charset=utf-8",
    });
    const src = URL.createObjectURL(svg);
    const img = new Image();
    let active = true;
    let url = "";
    img.onload = () => {
      if (!active) return;
      const context = canvas.getContext("2d");
      if (!context) {
        setFailed(true);
        return;
      }
      context.fillStyle = "white";
      context.fillRect(0, 0, canvas.width, canvas.height);
      context.drawImage(img, 0, 0);
      canvas.toBlob((blob) => {
        if (!active) return;
        if (!blob) {
          setFailed(true);
          return;
        }
        url = URL.createObjectURL(blob);
        setFile(url);
      }, "image/png");
    };
    img.onerror = () => {
      if (active) setFailed(true);
    };
    img.src = src;
    return () => {
      active = false;
      img.onload = img.onerror = null;
      URL.revokeObjectURL(src);
      if (url) URL.revokeObjectURL(url);
    };
  }, [artwork]);

  useEffect(() => {
    if (!showLink) return;
    const timer = setTimeout(() => setShowLink(false), 20000);
    return () => clearTimeout(timer);
  }, [showLink]);

  return (
    <>
      <button
        className="btn outline"
        disabled={!file}
        onClick={() => {
          if (!file) return;
          const link = document.createElement("a");
          link.href = file;
          link.download = "My-" + paintPictures[index].name.replaceAll(" ", "-") + ".png";
          document.body.append(link);
          link.click();
          link.remove();
          setShowLink(true);
        }}
      >
        <Download className="ic" aria-hidden />
        {failed ? "Couldn’t save" : "Save my picture"}
      </button>
      {showLink && (
        <div id="status" role="status">
          <a href={file} target="_blank" rel="noopener">
            Open my picture
          </a>
        </div>
      )}
    </>
  );
}
