import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { Button } from "@/components/ui/button";
import { PhoneFrame } from "@/components/empowered/PhoneFrame";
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
    <PhoneFrame className="entry-sheet">
      <div className="h-full animate-slide-up">
        <LoginScreen
          onSignUp={() => navigate({ to: "/signup" })}
          onForgotPassword={() => navigate({ to: "/forgot-password" })}
          onSuccess={(role) => {
            if (role === "slp" || role === "teacher") {
              navigate({ to: "/slp" });
            } else {
              navigate({ to: "/home" });
            }
          }}
          onDemo={() => navigate({ to: "/demo" })}
        />
        <div className="bg-background pb-6 text-center">
          <Button asChild variant="link" className="min-h-12">
            <Link to="/playground">Playground · Play without signing in</Link>
          </Button>
        </div>
      </div>
    </PhoneFrame>
  );
}
