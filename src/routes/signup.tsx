import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { PhoneFrame } from "@/components/empowered/PhoneFrame";
import { SignUpScreen } from "@/components/empowered/SignUpScreen";

export const Route = createFileRoute("/signup")({
  head: () => ({
    meta: [
      { title: "Create Your Family Account | Story Pros" },
      {
        name: "description",
        content: "Create a Story Pros parent account for your family's story practice.",
      },
      { property: "og:title", content: "Create Your Family Account | Story Pros" },
      {
        property: "og:description",
        content: "Create a Story Pros parent account for your family's story practice.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: SignUpPage,
});

function SignUpPage() {
  const navigate = useNavigate();
  return (
    <PhoneFrame className="entry-sheet">
      <div className="h-full animate-slide-up">
        <SignUpScreen
          onContinue={(role) => {
            if (role === "slp" || role === "teacher") {
              navigate({ to: "/slp" });
            } else {
              navigate({ to: "/intro" });
            }
          }}
          onSignIn={() => navigate({ to: "/login" })}
          onDemo={() => navigate({ to: "/demo" })}
        />
      </div>
    </PhoneFrame>
  );
}
