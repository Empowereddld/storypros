import { RoomLoading } from "@/components/empowered/village/RoomLoading";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { HomeDashboardScreen } from "@/components/empowered/HomeDashboardScreen";
import { useAuth } from "@/contexts/AuthContext";

export const Route = createFileRoute("/_authenticated/home")({
  pendingComponent: RoomLoading,
  pendingMs: 220,
  pendingMinMs: 0,
  validateSearch: (search: Record<string, unknown>): { view?: "dashboard" } =>
    search.view === "dashboard" ? { view: "dashboard" } : {},
  head: () => ({
    meta: [
      { title: "Story Village | Story Pros" },
      {
        name: "description",
        content: "Visit Story Village, choose your next story and explore your new words.",
      },
      { property: "og:title", content: "Story Village | Story Pros" },
      {
        property: "og:description",
        content: "Visit Story Village, choose your next story and explore your new words.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: HomePage,
});

function HomePage() {
  const navigate = useNavigate();
  const { view } = Route.useSearch();
  const { activeChild, children } = useAuth();
  const childName = activeChild?.name ?? children[0]?.name ?? "";

  return (
    <HomeDashboardScreen
      childName={childName}
      dashboard={view === "dashboard"}
      onNavigate={(dest, storyId) => {
        switch (dest) {
          case "story":
            if (storyId) navigate({ to: "/story/$storyId", params: { storyId } });
            break;
          case "map":
            navigate({ to: "/map" });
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
            navigate({ to: "/home", search: { view: "dashboard" } });
            break;
          case "feedback":
            navigate({ to: "/review" });
            break;
          case "library":
            navigate({ to: "/library" });
            break;
          case "home":
            navigate({ to: "/home", search: {} });
            break;
        }
      }}
    />
  );
}
