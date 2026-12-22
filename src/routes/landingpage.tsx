import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { LandingPage } from "@/components/empowered/LandingPage";

export const Route = createFileRoute("/landingpage")({
  head: () => ({
    meta: [
      { title: "Story Pros · Language Learning Through Stories" },
      {
        name: "description",
        content:
          "Story Pros helps children ages 5–12 understand, retell, and connect through interactive stories with Dan and Daria.",
      },
      { property: "og:title", content: "Story Pros · Language Learning Through Stories" },
      {
        property: "og:description",
        content:
          "Interactive stories that build comprehension, retelling, and expression for children ages 5–12.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: LandingPageRoute,
});

function LandingPageRoute() {
  const navigate = useNavigate();

  return (
    <LandingPage
      onLogin={() => navigate({ to: "/login" })}
      onPlayground={() => navigate({ to: "/playground" })}
    />
  );
}
