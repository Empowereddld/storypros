import { createFileRoute, notFound } from "@tanstack/react-router";
import { Village } from "../showcase/Village";
import { StoryEngine } from "@/components/empowered/phases";
import { StoryErrorBoundary } from "@/components/empowered/ErrorBoundary";
import { useAuth } from "@/contexts/AuthContext";
import { canAccessStory } from "@/services/subscription";
import { getCheckpoint } from "@/services/checkpoint";
import { books } from "@/showcase/doorways";

function ReviewVillage() {
  const { profile, activeChild, loading } = useAuth();
  if (loading) return null;
  if (!profile?.isDemo || !activeChild) return <Village />;
  return (
    <Village
      key={activeChild.id}
      hasLessonSave={(index) => Boolean(getCheckpoint(activeChild.id, books[index].id))}
      lesson={(index, leave) => {
        const story = books[index];
        if (!canAccessStory(activeChild.id, story.id)) throw notFound();
        return (
          <div className="story-shell h-dvh" data-lesson={story.id}>
            <div className="route-entry h-full">
              <StoryErrorBoundary onReset={() => leave()} context="story-engine">
                <StoryEngine
                  key={story.id}
                  storyData={story}
                  onFinish={(results) => {
                    const quiz = results?.find((r) => r.phase === "comprehension");
                    if (!quiz) {
                      leave();
                      return;
                    }
                    const missed = new Set(
                      quiz.attempts.filter((a) => !a.is_correct).map((a) => a.question_index),
                    );
                    leave(missed.size);
                  }}
                />
              </StoryErrorBoundary>
            </div>
          </div>
        );
      }}
    />
  );
}
export const Route = createFileRoute("/showcase")({
  ssr: false,
  beforeLoad: () => {
    if (!import.meta.env.DEV && import.meta.env.VITE_PRIVATE_VILLAGE !== "enabled")
      throw notFound();
  },
  head: () => ({
    meta: [
      { title: "Story Village · Story Pros showcase" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: ReviewVillage,
});
