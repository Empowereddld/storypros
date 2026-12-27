import { ArrowLeft, RotateCcw, Volume2, VolumeX } from "lucide-react";
import "./activity-header.css";

// Guided stories already have a Brain Break header. Standalone games and the
// original story layout share these controls.
export function ActivityHeader({
  title,
  enabled,
  soundLabel = "Automatic voice prompts",
  onToggle,
  onDone,
  onRestart,
}: {
  title: string;
  enabled: boolean;
  soundLabel?: string;
  onToggle: () => void;
  onDone: () => void;
  onRestart?: () => void;
}) {
  return (
    <div className="break-activity-header">
      {onRestart && (
        <button type="button" aria-label="All games" onClick={onDone}>
          <ArrowLeft />
          <span>All games</span>
        </button>
      )}
      <h2>{title}</h2>
      {onRestart && (
        <button type="button" aria-label="Restart" onClick={onRestart}>
          <RotateCcw />
          <span>Restart</span>
        </button>
      )}
      <button type="button" aria-label={soundLabel} aria-pressed={enabled} onClick={onToggle}>
        {enabled ? <Volume2 /> : <VolumeX />}
      </button>
    </div>
  );
}
