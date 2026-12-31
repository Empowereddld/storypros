import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { hasSeenIntro } from "@/lib/introSeen";
import { LoginScreen } from "@/components/empowered/LoginScreen";

export const Route = createFileRoute("/login")({
  head: () => ({
    meta: [
      { title: "Sign in | Story Pros" },
      {
        name: "description",
        content: "Sign in to Story Pros or enjoy standalone games in the public Playground.",
      },
      { property: "og:title", content: "Sign in | Story Pros" },
      {
        property: "og:description",
        content: "Continue your Story Pros adventures or visit the Playground.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: LoginPage,
});

function LoginPage() {
  const navigate = useNavigate();
  return (
    <LoginScreen
      onSignUp={() => navigate({ to: "/signup" })}
      onForgotPassword={() => navigate({ to: "/forgot-password" })}
      onSuccess={(role, onboarded) => {
        if (role === "slp" || role === "teacher") {
          navigate({ to: "/slp" });
        } else if (role === "parent" && onboarded === false) {
          navigate({ to: hasSeenIntro() ? "/onboarding/profile" : "/intro" });
        } else {
          navigate({ to: "/home" });
        }
      }}
    />
  );
}
