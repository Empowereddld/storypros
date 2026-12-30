import { RoomLoading } from "@/components/empowered/village/RoomLoading";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { LibraryScreen } from "@/components/empowered/LibraryScreen";

export const Route = createFileRoute("/_authenticated/library")({
  pendingComponent: RoomLoading,
  pendingMs: 220,
  pendingMinMs: 0,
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
      onBack={() => navigate({ to: "/home" })}
      onStart={(storyId) => navigate({ to: "/story/$storyId", params: { storyId } })}
    />
  );
}
