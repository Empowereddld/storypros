import { RoomLoading } from "@/components/empowered/village/RoomLoading";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { RedirectOnce } from "@/components/empowered/RedirectOnce";
import { StoryEngine } from "@/components/empowered/phases";
import { StoryErrorBoundary } from "@/components/empowered/ErrorBoundary";
import { getStory } from "@/services/stories";
import { canAccessStory } from "@/services/subscription";
import { useAuth } from "@/contexts/AuthContext";

export const Route = createFileRoute("/_authenticated/story/$storyId")({
  pendingComponent: RoomLoading,
  pendingMs: 220,
  pendingMinMs: 0,
  head: ({ params }) => {
    const story = getStory(params.storyId);
    const title = `${story?.title ?? "Story"} | Story Pros`;
    const description =
      story?.recap ?? "Read, explore new words, and retell a story with Story Pros.";
    return {
      meta: [
        { title },
        { name: "description", content: description },
        { property: "og:title", content: title },
        { property: "og:description", content: description },
        { property: "og:type", content: "article" },
        { name: "twitter:card", content: "summary_large_image" },
      ],
    };
  },
  component: StoryPage,
});

function StoryPage() {
  const { storyId } = Route.useParams();
  const navigate = useNavigate();
  const { activeChild, children } = useAuth();
  const childId = activeChild?.id ?? children[0]?.id ?? "";
  const story = getStory(storyId);

  if (!story) {
    return <RedirectOnce to="/home" />;
  }
  if (!canAccessStory(childId, storyId)) {
    return <RedirectOnce to="/paywall" search={{ storyId }} />;
  }

  const finish = () => navigate({ to: "/library", replace: true });

  return (
    <StoryErrorBoundary onReset={finish} context="story-engine">
      <StoryEngine storyData={story} onFinish={finish} />
    </StoryErrorBoundary>
  );
}
