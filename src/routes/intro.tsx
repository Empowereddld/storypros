import { createFileRoute, useNavigate } from "@tanstack/react-router";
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
  const needsProfile = Boolean(user && profile && !profile.onboarded);

  // Keep the existing destinations for families opening the welcome directly.
  const next = () => {
    markIntroSeen();
    if (needsProfile) {
      navigate({ to: "/onboarding/profile" });
    } else if (user) {
      navigate({ to: "/home" });
    } else {
      navigate({ to: "/signup" });
    }
  };

  return (
    <PhoneFrame variant="app">
      <WelcomeScreen onComplete={next} loading={loading} needsProfile={needsProfile} />
    </PhoneFrame>
  );
}
