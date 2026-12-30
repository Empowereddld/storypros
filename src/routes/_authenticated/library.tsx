import { enterRoom } from "@/components/empowered/village/useRoomEntrance";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { LibraryScreen } from "@/components/empowered/LibraryScreen";

export const Route = createFileRoute("/_authenticated/library")({
  head: () => {
    const title = "Story Portal | Story Pros";
    const description = "Choose a story with Dan, Daria, and their friends.";
    return {
      meta: [
        { title },
        { name: "description", content: description },
        { property: "og:title", content: title },
        { property: "og:description", content: description },
        { property: "og:type", content: "website" },
        { name: "twitter:card", content: "summary_large_image" },
      ],
    };
  },
  component: LibraryPage,
});

function LibraryPage() {
  const navigate = useNavigate();
  return (
    <LibraryScreen
      onBack={() => enterRoom(() => navigate({ to: "/home" }))}
      onStart={(storyId) =>
        enterRoom(() => navigate({ to: "/story/$storyId", params: { storyId } }))
      }
    />
  );
}
