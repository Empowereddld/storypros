import { createFileRoute, redirect } from "@tanstack/react-router";

// Keep old shared links working, but there is no longer a demo account flow.
export const Route = createFileRoute("/demo")({
  beforeLoad: () => {
    throw redirect({ to: "/playground", replace: true });
  },
});
