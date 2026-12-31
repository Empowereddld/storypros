import { useState } from "react";
import { Link } from "@tanstack/react-router";
import { useAuth, type Profile } from "@/contexts/AuthContext";
import { AuthLayout } from "./AuthLayout";
import { AuthStatusCard } from "./AuthStatusCard";
import { TactileButton } from "./TactileButton";
import { IconInput, MailIcon, LockIcon, GoogleMark, AppleMark } from "./StoryProsBrand";
import styles from "./AuthLayout.module.css";

interface LoginScreenProps {
  onSignUp: () => void;
  onForgotPassword: () => void;
  onSuccess: (role?: Profile["role"], onboarded?: boolean) => void;
}

export function LoginScreen({ onSignUp, onForgotPassword, onSuccess }: LoginScreenProps) {
  const { signIn, signInWithGoogle, signInWithApple } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState<"email" | "google" | "apple" | null>(null);
  const busy = loading !== null;

  async function login(method: NonNullable<typeof loading>) {
    if (busy || (method === "email" && (!email.trim() || !password))) return;
    setLoading(method);
    setError("");
    try {
      const result = await (method === "email"
        ? signIn(email.trim(), password)
        : method === "google"
          ? signInWithGoogle()
          : signInWithApple());
      if (result.error) {
        setError(result.error);
        setLoading(null);
      } else if (!result.redirected) {
        onSuccess(result.role, result.onboarded);
      }
    } catch {
      setLoading(null);
      setError("We couldn’t log you in. Check your connection and try again.");
    }
  }

  return (
    <AuthLayout
      busy={busy}
      footer={
        <Link className={styles.playground} to="/playground">
          Playground · Play without signing in
        </Link>
      }
    >
      <section className={styles.card}>
        <h1>Welcome back</h1>
        <p className={styles.lead}>
          Log in to continue your
          <br />
          Story Pros journey.
        </p>

        <form
          className={styles.form}
          onSubmit={(e) => {
            e.preventDefault();
            void login("email");
          }}
        >
          <div>
            <label htmlFor="login-email">Email</label>
            <IconInput
              id="login-email"
              icon={<MailIcon />}
              type="email"
              value={email}
              onChange={setEmail}
              autoComplete="email"
              disabled={busy}
            />
          </div>
          <div>
            <label htmlFor="login-password">Password</label>
            <IconInput
              id="login-password"
              icon={<LockIcon />}
              revealable
              value={password}
              onChange={setPassword}
              autoComplete="current-password"
              disabled={busy}
            />
          </div>
          {error && <AuthStatusCard tone="error" title="Let’s try that again" message={error} />}
          <TactileButton
            type="submit"
            className={styles.submit}
            disabled={busy || !email.trim() || !password}
          >
            {loading === "email" ? "Signing you in…" : "Log in"}
          </TactileButton>
        </form>
        <button type="button" className={styles.link} onClick={onForgotPassword} disabled={busy}>
          Forgot your password?
        </button>

        <div className={styles.divider}>or continue with</div>
        <button
          type="button"
          onClick={() => login("google")}
          disabled={busy}
          className={styles.outline}
        >
          <GoogleMark />
          {loading === "google" ? "Opening Google…" : "Google"}
        </button>
        <button
          type="button"
          onClick={() => login("apple")}
          disabled={busy}
          className={styles.outline + " " + styles.apple}
        >
          <AppleMark />
          {loading === "apple" ? "Opening Apple…" : "Apple"}
        </button>
        <p className={styles.switch}>
          New to Story Pros?{" "}
          <button onClick={onSignUp} type="button" disabled={busy}>
            Create an account
          </button>
        </p>
      </section>
    </AuthLayout>
  );
}
