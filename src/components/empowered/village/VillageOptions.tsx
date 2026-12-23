import { useAuth } from "@/contexts/AuthContext";
import { useStoryClues, saveStoryClues } from "@/services/storyClues";
import { Lightbulb, Volume2, Wind } from "lucide-react";
import { DialogDescription } from "@/components/ui/dialog";
import { Switch } from "@/components/ui/switch";
import type { useVillageSettings } from "./useVillageSettings";

export function VillageOptions({
  sound,
  toggleSound,
  reduce,
  systemReduce,
  setQuietMotion,
}: ReturnType<typeof useVillageSettings>) {
  const { activeChild } = useAuth();
  const clues = useStoryClues(activeChild?.id ?? "demo");
  return (
    <>
      <label className="flex min-h-12 items-center gap-3 font-bold">
        <Volume2 /> Sound effects
        <Switch className="ml-auto" checked={sound} onCheckedChange={toggleSound} />
      </label>
      <label className="flex min-h-12 items-center gap-3 font-bold">
        <Wind /> Reduce motion
        <Switch
          className="ml-auto"
          checked={reduce}
          disabled={systemReduce}
          onCheckedChange={setQuietMotion}
        />
      </label>
      {activeChild && (
        <label className="flex min-h-12 items-center gap-3 font-bold">
          <Lightbulb /> Story Clues
          <Switch
            className="ml-auto"
            aria-label="Story Clues"
            checked={clues}
            onCheckedChange={(value) => saveStoryClues(activeChild.id, value)}
          />
        </label>
      )}
      <DialogDescription>
        {systemReduce && "Your device has reduced motion on. "}You can still tap a speaker to hear
        the words.
      </DialogDescription>
    </>
  );
}
