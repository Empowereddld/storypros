import { useEffect, useRef, useState } from "react";
import { createFileRoute, useNavigate, useRouter } from "@tanstack/react-router";
import greeting from "@/assets/dan-daria-thumbsup.webp";
import { DataFormScreen } from "@/components/empowered/DataFormScreen";
import { submitFamilyAnswers } from "@/services/familyReport";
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
  const router = useRouter();
  useEffect(() => {
    // Warm the next view without mounting the creator or saving any answers.
    void router.preloadRoute({ to: "/home" }).catch(() => {});
    const image = new Image();
    image.fetchPriority = "low";
    image.src = greeting;
    void image.decode?.().catch(() => {});
  }, [router]);

  const saving = useRef(false);
  const receipt = useRef<string | null>(null);
  const reported = useRef(false);
  const [profileSaved, setProfileSaved] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  return (
    <DataFormScreen
      submitting={submitting}
      error={error}
      profileSaved={profileSaved}
      onBack={() => navigate({ to: "/intro" })}
      onSubmit={async (values, answers) => {
        if (saving.current) return;
        if (!profile) {
          setError("We couldn’t load your account. Check your connection and try again.");
          return;
        }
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
          if (saved) setActiveChild(saved);
          else await addChild(values.childName, values.childAge);
          setProfileSaved(true);
          if (!profile.isWorkspace && !reported.current) {
            // Fresh random retry token for this form only. Never derive it from a user or child.
            try {
              receipt.current ??= crypto.randomUUID();
              reported.current = await submitFamilyAnswers(receipt.current, answers);
            } catch {
              // Never log a response payload, even on timeout.
            }
            if (!reported.current) {
              setError(
                "Your child’s profile was saved. We couldn’t confirm whether your family answers went through. Please try again to finish setup.",
              );
              return;
            }
          }
          if (!(await markOnboarded())) {
            setError("Your child’s profile was saved. Check your connection and try again.");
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
