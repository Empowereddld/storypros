// Standalone client harness. Use the same routes, components and demo services
// as the app. The toolbar and the outer document belong only to this review.
import { createRoot } from "react-dom/client";
import { createMemoryHistory, RouterProvider } from "@tanstack/react-router";
import { getRouter } from "@/router";
import { getDemoPersona, DEMO_PERSONA_ID, seedDemoPersonaData } from "@/services/demoAccounts";
import { stop } from "@/services/tts";

const bridge = parent.review;
const options = bridge.options;
if (options.session) {
  const persona = getDemoPersona(DEMO_PERSONA_ID);
  seedDemoPersonaData(persona);
  localStorage.setItem(
    "storypros_demo_session",
    JSON.stringify({
      personaId: persona.id,
      role: "parent",
      onboarding: options.session === "setup",
    }),
  );
} else {
  localStorage.removeItem("storypros_demo_session");
}

const router = getRouter();
router.routeTree.options.shellComponent = undefined;
router.update({ history: createMemoryHistory({ initialEntries: [options.path] }) });
router.subscribe("onResolved", ({ toLocation }) => bridge.onPath(window, toLocation.pathname));
const app = createRoot(document.getElementById("app"));
app.render(<RouterProvider router={router} />);
window.leaveReview = () => {
  app.unmount();
  stop();
};
window.open = (url) => {
  if (typeof url === "string" && /^\/(?!\/)/.test(url)) {
    bridge.openScreen(url);
  } else {
    bridge.notice("External links are off in this review.");
  }
  return null;
};
document.addEventListener("click", (event) => {
  const link = event.target.closest?.("a");
  if (event.defaultPrevented || !link) return;
  event.preventDefault();
  const path = link.getAttribute("href") || "";
  if (path.startsWith("#")) {
    document.getElementById(path.slice(1))?.scrollIntoView();
  } else if (/^\/(?!\/)/.test(path)) {
    router.navigate({ to: path });
  } else bridge.notice("External links are off in this review.");
});
