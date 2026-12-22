/* ─────────────────────────────────────────────
 * Sign Up Screen
 * Email or Google for new accounts. Existing Apple
 * users can still log in through the sign-in screen.
 * (Child profile is created later in onboarding.)
 * ───────────────────────────────────────────── */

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
  const busy = loading || googleLoading;

  async function handleGoogle() {
    if (busy) return;
    setError("");
    setGoogleLoading(true);
    const result = await signInWithGoogle();
    if (result.error) {
      setError(result.error);
      setGoogleLoading(false);
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (busy || !email.trim() || !password || !displayName.trim()) return;
    if (password.length < 6) {
      setError("Password must be at least 6 characters");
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
          <div className="mt-8 w-full max-w-[520px] rounded-3xl border border-primary/10 bg-card p-8 text-center shadow-[0_18px_44px_-24px_rgba(82,29,153,0.28)] sm:p-10">
            <h1 className="font-display text-3xl font-extrabold leading-tight text-primary">
              Check your email
            </h1>
            <p className="mt-3 text-base font-medium text-ink-soft">
              We sent a link to <span className="font-bold text-ink">{sentTo}</span>. Tap it to
              finish creating your account, then come back and log in.
            </p>
            <p className="mt-3 text-sm text-ink-soft">
              Can't find it? Check your spam or junk folder.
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

  const nameLabel = accountRole === "parent" ? "Parent name" : "Your name";

  return (
    <div className="relative flex min-h-full flex-col bg-gradient-to-br from-cream-deep via-cream to-sky/40">
      <AuthBackdrop />
      <div className="relative z-10 my-auto flex flex-col items-center px-5 py-[18px] sm:px-6 sm:py-8 lg:py-5">
        <StoryProsLogo layout="row" size="lg" />

        <div className="mt-3.5 w-full max-w-[520px] rounded-3xl border border-primary/10 bg-card px-5 py-6 shadow-[0_18px_44px_-24px_rgba(82,29,153,0.28)] min-[401px]:px-6 sm:mt-6 lg:grid lg:max-w-[1016px] lg:grid-cols-2 lg:gap-x-12 lg:p-10">
          <h1 className="text-center font-display text-[clamp(1.375rem,5.5vw,1.8125rem)] font-extrabold leading-tight tracking-[-0.5px] text-primary lg:col-start-2">
            Create your free account
          </h1>

          <figure className="mt-3.5 text-center lg:col-start-1 lg:row-start-1 lg:row-span-2 lg:my-auto">
            {firstStoryCover && (
              <img
                src={firstStoryCover}
                alt="Dan and his mom walking together"
                className="mb-3 aspect-[9/4] w-full rounded-[21px] object-cover object-[center_30%] lg:mb-6 lg:aspect-[5/4] lg:rounded-xl"
              />
            )}
            <figcaption className="sm:text-balance text-sm font-medium text-ink-soft lg:text-base">
              <strong className="mb-1.5 block text-[17px] font-extrabold text-ink lg:text-2xl">
                {firstStory.title}
              </strong>
              Enjoy our first story and all its activities with your child as often as you like.
            </figcaption>
          </figure>

          <div className="min-w-0 lg:col-start-2">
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

            <form onSubmit={handleSubmit} className="mt-4 space-y-4 lg:mt-6">
              <label className="sr-only" htmlFor="signup-name">
                {nameLabel}
              </label>
              <IconInput
                id="signup-name"
                icon={<UserIcon />}
                value={displayName}
                onChange={setDisplayName}
                placeholder={nameLabel}
                autoComplete="name"
              />
              <label className="sr-only" htmlFor="signup-email">
                Email
              </label>
              <IconInput
                id="signup-email"
                icon={<MailIcon />}
                type="email"
                value={email}
                onChange={setEmail}
                placeholder="Email"
                autoComplete="email"
              />
              <label className="sr-only" htmlFor="signup-password">
                Create password
              </label>
              <IconInput
                id="signup-password"
                icon={<LockIcon />}
                revealable
                value={password}
                onChange={setPassword}
                placeholder="Create password"
                autoComplete="new-password"
              />

              {error && <AuthStatusCard tone="error" title="Almost there" message={error} />}

              {busy && (
                <AuthStatusCard
                  tone="loading"
                  title={googleLoading ? "Opening secure sign-up" : "Creating your account"}
                  message="We are setting up your grown-up account."
                />
              )}

              <div className="pt-1">
                <TactileButton
                  type="submit"
                  className="max-[359px]:px-3 max-[359px]:text-base"
                  disabled={busy || !email.trim() || !password || !displayName.trim()}
                >
                  {loading ? "Creating account…" : "Create free account"}
                </TactileButton>
              </div>
            </form>

            <p className="mt-4 text-center text-[11px] font-semibold leading-relaxed text-ink-soft">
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

            {/* Divider */}
            <div className="my-6 flex items-center gap-3">
              <div className="h-px flex-1 bg-primary/15" />
              <span className="text-xs font-bold uppercase tracking-wider text-ink-soft/70">
                or
              </span>
              <div className="h-px flex-1 bg-primary/15" />
            </div>

            <button
              type="button"
              onClick={handleGoogle}
              disabled={busy}
              className="flex min-h-[52px] w-full items-center justify-center gap-2 rounded-2xl border-2 border-primary/20 bg-card text-sm font-bold text-ink transition-colors hover:border-primary/40 disabled:opacity-50"
            >
              <GoogleMark />
              {googleLoading ? "Opening Google…" : "Continue with Google"}
            </button>

            <div className="mt-8 text-center">
              <button
                type="button"
                onClick={onSignIn}
                className="w-full text-center text-sm font-semibold text-ink-soft"
              >
                Already have an account? <span className="font-bold text-primary">Log in</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
