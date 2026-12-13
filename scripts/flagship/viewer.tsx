import { createRoot } from "react-dom/client";
import { createRouter, createMemoryHistory, RouterProvider } from "@tanstack/react-router";
import { routeTree } from "@/routeTree.gen";
import { DEMO_PERSONAS, seedDemoPersonaData } from "@/services/demoAccounts";
import { stop } from "@/services/tts";
import "@/styles.css";
const bridge = parent === window ? null : parent.review;
const params = new URLSearchParams(location.search);
const { path, phase, session } = bridge?.options ?? {
  path: params.get("path") || "/home",
  phase: params.get("phase"),
  session: params.get("session") ?? "demo",
};
window.requestedPhase = phase;
if (phase && !bridge)
  for (const k of Object.keys(localStorage))
    if (k.startsWith("storypros_checkpoint_")) localStorage.removeItem(k);
if (session) {
  const persona = DEMO_PERSONAS[0];
  if (session !== "setup") seedDemoPersonaData(persona);
  localStorage.setItem(
    "storypros_demo_session",
    JSON.stringify({ personaId: persona.id, role: "parent", onboarding: session === "setup" }),
  );
} else localStorage.removeItem("storypros_demo_session");
const router = createRouter({
  routeTree,
  history: createMemoryHistory({ initialEntries: [path] }),
});
router.subscribe("onResolved", () => bridge?.onPath(window, router.state.location.pathname));
const app = document.getElementById("app");
const root = createRoot(app);
const notify = () => {
  const phase = app.querySelector("[data-phase]")?.dataset.phase;
  if (phase) bridge?.onPhase(window, phase);
};
const observer = new MutationObserver(notify);
observer.observe(app, {
  childList: true,
  attributes: true,
  attributeFilter: ["data-phase"],
  subtree: true,
});
window.leaveReview = () => {
  observer.disconnect();
  root.unmount();
  stop();
};
root.render(<RouterProvider router={router} />);
// The reviewer shell must never send an external request or follow an outbound link.
const offline = () => bridge?.notice("External links are off in the private review.");
window.open = () => {
  offline();
  return null;
};
document.addEventListener("click", (event) => {
  const link = (event.target as Element)?.closest("a");
  if (!link) return;
  const href = link.getAttribute("href");
  if (!href || href.startsWith("#") || event.defaultPrevented) return;
  event.preventDefault();
  if (href.startsWith("/") && !href.startsWith("//")) {
    router.navigate({ to: href });
    return;
  }
  offline();
});
