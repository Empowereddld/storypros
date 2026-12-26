import { useEffect, useState } from "react";
import { Download, ChevronLeft } from "lucide-react";
import { ParentGate } from "../../ParentGate";
import type { RetellAudio } from "../useRetellAudio";
import { makeRetellDownload } from "./makeRetellDownload";
import { label } from "./lesson";

interface Props {
  audio: RetellAudio;
  back: () => void;
}

export function SaveRecording({ audio, back }: Props) {
  return (
    <div className="pc-gate">
      <ParentGate singleUse onCancel={back} message="A grown-up can save a copy of this recording.">
        <LocalFiles audio={audio} back={back} />
      </ParentGate>
    </div>
  );
}

type RecordingFile = { url: string; name: string; title: string };

function LocalFiles({ audio: { getClips, clips }, back }: Props) {
  const [files, setFiles] = useState<RecordingFile[] | null>(null);
  useEffect(() => {
    const abort = new AbortController();
    const links: RecordingFile[] = [];
    function dispose() {
      abort.abort();
      for (const file of links) URL.revokeObjectURL(file.url);
    }
    async function prepare() {
      const takes = getClips();
      try {
        const { blob, extension } = await makeRetellDownload(takes, abort.signal);
        if (abort.signal.aborted) return;
        links.push({
          url: URL.createObjectURL(blob),
          name: "dan-and-the-paper-cut." + extension,
          title: "Download recording",
        });
      } catch {
        // Some mobile browsers can play a recording but can't decode it for
        // conversion. Keep every clip available without uploading it.
        if (abort.signal.aborted) return;
        const formats: Record<string, string> = {
          "audio/webm": "webm",
          "audio/ogg": "ogg",
          "audio/mp4": "m4a",
          "audio/aac": "aac",
        };
        takes.forEach((take, i) => {
          const ext = formats[take.type.split(";")[0]] ?? "audio";
          links.push({
            url: URL.createObjectURL(take),
            name: "dan-and-the-paper-cut-" + (i + 1) + "." + ext,
            title: i === 0 ? "Download story" : "Download " + label(clips[i] - 1) + " detail",
          });
        });
      }
      setFiles(links);
    }
    void prepare();
    window.addEventListener("pagehide", dispose);
    return () => {
      window.removeEventListener("pagehide", dispose);
      dispose();
    };
  }, [getClips, clips]);
  return (
    <section className="pc-files">
      <h2>Save to device</h2>
      <p>
        This file contains your child’s voice. Story Pros won’t receive it. It stays in your chosen
        folder, which may sync to other devices.
      </p>
      {files === null ? (
        <p role="status">Preparing audio on this device…</p>
      ) : (
        <>
          {files.length > 1 ? (
            <p>This browser needs separate files. Download each part below.</p>
          ) : (
            clips.length > 1 && <p>The story plays first, then the added recordings.</p>
          )}
          {files.map((file) => (
            <a key={file.name} download={file.name} href={file.url} className="pc-btn pc-primary">
              <Download />
              {file.title}
            </a>
          ))}
          <p>If audio opens on iPhone or iPad, tap Share, then Save to Files.</p>
        </>
      )}
      <button className="pc-link" onClick={back}>
        <ChevronLeft />
        Back to Story Check
      </button>
    </section>
  );
}
