import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { PhoneFrame } from "@/components/empowered/PhoneFrame";
import { ForgotPasswordScreen } from "@/components/empowered/ForgotPasswordScreen";

export const Route = createFileRoute("/forgot-password")({
  head: () => ({
    meta: [
      { title: "Forgot Password | Story Pros" },
      { name: "description", content: "Request a password reset for your Story Pros account." },
      { property: "og:title", content: "Forgot Password | Story Pros" },
      {
        property: "og:description",
        content: "Request a password reset for your Story Pros account.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: ForgotPasswordPage,
});

function ForgotPasswordPage() {
  const navigate = useNavigate();
  return (
    <PhoneFrame className="entry-sheet">
      <div className="h-full animate-slide-up">
        <ForgotPasswordScreen onBack={() => navigate({ to: "/login" })} />
      </div>
    </PhoneFrame>
  );
}
