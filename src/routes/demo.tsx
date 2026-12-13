import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { PhoneFrame } from "@/components/empowered/PhoneFrame";
import { DemoScreen } from "@/components/empowered/DemoScreen";

export const Route = createFileRoute("/demo")({
  head: () => ({
    meta: [
      { title: "Try Story Pros | Demo & Playground" },
      {
        name: "description",
        content:
          "Explore Story Pros, try onboarding, or play standalone games in the Playground without signing up.",
      },
      { property: "og:title", content: "Try Story Pros | Demo & Playground" },
      {
        property: "og:description",
        content: "Explore Story Pros and its Playground without signing up.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: DemoPage,
});

function DemoPage() {
  const navigate = useNavigate();
  return (
    <PhoneFrame className="entry-sheet">
      <div className="h-full animate-slide-up">
        <DemoScreen
          onSelect={() => navigate({ to: "/home" })}
          onSelectOnboarding={() => navigate({ to: "/intro" })}
          onBack={() => navigate({ to: "/" })}
          onPlayground={() => navigate({ to: "/playground" })}
        />
      </div>
    </PhoneFrame>
  );
}
