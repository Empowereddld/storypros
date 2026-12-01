import { createFileRoute } from "@tanstack/react-router";
import { PlaygroundScreen } from "@/components/empowered/PlaygroundScreen";

export const Route = createFileRoute("/playground")({
  head: () => ({
    meta: [
      { title: "Playground | Story Pros" },
      { name: "description", content: "Play with Dan, Daria and Ming: six standalone Story Pros games and movement breaks." },
      { property: "og:title", content: "Playground | Story Pros" },
      { property: "og:description", content: "Enjoy six games and movement breaks with Dan, Daria and Ming." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: PlaygroundScreen,
});