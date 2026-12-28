/* ─────────────────────────────────────────────
 * Sign Up Screen
 * Email or Google for new accounts. Existing Apple
 * users can still log in through the sign-in screen.
 * (Child profile is created later in onboarding.)
 * ───────────────────────────────────────────── */

import { BookOpen } from "lucide-react";
import { useState } from "react";
import { AuthStatusCard } from "./AuthStatusCard";
import { TactileButton } from "./TactileButton";
import { useAuth } from "@/contexts/AuthContext";

import {
  AuthBackdrop,
  StoryProsLogo,
  IconInput,
  UserIcon,
  MailIcon,
  LockIcon,
  GoogleMark,
} from "./StoryProsBrand";
import { cn } from "@/lib/utils";
import { FEATURES } from "@/config/features";
import { resolveStoryImage } from "@/services/storyImages";
import firstStory from "../../../content/story-01-dan-and-the-paper-cut.json";
import styles from "./SignUpScreen.module.css";

const MIN_PASSWORD_LENGTH = 6;
const firstStoryCover = resolveStoryImage(firstStory.id, firstStory.slides[0]?.image);

interface SignUpScreenProps {
  onContinue: (role?: "parent" | "slp" | "teacher") => void;
  onSignIn: () => void;
}

type AccountRole = "parent" | "slp" | "teacher";

const ROLES: { role: AccountRole; label: string }[] = [
  { role: "parent", label: "Parent" },
  { role: "slp", label: "SLP" },
  { role: "teacher", label: "Teacher" },
];

export function SignUpScreen({ onContinue, onSignIn }: SignUpScreenProps) {
  const { signUp, signInWithGoogle } = useAuth();
  const [accountRole, setAccountRole] = useState<AccountRole>("parent");
  const [displayName, setDisplayName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [sentTo, setSentTo] = useState<string | null>(null);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [googleError, setGoogleError] = useState("");
  const busy = loading || googleLoading;

  async function handleGoogle() {
    if (busy) return;
    setError("");
    setGoogleError("");
    setGoogleLoading(true);
    const result = await signInWithGoogle();
    if (result.error) {
      setGoogleError(result.error);
      setGoogleLoading(false);
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (busy || !email.trim() || !password || !displayName.trim()) return;
    setGoogleError("");
    if (password.length < MIN_PASSWORD_LENGTH) {
      setError(`Password must be at least ${MIN_PASSWORD_LENGTH} characters`);
      return;
    }
    setLoading(true);
    setError("");
    const result = await signUp(email.trim(), password, displayName.trim(), accountRole);
    setLoading(false);
    if (result.error) {
      setError(result.error);
    } else if (result.needsConfirmation) {
      setSentTo(email.trim());
    } else {
      onContinue(accountRole);
    }
  }

  if (sentTo) {
    return (
      <div className="relative flex min-h-full flex-col bg-cream">
        <AuthBackdrop />
        <div className="relative z-10 flex min-h-full flex-col items-center px-5 py-8 sm:px-6">
          <StoryProsLogo layout="row" size="lg" />
          <div className="mt-8 w-full max-w-[520px] rounded-3xl border border-primary/10 bg-card px-5 py-8 text-center shadow-[0_18px_44px_-24px_rgba(82,29,153,0.28)] sm:p-10">
            <h1 className="font-display text-[clamp(1.5rem,8vw,1.875rem)] font-extrabold leading-tight text-primary">
              Check your email
            </h1>
            <p className="mt-4 text-base font-medium text-ink-soft">
              We sent a link to
              <bdi className="block font-bold text-ink [overflow-wrap:anywhere]">{sentTo}</bdi>
            </p>
            <p className="mt-5 text-balance text-base font-medium text-ink-soft">
              Tap the link to finish signing up.
              <span className="block">Then come back and log in.</span>
            </p>
            <p className="mt-5 text-balance text-sm text-ink-soft">
              Can’t find it?
              <span className="block">Check your spam or junk folder.</span>
            </p>
            <button
              type="button"
              onClick={onSignIn}
              className="mt-7 rounded-full bg-primary px-8 py-3 font-bold text-primary-foreground"
            >
              Go to log in
            </button>
          </div>
        </div>
      </div>
    );
  }

  const isParent = accountRole === "parent";

  return (
    <div className="relative flex min-h-full flex-col bg-gradient-to-br from-cream-deep via-cream to-sky/40">
      <AuthBackdrop />
      <div className={styles.page}>
        <StoryProsLogo layout="row" size="lg" className={styles.logo} />
        <div
          className={cn(
            styles.card,
            "border border-primary/10 bg-card shadow-[0_18px_44px_-24px_rgba(82,29,153,0.28)]",
          )}
        >
          <div className="text-center">
            <h1 className="text-balance font-display font-extrabold text-primary">
              {isParent ? "Create your free parent account" : "Create your free account"}
            </h1>
            {isParent && (
              <p className={styles.guide}>
                Use your own name and email.
                <br />
                You’ll add your child’s details later.
              </p>
            )}
          </div>

          <figure className={styles.story}>
            {firstStoryCover && (
              <img src={firstStoryCover} alt="Dan and his mom walking together" />
            )}
            <figcaption className="font-medium text-ink-soft">
              <span className={styles.caption}>
                <BookOpen aria-hidden="true" /> Your first story
              </span>
              <strong>{firstStory.title}</strong>
              <span>Try all the activities for free.</span>
            </figcaption>
          </figure>

          <div className="min-w-0">
            {/* Role selector — hidden while SLP/teacher accounts are off;
                every signup is a parent account */}
            {FEATURES.slp && (
              <div className="mt-6 flex gap-2 rounded-2xl bg-accent/40 p-1">
                {ROLES.map((r) => (
                  <button
                    key={r.role}
                    type="button"
                    onClick={() => setAccountRole(r.role)}
                    className={cn(
                      "flex-1 rounded-xl py-2 text-sm font-bold transition-all",
                      accountRole === r.role
                        ? "bg-card text-primary shadow-card"
                        : "text-ink-soft hover:text-primary",
                    )}
                  >
                    {r.label}
                  </button>
                ))}
              </div>
            )}

            <button
              type="button"
              onClick={handleGoogle}
              disabled={busy}
              className={cn(
                styles.google,
                "flex w-full items-center justify-center gap-2 rounded-2xl bg-card font-bold transition-colors hover:bg-accent/40 disabled:opacity-50",
              )}
            >
              <GoogleMark />
              {googleLoading ? "Opening Google…" : "Continue with Google"}
            </button>
            {googleError && (
              <AuthStatusCard
                className="mt-3"
                tone="error"
                title="Almost there"
                message={googleError}
              />
            )}

            <div className={styles.divider}>or use your email</div>

            <form onSubmit={handleSubmit} className={styles.form}>
              <div>
                <label htmlFor="signup-name">Your name</label>
                <IconInput
                  id="signup-name"
                  icon={<UserIcon />}
                  value={displayName}
                  onChange={setDisplayName}
                  autoComplete="name"
                />
              </div>
              <div>
                <label htmlFor="signup-email">Your email</label>
                <IconInput
                  id="signup-email"
                  icon={<MailIcon />}
                  type="email"
                  value={email}
                  onChange={setEmail}
                  autoComplete="email"
                />
              </div>
              <div>
                <div className="flex flex-wrap items-baseline justify-between gap-x-1">
                  <label htmlFor="signup-password">Create a password</label>
                  <span id="signup-password-hint" className={styles.hint}>
                    At least {MIN_PASSWORD_LENGTH} characters
                  </span>
                </div>
                <IconInput
                  id="signup-password"
                  icon={<LockIcon />}
                  revealable
                  describedBy="signup-password-hint"
                  value={password}
                  onChange={setPassword}
                  autoComplete="new-password"
                />
              </div>

              {error && <AuthStatusCard tone="error" title="Almost there" message={error} />}

              {loading && (
                <AuthStatusCard
                  tone="loading"
                  title="Creating your account"
                  message="We are setting up your grown-up account."
                />
              )}

              <TactileButton
                type="submit"
                className={styles.submit}
                disabled={busy || !email.trim() || !password || !displayName.trim()}
              >
                {loading ? "Creating account…" : "Create free account"}
              </TactileButton>
            </form>

            <p className={cn(styles.terms, "text-balance text-center text-xs text-ink-soft")}>
              By creating an account you agree to our{" "}
              <a
                href="/terms"
                target="_blank"
                rel="noopener"
                className="font-bold text-primary hover:underline"
              >
                Terms
              </a>{" "}
              and{" "}
              <a
                href="/privacy"
                target="_blank"
                rel="noopener"
                className="font-bold text-primary hover:underline"
              >
                Privacy Policy
              </a>
              .
            </p>

            <button
              type="button"
              onClick={onSignIn}
              className={cn(styles.login, "w-full text-center text-sm text-ink-soft")}
            >
              Already have an account? <span className="font-bold text-primary">Log in</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
