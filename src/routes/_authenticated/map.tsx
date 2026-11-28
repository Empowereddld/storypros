import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { AdventureMapScreen } from "@/components/empowered/AdventureMapScreen";
import { useAuth } from "@/contexts/AuthContext";

export const Route = createFileRoute("/_authenticated/map")({
  head: () => ({ meta: [
    {"title": "Adventure Map | Story Pros"},
    {"name": "description", "content": "Explore your Story Pros story adventure and completed activities."},
    {"property": "og:title", "content": "Adventure Map | Story Pros"},
    {"property": "og:description", "content": "Explore your Story Pros story adventure and completed activities."},
    {"property": "og:type", "content": "website"},
    {"name": "twitter:card", "content": "summary_large_image"},
  ] }),
  component: MapPage,
});

function MapPage() {
  const navigate = useNavigate();
  const { activeChild, children, signOut } = useAuth();
  const childName = activeChild?.name ?? children[0]?.name ?? "";

  return (
    <AdventureMapScreen
      childName={childName}
      onReset={async () => {
        await signOut();
        navigate({ to: "/" });
      }}
      onNavigate={(dest, storyId) => {
        switch (dest) {
          case "story":
            if (storyId) navigate({ to: "/story/$storyId", params: { storyId } });
            break;
          case "home":
            navigate({ to: "/home" });
            break;
          case "achievements":
            navigate({ to: "/achievements" });
            break;
          case "settings":
            navigate({ to: "/settings" });
            break;
          case "shop":
            navigate({ to: "/shop" });
            break;
          case "dashboard":
            navigate({ to: "/dashboard" });
            break;
          case "library":
            navigate({ to: "/library" });
            break;
          case "paywall":
            navigate({ to: "/paywall" });
            break;
        }
      }}
    />
  );
}
