import { useEffect, useRef, useState } from "react";
import tablet from "@/assets/dan-daria-tablet.webp";
import { createFileRoute, useNavigate, useRouter } from "@tanstack/react-router";
import { PhoneFrame } from "@/components/empowered/PhoneFrame";
import { WelcomeScreen } from "@/components/empowered/welcome/WelcomeScreen";
import { useAuth } from "@/contexts/AuthContext";
import { markIntroSeen } from "@/lib/introSeen";

export const Route = createFileRoute("/intro")({
  head: () => ({
    meta: [
      { title: "Meet Dan and Daria | Story Pros" },
      {
        name: "description",
        content: "Meet the Story Pros characters before starting your story adventure.",
      },
      { property: "og:title", content: "Meet Dan and Daria | Story Pros" },
      {
        property: "og:description",
        content: "Meet the Story Pros characters before starting your story adventure.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: IntroPage,
});

function IntroPage() {
  const navigate = useNavigate();
  const { user, profile, loading } = useAuth();
  const checkingAccount = loading || Boolean(user && profile?.id !== user.id);
  const needsProfile = Boolean(user && profile?.id === user.id && !profile.onboarded);
  const [opening, setOpening] = useState(0);
  const navigating = useRef(0);

  const router = useRouter();
  useEffect(() => {
    if (!needsProfile) return;
    void router.preloadRoute({ to: "/onboarding/profile" }).catch(() => {});
    // The welcome art has priority. Never make the form wait for an illustration.
    const image = new Image();
    image.fetchPriority = "low";
    image.src = tablet;
    void image.decode?.().catch(() => {});
  }, [needsProfile, router]);

  // Keep the existing destinations for families opening the welcome directly.
  const next = (retry = false) => {
    if (checkingAccount || (navigating.current && !retry)) return;
    markIntroSeen();
    if (needsProfile) {
      // Keep the final frame mounted until the router can commit the form.
      const attempt = ++navigating.current;
      setOpening(attempt);
      void navigate({ to: "/onboarding/profile", replace: retry }).finally(() => {
        if (navigating.current !== attempt) return;
        navigating.current = 0;
        setOpening(0);
      });
    } else if (user) {
      navigate({ to: "/home" });
    } else {
      navigate({ to: "/signup" });
    }
  };

  return (
    <PhoneFrame variant="app">
      <WelcomeScreen
        onComplete={next}
        needsProfile={needsProfile}
        opening={opening}
        checkingAccount={checkingAccount}
      />
    </PhoneFrame>
  );
}
