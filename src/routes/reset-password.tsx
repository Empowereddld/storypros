import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Check, KeyRound } from "lucide-react";
import { AuthLayout } from "@/components/empowered/AuthLayout";
import auth from "@/components/empowered/AuthLayout.module.css";
import { AuthStatusCard } from "@/components/empowered/AuthStatusCard";
import { IconInput, LockIcon } from "@/components/empowered/StoryProsBrand";
import { TactileButton } from "@/components/empowered/TactileButton";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/reset-password")({
  head: () => ({
    meta: [
      { title: "Set a New Password | Story Pros" },
      { name: "description", content: "Choose a new password for your Story Pros account." },
      { property: "og:title", content: "Set a New Password | Story Pros" },
      { property: "og:description", content: "Choose a new password for your Story Pros account." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: ResetPasswordPage,
});

function ResetPasswordPage() {
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [done, setDone] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    if (!done) return;
    const timer = window.setTimeout(() => navigate({ to: "/", replace: true }), 1500);
    return () => window.clearTimeout(timer);
  }, [done, navigate]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (loading || password.length < 6) return;
    setLoading(true);
    setError("");
    try {
      const { error: err } = await supabase.auth.updateUser({ password });
      if (err) {
        setError(
          err.name === "AuthSessionMissingError"
            ? "This link has expired. Request a new link to continue."
            : err.message,
        );
        return;
      }
      setPassword("");
      setDone(true);
    } catch {
      setError("We couldn’t update your password. Check your connection and try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <AuthLayout
      busy={loading}
      onBack={() => navigate({ to: "/login" })}
      backLabel="Back to sign in"
    >
      <section className={auth.card}>
        <div className={auth.symbol} aria-hidden="true">
          {done ? <Check /> : <KeyRound />}
        </div>
        {done ? (
          <div role="status">
            <h1>Password updated</h1>
            <p className={auth.lead}>You’re all set. We’ll send you back to Story Pros.</p>
          </div>
        ) : (
          <>
            <h1>Set a new password</h1>
            <p className={auth.lead}>
              Choose a secure password so you can get back to the stories.
            </p>
            <form onSubmit={handleSubmit} className={auth.form}>
              <div>
                <div className="flex flex-wrap items-baseline justify-between gap-x-1">
                  <label htmlFor="new-password">New password</label>
                  <span className={auth.hint} id="reset-hint">
                    At least 6 characters
                  </span>
                </div>
                <IconInput
                  id="new-password"
                  revealable
                  icon={<LockIcon />}
                  value={password}
                  onChange={setPassword}
                  describedBy="reset-hint"
                  autoComplete="new-password"
                  disabled={loading}
                />
              </div>
              {error && <AuthStatusCard tone="error" title="Almost there" message={error} />}
              <TactileButton
                type="submit"
                className={auth.submit}
                disabled={loading || password.length < 6}
              >
                {loading ? "Saving…" : "Update password"}
              </TactileButton>
            </form>
            {error && (
              <button
                type="button"
                className={auth.link}
                onClick={() => navigate({ to: "/forgot-password" })}
              >
                Request another link
              </button>
            )}
          </>
        )}
      </section>
    </AuthLayout>
  );
}
