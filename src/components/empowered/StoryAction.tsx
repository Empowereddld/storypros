import { BookOpen, RotateCcw } from "lucide-react";
import { storyAction, type ContinueInfo } from "@/services/continueStory";

export function StoryAction({ status }: { status: ContinueInfo["status"] }) {
  const Icon = status === "replay" ? RotateCcw : BookOpen;
  return (
    <>
      <Icon aria-hidden />
      {storyAction(status)}
    </>
  );
}
