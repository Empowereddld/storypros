import { useEffect, useRef, type ReactNode } from "react";
import { Heart } from "lucide-react";
import tablet from "@/assets/dan-daria-tablet.webp";
import { SetupHeader } from "./SetupHeader";
import setup from "./SetupHeader.module.css";
import styles from "./Profile.module.css";

type Props = {
  children: ReactNode;
  onBack: () => void;
  busy: boolean;
  pending?: boolean;
};

export function ProfileLayout({ children, onBack, busy, pending = false }: Props) {
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    // Announce the destination without opening the on-screen keyboard.
    if (!pending && document.activeElement === document.body) {
      heading.current?.focus({ preventScroll: true });
    }
  }, [pending]);

  return (
    <div className={setup.page}>
      <SetupHeader step={2} onBack={onBack} backLabel="Back to the welcome screen" busy={busy} />
      <main className={styles.content}>
        <section className={styles.hero} aria-labelledby="heading">
          <h1 id="heading" ref={heading} tabIndex={-1}>
            Let’s get to know{" "}
            <span className={styles.accent}>
              your child!
              <svg viewBox="0 0 275 23" preserveAspectRatio="none" aria-hidden="true">
                <path
                  d="M6 17Q105 -2 266 13"
                  fill="none"
                  stroke="#ffb900"
                  strokeWidth="6.5"
                  strokeLinecap="round"
                />
              </svg>
            </span>
          </h1>
          <p className={styles.introduction}>
            Enter a name and age, then answer three family questions.
          </p>
          <img
            src={tablet}
            onError={(event) => {
              event.currentTarget.style.visibility = "hidden";
            }}
            width={1536}
            height={1024}
            alt="Dan and Daria looking at a Story Pros question on a tablet."
          />
        </section>
        {children}
      </main>
    </div>
  );
}

export function CommunityTitle() {
  return (
    <h2 className={styles.communityHeading} id="community-title">
      <Heart aria-hidden="true" />
      About your family
    </h2>
  );
}
