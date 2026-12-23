import { useRef, useState } from "react";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { DataFormScreen } from "@/components/empowered/DataFormScreen";
import { saveStoryClues } from "@/services/storyClues";
import { useAuth } from "@/contexts/AuthContext";

export const Route = createFileRoute("/_authenticated/onboarding/profile")({
  head: () => ({
    meta: [
      { title: "Set Up Your Child Profile | Story Pros" },
      {
        name: "description",
        content: "Add your child's profile to begin Story Pros story practice.",
      },
      { property: "og:title", content: "Set Up Your Child Profile | Story Pros" },
      {
        property: "og:description",
        content: "Add your child's profile to begin Story Pros story practice.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: OnboardingProfilePage,
});

function OnboardingProfilePage() {
  const navigate = useNavigate();
  const { addChild, markOnboarded, profile, children, setActiveChild } = useAuth();
  const saving = useRef(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  return (
    <DataFormScreen
      step={2}
      totalSteps={3}
      submitting={submitting}
      error={error}
      onBack={() => navigate({ to: "/intro" })}
      onSubmit={async (values) => {
        if (saving.current) return;
        saving.current = true;
        setSubmitting(true);
        setError(null);
        try {
          // A prior attempt may have saved the child before the completion step failed.
          const saved =
            !profile?.onboarded &&
            children.find(
              (child) => child.name === values.childName && child.age === values.childAge,
            );
          const child = saved || (await addChild(values.childName, values.childAge));
          if (saved) setActiveChild(saved);
          saveStoryClues(child.id, values.storyClues);
          if (!(await markOnboarded())) {
            setError(
              "Your child’s profile was saved. Check your connection and press Continue again.",
            );
            return;
          }
          await navigate({ to: "/home", replace: true });
        } catch {
          setError("We couldn’t finish setup. Check your connection and try again.");
        } finally {
          saving.current = false;
          setSubmitting(false);
        }
      }}
    />
  );
}
