import { createFileRoute } from "@tanstack/react-router";
import { Village } from "../showcase/Village";
export const Route = createFileRoute("/showcase")({
  ssr: false,
  head: () => ({
    meta: [
      { title: "Story Village · Story Pros showcase" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: Village,
});
