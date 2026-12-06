import { useState } from "react";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { DataFormScreen } from "@/components/empowered/DataFormScreen";
import { useAuth } from "@/contexts/AuthContext";

export const Route = createFileRoute("/_authenticated/onboarding/profile")({
  head: () => ({ meta: [
    { title: "Set Up Your Child Profile | Story Pros" },
    { name: "description", content: "Add your child's profile to begin Story Pros story practice." },
    { property: "og:title", content: "Set Up Your Child Profile | Story Pros" },
    { property: "og:description", content: "Add your child's profile to begin Story Pros story practice." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary_large_image" },
  ] }),
  component: OnboardingProfilePage,
});

function OnboardingProfilePage() {
  const navigate = useNavigate();
  const { addChild, markOnboarded } = useAuth();
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  return (
    <DataFormScreen
      step={2}
      totalSteps={2}

      submitting={submitting}
      error={error}
      onBack={() => navigate({ to: "/intro" })}
      onSubmit={async (values) => {
        if (submitting) return;
        setSubmitting(true);
        setError(null);
        try {
          await addChild(values.childName, values.childAge);
          await markOnboarded();
          navigate({ to: "/map" });
        } catch (e) {
          setError(
            e instanceof Error && e.message
              ? e.message
              : "We couldn't save this profile. Check your connection and try again.",
          );
          setSubmitting(false);
        }
      }}
    />
  );
}
