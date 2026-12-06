import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { PaywallScreen } from "@/components/empowered/PaywallScreen";
import { ParentGate } from "@/components/empowered/ParentGate";
import { useAuth } from "@/contexts/AuthContext";
import { getStory } from "@/services/stories";
import { FEATURES } from "@/config/features";

interface PaywallSearch {
  storyId?: string;
}

export const Route = createFileRoute("/_authenticated/paywall")({
  head: () => ({ meta: [
    { title: "Free Beta Premium Access | Story Pros" },
    { name: "description", content: "Unlock all Story Pros stories free during beta, with no payment required." },
    { property: "og:title", content: "Free Beta Premium Access | Story Pros" },
    { property: "og:description", content: "Unlock all Story Pros stories free during beta, with no payment required." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary_large_image" },
  ] }),
  validateSearch: (search: Record<string, unknown>): PaywallSearch => ({
    storyId: typeof search.storyId === "string" ? search.storyId : undefined,
  }),
  component: PaywallPage,
});

function PaywallPage() {
  const navigate = useNavigate();
  const { storyId } = Route.useSearch();
  const { activeChild, children } = useAuth();
  const childId = activeChild?.id ?? children[0]?.id ?? "";
  const childName = activeChild?.name ?? children[0]?.name ?? "";
  const storyTitle = storyId ? getStory(storyId)?.title : undefined;

  const screen = (
    <PaywallScreen
      childId={childId}
      childName={childName}
      storyTitle={storyTitle}
      onClose={() => navigate({ to: "/home" })}
      onSubscribed={() => navigate({ to: "/home" })}
    />
  );

  // Grown-Up Check is off for the web launch (FEATURES.parentGate);
  // it returns for app-store Kids Category builds.
  if (!FEATURES.parentGate) {
    return screen;
  }

  return (
    <ParentGate
      message="Subscriptions are handled by parents and caregivers."
      onCancel={() => navigate({ to: "/home" })}
    >
      {screen}
    </ParentGate>
  );
}
