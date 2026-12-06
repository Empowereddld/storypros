import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { SlpDashboardScreen } from "@/components/empowered/SlpDashboardScreen";
import { StoryErrorBoundary } from "@/components/empowered/ErrorBoundary";
import { useAuth } from "@/contexts/AuthContext";

export const Route = createFileRoute("/_authenticated/slp")({
  head: () => ({ meta: [
    { title: "Educator Dashboard | Story Pros" },
    { name: "description", content: "Review Story Pros story practice from the educator dashboard." },
    { property: "og:title", content: "Educator Dashboard | Story Pros" },
    { property: "og:description", content: "Review Story Pros story practice from the educator dashboard." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary_large_image" },
  ] }),
  component: SlpPage,
});

function SlpPage() {
  const navigate = useNavigate();
  const { signOut } = useAuth();
  return (
    <StoryErrorBoundary
      onReset={async () => {
        await signOut();
        navigate({ to: "/" });
      }}
      context="slp-dashboard"
    >
      <SlpDashboardScreen
        onClose={async () => {
          await signOut();
          navigate({ to: "/" });
        }}
      />
    </StoryErrorBoundary>
  );
}
