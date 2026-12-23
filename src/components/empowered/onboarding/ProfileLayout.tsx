import { useEffect, useRef, type ReactNode } from "react";
import { ChevronLeft } from "lucide-react";
import logo from "@/assets/story-pros-logo.png";
import reading from "@/assets/dan-daria-reading.webp";
import styles from "./Profile.module.css";

type Props = {
  children: ReactNode;
  onBack: () => void;
  busy: boolean;
  step: number;
  totalSteps: number;
};

export function ProfileLayout({ children, onBack, busy, step, totalSteps }: Props) {
  const lastStep = step === totalSteps;
  const main = useRef<HTMLElement>(null);
  const previousStep = useRef(step);
  useEffect(() => {
    if (previousStep.current === step) return;
    previousStep.current = step;
    main.current?.querySelector("h1")?.focus({ preventScroll: true });
    window.scrollTo(0, 0);
  }, [step]);

  return (
    <div className={styles.page}>
      <svg className={styles.defs} xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
        <defs>
          <symbol id="setup-star" viewBox="0 0 36 36">
            <path
              fill="currentColor"
              d="M18.9 1.5c1.9-.1 3.5 8.2 5 10.1 1 1.2 10.4.5 10.8 2.5.4 1.8-7.2 6.7-7.5 8.4-.3 1.6 3.2 10.3 1.6 11.1-1.8.9-8.9-5.1-10.9-5.2-2.2 0-9.5 5.4-11 4.5-1.6-1 2-9.2 1.9-10.8-.2-1.6-7.9-7.2-7.3-8.9.6-1.8 9.5-1 10.8-2.1 1.6-1.4 4.7-9.5 6.6-9.6Z"
            />
          </symbol>
          <symbol id="setup-twinkle" viewBox="0 0 30 30">
            <path
              d="M15 0 C18 0 16 11 26 13 C31 14 31 16 26 17 C16 19 18 30 15 30 C12 30 14 19 4 17 C-1 16 -1 14 4 13 C14 11 12 0 15 0Z"
              fill="currentColor"
            />
          </symbol>
          <symbol id="setup-heart" viewBox="0 0 58 54">
            <path
              d="M30 45.8C25.8 43.3 5 33 6.1 20.1 7.2 9.6 20.3 8.6 25.6 16.5 29.6 4.1 45.9 6.7 46.6 17.6 47.2 28.4 34 42.6 30 45.8"
              fill="#7439c3"
            />
            <path
              d="M30 45.8C25.8 43.3 5 33 6.1 20.1 7.2 9.6 20.3 8.6 25.6 16.5 29.6 4.1 45.9 6.7 46.6 17.6 47.2 28.4 34 42.6 30 45.8"
              fill="url(#setup-heart-ink)"
            />
            <path
              d="M12 20.2q1.2-4.2 5.2-4.1"
              stroke="#d5bcff"
              strokeWidth="3.5"
              strokeLinecap="round"
              fill="none"
            />
            <use href="#setup-twinkle" x="37" y="27" width="19" height="19" color="#ffbc00" />
            <use href="#setup-twinkle" x="46" y="5" width="10" height="10" color="#ac80ea" />
          </symbol>
          <linearGradient id="setup-heart-ink" x1="0" x2=".3" y1="0" y2="1">
            <stop stopColor="#a273ea" />
            <stop offset="1" stopColor="#6523b7" />
          </linearGradient>
        </defs>
      </svg>

      <div className={styles.sky} aria-hidden="true">
        <svg className={styles.cloud} viewBox="0 0 520 270">
          <path
            fill="white"
            d="M0 85C52-30 179-18 208 81C247 45 324 66 330 135C377 102 458 147 480 203Q505 228 520 270H0Z"
          />
        </svg>
        <svg className={styles.cloud + " " + styles.right} viewBox="0 0 520 270">
          <path
            fill="white"
            d="M0 85C52-30 179-18 208 81C247 45 324 66 330 135C377 102 458 147 480 203Q505 228 520 270H0Z"
          />
        </svg>
        <svg className={styles.bank} viewBox="0 0 1440 330" preserveAspectRatio="none">
          <path
            fill="#ebe2ff"
            d="M0 33Q93-37 164 81C205 50 260 59 283 100C335 28 441 69 436 130C502 108 558 150 555 192C628 170 681 212 701 234C830 71 1098 196 1112 172C1123 90 1205 62 1250 110C1272 17 1364 6 1440 71V330H0Z"
          />
          <path
            fill="#f6f2ff"
            d="M0 120Q64 40 160 123C213 98 249 136 262 168C307 130 391 145 401 198Q448 161 486 190C547 116 637 173 631 221C769 127 989 199 1066 210Q1150 123 1230 165C1251 95 1322 79 1365 130Q1403 102 1440 105V330H0Z"
          />
          <path
            fill="#fff"
            d="M0 155C88 145 131 218 132 225C192 155 265 165 321 222C376 181 441 208 454 246Q660 216 740 260Q832 218 1040 250C1144 197 1201 238 1215 197C1250 175 1308 155 1343 200Q1375 134 1440 133V330H0Z"
          />
        </svg>
      </div>
      <header className={styles.nav}>
        <button
          onClick={onBack}
          className={styles.back}
          type="button"
          aria-label={lastStep ? "Back to the family questions" : "Back to the welcome screen"}
          disabled={busy}
        >
          <ChevronLeft className={styles.line} aria-hidden="true" />
        </button>
        <img alt="Story Pros" className={styles.brand} src={logo} width={880} height={317} />
        <div className={styles.step} aria-live="polite">
          <span>
            Step {step} of {totalSteps}
          </span>
          <div aria-hidden="true">
            {Array.from({ length: totalSteps }, (_, index) => (
              <i key={index} aria-current={index + 1 === step ? "step" : undefined} />
            ))}
          </div>
        </div>
      </header>
      <main ref={main} className={lastStep ? styles.finalStep : styles.content}>
        {!lastStep && <ProfileHero />}
        {children}
      </main>
    </div>
  );
}

function ProfileHero() {
  return (
    <section className={styles.hero} aria-labelledby="heading">
      <h1 id="heading" tabIndex={-1}>
        Let’s get <span className={styles.know}>to know</span>{" "}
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
      <div className={styles.reading}>
        <div className={styles.halo}></div>
        <svg aria-hidden="true" className={styles.spark + " " + styles.s1}>
          <use href="#setup-star" />
        </svg>
        <svg aria-hidden="true" className={styles.spark + " " + styles.s2}>
          <use href="#setup-twinkle" />
        </svg>
        <svg aria-hidden="true" className={styles.spark + " " + styles.s3}>
          <use href="#setup-twinkle" />
        </svg>
        <svg aria-hidden="true" className={styles.spark + " " + styles.s4}>
          <use href="#setup-star" />
        </svg>
        <svg aria-hidden="true" className={styles.spark + " " + styles.s5}>
          <use href="#setup-twinkle" />
        </svg>
        <svg aria-hidden="true" className={styles.plane} viewBox="0 0 188 113" fill="none">
          <path
            d="M3 94C37 116 122 58 86 45C51 32 52 111 144 34"
            stroke="#a680e1"
            strokeWidth="2.7"
            strokeLinecap="round"
            strokeDasharray="4 8"
          />
          <path d="M123 18 183 3 160 50 149 33 142 44 140 28Z" fill="#ffbd00" />
          <path d="M140 28 183 3 147 32 142 44Z" fill="#ec9300" />
          <path d="M123 18 183 3 140 28Z" fill="#ffda45" />
          <path d="M147 32 183 3 151 35 142 44Z" fill="#fff4a5" />
        </svg>
        <div className={styles.shadow}></div>
        <img src={reading} width={1007} height={953} alt="Dan and Daria reading a book together." />
      </div>
    </section>
  );
}

export function CommunityTitle() {
  return (
    <div className={styles.communityHeading}>
      <svg className={styles.heart} aria-hidden="true">
        <use href="#setup-heart" />
      </svg>
      <h2 id="community-title">Thank you for helping us learn more about the families we serve.</h2>
    </div>
  );
}
