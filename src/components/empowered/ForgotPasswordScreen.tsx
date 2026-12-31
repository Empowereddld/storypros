import { useState } from "react";
import { KeyRound, MailCheck } from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import { AuthLayout } from "./AuthLayout";
import { AuthStatusCard } from "./AuthStatusCard";
import { TactileButton } from "./TactileButton";
import { IconInput, MailIcon } from "./StoryProsBrand";
import styles from "./AuthLayout.module.css";

interface ForgotPasswordScreenProps {
  onBack: () => void;
}

export function ForgotPasswordScreen({ onBack }: ForgotPasswordScreenProps) {
  const { resetPassword } = useAuth();
  const [email, setEmail] = useState("");
  const [sent, setSent] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (loading || !email.trim()) return;

    setLoading(true);
    setError("");
    try {
      const result = await resetPassword(email.trim());
      if (result.error) {
        setError(result.error);
        return;
      }
      setSent(true);
    } catch {
      setError("We couldn’t request the link. Check your connection and try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <AuthLayout busy={loading} onBack={onBack} backLabel="Back to sign in">
      <section className={styles.card}>
        <div className={styles.symbol} aria-hidden="true">
          {sent ? <MailCheck /> : <KeyRound />}
        </div>
        {sent ? (
          <div role="status">
            <h1>Check your email</h1>
            <p className={styles.lead}>
              If an account exists for <bdi>{email.trim()}</bdi> a reset link will arrive shortly.
            </p>
            <p className={styles.lead}>Use the link to choose a new password.</p>
          </div>
        ) : (
          <>
            <h1>Reset password</h1>
            <p className={styles.lead}>Enter your email and we’ll send a secure reset link.</p>
            <form onSubmit={handleSubmit} className={styles.form}>
              <div>
                <label htmlFor="reset-email">Email</label>
                <IconInput
                  id="reset-email"
                  icon={<MailIcon />}
                  type="email"
                  value={email}
                  onChange={setEmail}
                  autoComplete="email"
                  disabled={loading}
                />
              </div>
              {error && (
                <AuthStatusCard tone="error" title="Let’s try that again" message={error} />
              )}
              <TactileButton
                type="submit"
                className={styles.submit}
                disabled={loading || !email.trim()}
              >
                {loading ? "Sending…" : "Send reset link"}
              </TactileButton>
            </form>
          </>
        )}
        <button type="button" className={styles.link} disabled={loading} onClick={onBack}>
          Back to log in
        </button>
      </section>
    </AuthLayout>
  );
}
