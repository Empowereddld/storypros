import { useNavigate } from "@tanstack/react-router";
import type { ReactNode } from "react";
import { SetupHeader } from "./onboarding/SetupHeader";
import setup from "./onboarding/SetupHeader.module.css";
import styles from "./AuthLayout.module.css";

type Props = {
  children: ReactNode;
  busy: boolean;
  firstStep?: boolean;
  onBack?: () => void;
  backLabel?: string;
  footer?: ReactNode;
};

export function AuthLayout({
  children,
  busy,
  firstStep,
  onBack,
  backLabel = "Back to Story Pros",
  footer,
}: Props) {
  const navigate = useNavigate();
  return (
    <div className={setup.page}>
      <SetupHeader
        step={firstStep ? 1 : undefined}
        busy={busy}
        onBack={onBack ?? (() => navigate({ to: "/" }))}
        backLabel={backLabel}
      />
      <main className={styles.main}>{children}</main>
      {footer}
    </div>
  );
}
