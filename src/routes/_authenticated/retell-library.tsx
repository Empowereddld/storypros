import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useAuth } from "@/contexts/AuthContext";
import { RetellLibraryScreen } from "@/components/empowered/RetellLibraryScreen";
import { ParentGate } from "@/components/empowered/ParentGate";

export const Route = createFileRoute("/_authenticated/retell-library")({
  head: () => ({ meta: [
    {"title": "Retell Library | Story Pros"},
    {"name": "description", "content": "Review saved Story Pros retell recordings with your family."},
    {"property": "og:title", "content": "Retell Library | Story Pros"},
    {"property": "og:description", "content": "Review saved Story Pros retell recordings with your family."},
    {"property": "og:type", "content": "website"},
    {"name": "twitter:card", "content": "summary_large_image"},
  ] }),
  component: RetellLibraryPage,
});

function RetellLibraryPage() {
  const navigate = useNavigate();
  const { activeChild } = useAuth();

  if (!activeChild) {
    return null;
  }

  return (
    <ParentGate
      message="The Retell Library is for parents and caregivers."
      onCancel={() => navigate({ to: "/settings" })}
    >
      <RetellLibraryScreen
        childId={activeChild.id}
        childName={activeChild.name}
        onClose={() => navigate({ to: "/settings" })}
      />
    </ParentGate>
  );
}
