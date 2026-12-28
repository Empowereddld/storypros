import { createFileRoute } from "@tanstack/react-router";
import { LandingPage } from "@/components/empowered/LandingPage";

export const Route = createFileRoute("/landingpage")({
  head: () => ({
    meta: [
      { title: "Story Pros | Supporting Language Through Stories" },
      { property: "og:title", content: "Story Pros | Supporting Language Through Stories" },
      { property: "og:url", content: "https://storypros.lovable.app/" },
    ],
  }),
  component: LandingPageRoute,
});

function LandingPageRoute() {
  return <LandingPage />;
}
