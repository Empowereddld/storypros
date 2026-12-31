/* ─────────────────────────────────────────────
 * Sign Up Screen
 * Email or Google for new accounts. Existing Apple
 * users can still log in through the sign-in screen.
 * (Child profile is created later in onboarding.)
 * ───────────────────────────────────────────── */

import { BookOpen } from "lucide-react";
import { useState, useRef, useEffect } from "react";
import { AuthLayout } from "./AuthLayout";
import { CheckEmail } from "./CheckEmail";
import auth from "./AuthLayout.module.css";
import { AuthStatusCard } from "./AuthStatusCard";
import { TactileButton } from "./TactileButton";
import { useAuth } from "@/contexts/AuthContext";

import { IconInput, UserIcon, MailIcon, LockIcon, GoogleMark } from "./StoryProsBrand";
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
  onGoogleSuccess: () => void;
}

type AccountRole = "parent" | "slp" | "teacher";

const ROLES: { role: AccountRole; label: string }[] = [
  { role: "parent", label: "Parent" },
  { role: "slp", label: "SLP" },
  { role: "teacher", label: "Teacher" },
];

export function SignUpScreen({ onContinue, onSignIn, onGoogleSuccess }: SignUpScreenProps) {
  const { signUp, signInWithGoogle } = useAuth();
  const [accountRole, setAccountRole] = useState<AccountRole>("parent");
  const [displayName, setDisplayName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [passwordError, setPasswordError] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [sentTo, setSentTo] = useState<string | null>(null);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [googleError, setGoogleError] = useState("");
  const busy = loading || googleLoading;

  const editingEmail = useRef(false);
  function changeEmail() {
    editingEmail.current = true;
    setSentTo(null);
  }
  useEffect(() => {
    if (sentTo || !editingEmail.current) return;
    editingEmail.current = false;
    document.getElementById("signup-email")?.focus();
  }, [sentTo]);

  async function handleGoogle() {
    if (busy) return;
    setError("");
    setGoogleError("");
    setGoogleLoading(true);
    const result = await signInWithGoogle();
    if (result.error) {
      setGoogleError(result.error);
      setGoogleLoading(false);
    } else if (!result.redirected) {
      onGoogleSuccess();
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (busy || !email.trim() || !password || !displayName.trim()) return;
    setGoogleError("");
    if (password.length < MIN_PASSWORD_LENGTH) {
      setError("");
      setPasswordError(true);
      document.getElementById("signup-password")?.focus();
      return;
    }
    setLoading(true);
    setError("");
    try {
      const result = await signUp(email.trim(), password, displayName.trim(), accountRole);
      if (result.error) {
        setError(result.error);
      } else if (result.needsConfirmation) {
        setPassword("");
        setSentTo(email.trim());
      } else {
        onContinue(accountRole);
      }
    } catch {
      setError("We couldn’t create your account. Check your connection and try again.");
    } finally {
      setLoading(false);
    }
  }

  if (sentTo) {
    return <CheckEmail email={sentTo} onChangeEmail={changeEmail} onSignIn={onSignIn} />;
  }

  const isParent = accountRole === "parent";

  return (
    <AuthLayout firstStep={isParent} busy={busy}>
      <div className={styles.signup}>
        <section className={cn(auth.card, styles.panel)}>
          <h1>
            Create your free <br />
            <span className={styles.accent}>
              {isParent ? "parent account" : "account"}
              <svg viewBox="0 0 170 11" preserveAspectRatio="none" aria-hidden="true">
                <path fill="#ffbe0b" d="M1 9Q60 -3 155 2 Q175 4 168 6Q90 3 6 11Z" />
              </svg>
            </span>
          </h1>
          {isParent && (
            <p className={styles.guide}>
              Use your own name and email.
              <br />
              You’ll add your child’s details later.
            </p>
          )}

          <figure className={styles.story}>
            {firstStoryCover && (
              <img src={firstStoryCover} alt="Dan and his mom walking together" />
            )}
            <figcaption>
              <span className={styles.caption}>
                <BookOpen size={21} aria-hidden="true" /> Your first story
              </span>
              <strong>{firstStory.title}</strong>
              <span>Try all the activities for free.</span>
            </figcaption>
          </figure>

          <div className="min-w-0">
            {/* Role selector — hidden while SLP/teacher accounts are off;
                every signup is a parent account */}
            {FEATURES.slp && (
              <div className="my-5 flex gap-2 rounded-2xl bg-accent/40 p-1">
                {ROLES.map((r) => (
                  <button
                    key={r.role}
                    type="button"
                    disabled={busy}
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

            <button type="button" onClick={handleGoogle} disabled={busy} className={auth.outline}>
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

            <div className={cn(auth.divider, styles.divider)}>or use your email</div>

            <form onSubmit={handleSubmit} className={cn(auth.form, styles.form)}>
              <div>
                <label htmlFor="signup-name">Your name</label>
                <IconInput
                  id="signup-name"
                  icon={<UserIcon />}
                  value={displayName}
                  onChange={setDisplayName}
                  disabled={busy}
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
                  disabled={busy}
                  autoComplete="email"
                />
              </div>
              <div>
                <div className="flex flex-wrap items-baseline justify-between gap-x-1">
                  <label htmlFor="signup-password">Create a password</label>
                  <span id="signup-password-hint" className={auth.hint}>
                    At least {MIN_PASSWORD_LENGTH} characters
                  </span>
                </div>
                <IconInput
                  id="signup-password"
                  icon={<LockIcon />}
                  revealable
                  describedBy={passwordError ? "signup-password-error" : "signup-password-hint"}
                  invalid={passwordError}
                  value={password}
                  onChange={(value) => {
                    setPassword(value);
                    setPasswordError(false);
                  }}
                  disabled={busy}
                  autoComplete="new-password"
                />
                {passwordError && (
                  <p role="alert" className={auth.validation} id="signup-password-error">
                    Use at least {MIN_PASSWORD_LENGTH} characters for your password.
                  </p>
                )}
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
                className={cn(auth.submit, styles.submit)}
                disabled={busy || !email.trim() || !password || !displayName.trim()}
              >
                {loading ? "Creating account…" : "Create free account"}
              </TactileButton>
            </form>

            <p className={styles.terms}>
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

            <button type="button" onClick={onSignIn} disabled={busy} className={auth.switch}>
              Already have an account? <strong>Log in</strong>
            </button>
          </div>
        </section>
      </div>
    </AuthLayout>
  );
}
