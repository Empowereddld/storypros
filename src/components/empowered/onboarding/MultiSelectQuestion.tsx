import { useRef, useState, type ReactNode } from "react";
import { Check, ChevronDown } from "lucide-react";
import { cn } from "@/lib/utils";
import styles from "./Profile.module.css";

export function RequiredMark() {
  return (
    <span className={styles.requiredMark} aria-hidden="true">
      ✱
    </span>
  );
}

export function MultiSelectQuestion({
  id,
  question,
  summary,
  count,
  hint,
  showHint = false,
  error,
  children,
}: {
  id: string;
  question: string;
  summary: string;
  count?: number;
  hint: string;
  showHint?: boolean;
  error?: string;
  children: ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const button = useRef<HTMLButtonElement>(null);
  function close() {
    setOpen(false);
    button.current?.focus();
  }
  return (
    <fieldset
      className={styles.question}
      onKeyDown={(event) => {
        const { key, target } = event;
        if (open && key === "Escape") {
          event.preventDefault();
          close();
          return;
        }
        const options = Array.from(
          event.currentTarget.querySelectorAll<HTMLInputElement>('input[type="checkbox"]'),
        );
        if (target === button.current && (key === "ArrowUp" || key === "ArrowDown")) {
          event.preventDefault();
          setOpen(true);
          const first =
            options.find((item) => item.checked) ??
            options[key === "ArrowUp" ? options.length - 1 : 0];
          requestAnimationFrame(() => first?.focus());
          return;
        }
        if (!(target instanceof HTMLInputElement)) return;
        const index = options.indexOf(target);
        if (key === "Enter") {
          event.preventDefault();
          target.click();
          return;
        }
        const next: Record<string, number> = {
          ArrowDown: index + 1,
          ArrowRight: index + 1,
          ArrowUp: index - 1,
          ArrowLeft: index - 1,
          Home: 0,
          End: options.length - 1,
        };
        if (key in next) {
          event.preventDefault();
          options[(next[key] + options.length) % options.length].focus();
        }
      }}
    >
      <legend className={styles.label} id={id + "-label"}>
        {question}&nbsp;
        <RequiredMark />
      </legend>
      <p className={styles.hint} id={id + "-hint"} hidden={!showHint}>
        {hint}
      </p>
      <button
        type="button"
        ref={button}
        id={id}
        className={cn(styles.choose, summary && styles.filled)}
        aria-labelledby={id + "-label " + id + "-summary"}
        aria-expanded={open}
        aria-controls={id + "-options"}
        aria-describedby={id + (error ? "-error" : "-hint")}
        aria-invalid={!!error || undefined}
        onClick={() => {
          setOpen(!open);
          if (!open)
            requestAnimationFrame(() =>
              button.current?.closest("fieldset")?.scrollIntoView({
                block: "start",
                behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches
                  ? "auto"
                  : "smooth",
              }),
            );
        }}
      >
        <span id={id + "-summary"} aria-live="polite">
          {open && count ? count + " selected" : summary || "Select all that apply"}
        </span>
        <ChevronDown className={styles.line} aria-hidden="true" />
      </button>
      {error && (
        <p className={styles.error} role="alert" id={id + "-error"}>
          {error}
        </p>
      )}
      <div id={id + "-options"} hidden={!open}>
        <div className={styles.checklist}>
          <div className={styles.choices}>{children}</div>
          <button className={styles.done} type="button" onClick={close}>
            Done <Check className={styles.line} aria-hidden="true" />
          </button>
        </div>
      </div>
    </fieldset>
  );
}

export function CheckOption({
  value,
  label,
  checked,
  onChange,
}: {
  value: string;
  label: string;
  checked: boolean;
  onChange: () => void;
}) {
  return (
    <label className={styles.lineChoice}>
      <input
        type="checkbox"
        autoComplete="off"
        value={value}
        checked={checked}
        onChange={onChange}
      />
      <span className={styles.square} aria-hidden="true">
        <Check className={styles.line} />
      </span>
      <span>{label}</span>
    </label>
  );
}
