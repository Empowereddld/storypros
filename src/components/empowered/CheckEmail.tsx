import { ArrowRight, MailCheck, RotateCw } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { AuthLayout } from "./AuthLayout";
import auth from "./AuthLayout.module.css";
import styles from "./SignUpScreen.module.css";

// Supabase enforces its own mail limits. This avoids an unnecessary retry
// immediately after signup and after each subsequent send.
const COOLDOWN_SECONDS = 60;

interface Props {
  email: string;
  onChangeEmail: () => void;
  onSignIn: () => void;
}

export function CheckEmail({ email, onChangeEmail, onSignIn }: Props) {
  const { resendConfirmation } = useAuth();
  const [wait, setWait] = useState(COOLDOWN_SECONDS);
  const [sending, setSending] = useState(false);
  const [feedback, setFeedback] = useState("");
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    window.scrollTo(0, 0);
    heading.current?.focus({ preventScroll: true });
  }, []);

  const coolingDown = wait > 0;
  useEffect(() => {
    if (!coolingDown) return;
    // Returning from the inbox may resume a suspended browser tab.
    const until = Date.now() + COOLDOWN_SECONDS * 1000;
    const sync = () => setWait(Math.max(0, Math.ceil((until - Date.now()) / 1000)));
    const id = window.setInterval(sync, 1000);
    document.addEventListener("visibilitychange", sync);
    return () => {
      window.clearInterval(id);
      document.removeEventListener("visibilitychange", sync);
    };
  }, [coolingDown]);

  async function resend() {
    if (sending || coolingDown) return;
    setFeedback("");
    setSending(true);
    try {
      const result = await resendConfirmation(email);
      setFeedback(result.error ?? "Please check your inbox for the new link.");
      setWait(COOLDOWN_SECONDS);
    } catch {
      setFeedback("We couldn’t resend the link. Check your connection and try again.");
    } finally {
      setSending(false);
    }
  }

  return (
    <AuthLayout firstStep busy={sending} onBack={onChangeEmail} backLabel="Back to sign up">
      <section className={auth.card}>
        <div className={auth.symbol} aria-hidden="true">
          <MailCheck />
        </div>
        <h1 ref={heading} tabIndex={-1}>
          Check your email
        </h1>
        <p className={auth.lead}>
          We sent a link to
          <bdi>{email}</bdi>
        </p>
        <p className={auth.lead}>
          Tap the link to finish signing up.
          <br />
          If asked, log in with this email.
        </p>
        <div className={styles.help}>
          <h2>Can’t find the email?</h2>
          <p>Check your spam or junk folder.</p>
          <button
            type="button"
            className={auth.outline + " " + styles.resend}
            onClick={resend}
            disabled={sending || coolingDown}
          >
            <RotateCw aria-hidden="true" size={19} />
            {sending ? "Sending…" : coolingDown ? `Resend link in ${wait}s` : "Resend link"}
          </button>
          <div role="status">{feedback && <p>{feedback}</p>}</div>
          <button type="button" className={auth.link} disabled={sending} onClick={onChangeEmail}>
            Change email
          </button>
        </div>
        <button type="button" className={auth.link} onClick={onSignIn} disabled={sending}>
          Go to log in <ArrowRight size={18} aria-hidden="true" />
        </button>
      </section>
    </AuthLayout>
  );
}
