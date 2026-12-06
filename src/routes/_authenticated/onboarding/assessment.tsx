import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { OnboardingAssessment } from "@/components/empowered/OnboardingAssessment";
import { useAuth } from "@/contexts/AuthContext";

export const Route = createFileRoute("/_authenticated/onboarding/assessment")({
  head: () => ({ meta: [
    { title: "Getting Started with Story Practice | Story Pros" },
    { name: "description", content: "Complete your family's introduction to Story Pros activities." },
    { property: "og:title", content: "Getting Started with Story Practice | Story Pros" },
    { property: "og:description", content: "Complete your family's introduction to Story Pros activities." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary_large_image" },
  ] }),
  component: OnboardingAssessmentPage,
});

function OnboardingAssessmentPage() {
  const navigate = useNavigate();
  const { activeChild, children, markOnboarded } = useAuth();
  const childName = activeChild?.name ?? children[0]?.name ?? "";
  return (
    <OnboardingAssessment
      childName={childName}
      onComplete={async () => {
        await markOnboarded();
        navigate({ to: "/home" });
      }}
    />
  );
}
