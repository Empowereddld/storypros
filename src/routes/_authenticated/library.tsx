import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { LibraryScreen } from "@/components/empowered/LibraryScreen";

export const Route = createFileRoute("/_authenticated/library")({
  head: () => ({ meta: [
    {"title": "Story Library | Story Pros"},
    {"name": "description", "content": "Browse Story Pros stories with Dan, Daria, and their friends."},
    {"property": "og:title", "content": "Story Library | Story Pros"},
    {"property": "og:description", "content": "Browse Story Pros stories with Dan, Daria, and their friends."},
    {"property": "og:type", "content": "website"},
    {"name": "twitter:card", "content": "summary_large_image"},
  ] }),
  component: LibraryPage,
});

function LibraryPage() {
  const navigate = useNavigate();
  return (
    <LibraryScreen
      onNavigate={(dest, storyId) => {
        switch (dest) {
          case "story":
            if (storyId) navigate({ to: "/story/$storyId", params: { storyId } });
            break;
          case "home":
            navigate({ to: "/home" });
            break;
          case "map":
            navigate({ to: "/map" });
            break;
          case "shop":
            navigate({ to: "/shop" });
            break;
          case "achievements":
            navigate({ to: "/achievements" });
            break;
          case "settings":
            navigate({ to: "/settings" });
            break;
          case "dashboard":
            navigate({ to: "/dashboard" });
            break;
          case "library":
            navigate({ to: "/library" });
            break;
        }
      }}
    />
  );
}
