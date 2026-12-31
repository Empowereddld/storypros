import { ChevronLeft } from "lucide-react";
import logo from "@/assets/story-pros-logo.png";
import styles from "./SetupHeader.module.css";

type Props = {
  onBack: () => void;
  backLabel: string;
  busy?: boolean;
  step?: 1 | 2;
};

export function SetupHeader({ onBack, backLabel, busy, step }: Props) {
  return (
    <header className={styles.header}>
      <button
        className={styles.back}
        type="button"
        onClick={onBack}
        aria-label={backLabel}
        disabled={busy}
      >
        <ChevronLeft aria-hidden="true" />
      </button>
      <img alt="Story Pros" className={styles.brand} src={logo} width={880} height={317} />
      {step && (
        <div className={styles.step}>
          Step {step} of 2
          <div aria-hidden="true">
            <i className={step === 1 ? styles.current : undefined} />
            <i className={step === 2 ? styles.current : undefined} />
          </div>
        </div>
      )}
    </header>
  );
}
