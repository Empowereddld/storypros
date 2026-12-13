import { createFileRoute } from "@tanstack/react-router";
import { Showcase } from "../showcase/Showcase";
export const Route = createFileRoute("/showcase")({
  ssr: false,
  head: () => ({
    meta: [
      { title: "Story Village · Story Pros showcase" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: Showcase,
});
