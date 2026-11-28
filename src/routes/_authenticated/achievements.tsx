import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { AchievementGalleryScreen } from "@/components/empowered/AchievementGalleryScreen";
import { useAuth } from "@/contexts/AuthContext";

export const Route = createFileRoute("/_authenticated/achievements")({
  head: () => ({ meta: [
    {"title": "Your Collection | Story Pros"},
    {"name": "description", "content": "View your Story Pros collection and activity rewards."},
    {"property": "og:title", "content": "Your Collection | Story Pros"},
    {"property": "og:description", "content": "View your Story Pros collection and activity rewards."},
    {"property": "og:type", "content": "website"},
    {"name": "twitter:card", "content": "summary_large_image"},
  ] }),
  component: AchievementsPage,
});

function AchievementsPage() {
  const navigate = useNavigate();
  const { activeChild, children } = useAuth();
  const childName = activeChild?.name ?? children[0]?.name ?? "";
  return (
    <AchievementGalleryScreen
      childName={childName}
      onClose={() => navigate({ to: "/home" })}
      onNavigate={(dest) => {
        switch (dest) {
          case "home":
            navigate({ to: "/home" });
            break;
          case "library":
            navigate({ to: "/library" });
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
        }
      }}
    />
  );
}
