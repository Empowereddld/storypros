import { useRef, useState, type FormEvent } from "react";
import { ArrowRight, Check, ChevronDown, Globe, UserRound } from "lucide-react";
import { cn } from "@/lib/utils";
import { CHILD_AGE_OPTIONS } from "@/data/childAges";
import { CommunityTitle, ProfileLayout } from "./onboarding/ProfileLayout";
import {
  AWARENESS,
  COUNTRIES,
  DIAGNOSES,
  toggleDiagnosis,
  type DiagnosisChoice,
} from "./onboarding/choices";
import styles from "./onboarding/Profile.module.css";

export interface OnboardingFormValues {
  childName: string;
  childAge: number;
}

interface DataFormScreenProps {
  onSubmit: (values: OnboardingFormValues) => Promise<void>;
  onBack: () => void;
  step: number;
  totalSteps: number;
  submitting: boolean;
  error: string | null;
}

function RequiredMark() {
  return (
    <span className={styles.requiredMark} aria-hidden="true">
      ✱
    </span>
  );
}

function errorAttributes(show: boolean, id: string) {
  if (show) return { "aria-invalid": true, "aria-describedby": id };
}

function DiagnosisQuestion({
  selected,
  onChange,
  invalid,
}: {
  selected: DiagnosisChoice[];
  onChange: (choices: DiagnosisChoice[]) => void;
  invalid: boolean;
}) {
  const [open, setOpen] = useState(false);
  const button = useRef<HTMLButtonElement>(null);
  const summary =
    selected.length > 1
      ? `${selected.length} options selected`
      : selected.length === 1
        ? DIAGNOSES[selected[0]]
        : "Select all that apply";

  function close() {
    setOpen(false);
    button.current?.focus();
  }

  return (
    <fieldset
      className={styles.question}
      onKeyDown={(event) => {
        if (open && event.key === "Escape") {
          event.preventDefault();
          close();
        }
      }}
    >
      <legend className={styles.label}>
        Has your child received any of the following diagnoses?&nbsp;
        <RequiredMark />
      </legend>
      <button
        type="button"
        ref={button}
        id="choose"
        className={cn(styles.choose, selected.length > 0 && styles.filled)}
        aria-expanded={open}
        aria-controls="options"
        aria-describedby={invalid ? "dx-error" : "dx-hint"}
        aria-invalid={invalid || undefined}
        onClick={() => {
          setOpen(!open);
          if (!open) {
            requestAnimationFrame(() =>
              button.current?.closest("fieldset")?.scrollIntoView({
                block: "start",
                behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches
                  ? "auto"
                  : "smooth",
              }),
            );
          }
        }}
      >
        <span>{summary}</span>
        <ChevronDown className={styles.line} aria-hidden="true" />
      </button>
      <span id="dx-hint" hidden>
        Required. Choose at least one response. You can select “Prefer not to answer”.
      </span>
      {invalid && (
        <p className={styles.error} role="alert" id="dx-error">
          Choose an answer or select “Prefer not to answer”.
        </p>
      )}
      <div id="options" hidden={!open}>
        <div className={styles.checklist}>
          {(Object.keys(DIAGNOSES) as DiagnosisChoice[]).map((id) => (
            <label key={id} className={styles.lineChoice}>
              <input
                type="checkbox"
                autoComplete="off"
                value={id}
                checked={selected.includes(id)}
                onChange={() => onChange(toggleDiagnosis(selected, id))}
              />
              <span className={styles.square} aria-hidden="true">
                <Check className={styles.line} />
              </span>
              <span>{DIAGNOSES[id]}</span>
            </label>
          ))}
          <button className={styles.done} type="button" onClick={close}>
            Done <Check className={styles.line} aria-hidden="true" />
          </button>
        </div>
      </div>
    </fieldset>
  );
}

export function DataFormScreen({
  onSubmit,
  onBack,
  step,
  totalSteps,
  submitting,
  error,
}: DataFormScreenProps) {
  const [name, setName] = useState("");
  const [age, setAge] = useState<number | null>(null);
  const [country, setCountry] = useState("");
  const [awareness, setAwareness] = useState("");
  const [diagnoses, setDiagnoses] = useState<DiagnosisChoice[]>([]);
  const [attempted, setAttempted] = useState(false);

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submitting) return;
    if (!name.trim() || age === null || !country || !awareness || !diagnoses.length) {
      setAttempted(true);
      const form = event.currentTarget;
      requestAnimationFrame(() => {
        const first = form.querySelector<HTMLElement>('[aria-invalid="true"]');
        first?.focus({ preventScroll: true });
        first?.scrollIntoView({ block: "center" });
      });
      return;
    }
    // Keep community responses in this component only. Never pass them to the profile API.
    void onSubmit({ childName: name.trim(), childAge: age });
  }

  return (
    <ProfileLayout onBack={onBack} busy={submitting} step={step} totalSteps={totalSteps}>
      <form
        className={styles.card}
        aria-label="Child’s profile"
        noValidate
        autoComplete="off"
        onSubmit={submit}
        aria-busy={submitting}
      >
        <fieldset disabled={submitting}>
          <p className={styles.requiredNote}>
            <RequiredMark /> All 5 questions are required.
          </p>
          <label className={styles.label} htmlFor="nickname">
            Child’s name or nickname&nbsp;
            <RequiredMark />
          </label>
          <div className={styles.textField}>
            <UserRound className={styles.line} aria-hidden="true" />
            <input
              id="nickname"
              autoCapitalize="words"
              placeholder="First name or nickname"
              autoComplete="off"
              spellCheck={false}
              maxLength={32}
              required
              value={name}
              onChange={(event) => setName(event.target.value)}
              {...errorAttributes(attempted && !name.trim(), "name-error")}
            />
          </div>
          {attempted && !name.trim() && (
            <p className={styles.error} role="alert" id="name-error">
              Enter a first name or nickname.
            </p>
          )}
          <fieldset className={styles.ages}>
            <legend className={styles.label}>
              How old is your child?&nbsp;
              <RequiredMark />
            </legend>
            <div className={styles.ageChoices}>
              {CHILD_AGE_OPTIONS.map((value) => (
                <label key={value} className={styles.chip}>
                  <input
                    type="radio"
                    name="age"
                    value={value}
                    aria-label={`${value} years old`}
                    autoComplete="off"
                    required
                    checked={age === value}
                    onChange={() => setAge(value)}
                    {...errorAttributes(attempted && age === null, "age-error")}
                  />
                  <span>{value}</span>
                </label>
              ))}
            </div>
            {attempted && age === null && (
              <p className={styles.error} role="alert" id="age-error">
                Choose your child’s age.
              </p>
            )}
          </fieldset>

          <section className={styles.community} aria-labelledby="community-title">
            <CommunityTitle />
            <div className={styles.question}>
              <label className={styles.label} htmlFor="country">
                What country do you live in?&nbsp;
                <RequiredMark />
              </label>
              <div className={cn(styles.textField, styles.select)}>
                <Globe className={styles.line} aria-hidden="true" />
                <select
                  id="country"
                  autoComplete="off"
                  required
                  className={country ? styles.filled : undefined}
                  value={country}
                  onChange={(event) => setCountry(event.target.value)}
                  {...errorAttributes(attempted && !country, "country-error")}
                >
                  <option value="">Choose a country</option>
                  {COUNTRIES.map(({ code, label }) => (
                    <option key={code} value={code}>
                      {label}
                    </option>
                  ))}
                </select>
                <ChevronDown className={cn(styles.line, styles.down)} aria-hidden="true" />
              </div>
              {attempted && !country && (
                <p className={styles.error} role="alert" id="country-error">
                  Choose your country.
                </p>
              )}
            </div>
            <fieldset className={styles.question}>
              <legend className={styles.label}>
                Before discovering Story Pros, had you heard of Developmental Language Disorder
                (DLD)?&nbsp;
                <RequiredMark />
              </legend>
              <div className={styles.radioChoices}>
                {AWARENESS.map((value) => (
                  <label key={value} className={styles.chip}>
                    <input
                      type="radio"
                      name="awareness"
                      value={value}
                      autoComplete="off"
                      required
                      checked={awareness === value}
                      onChange={() => setAwareness(value)}
                      {...errorAttributes(attempted && !awareness, "awareness-error")}
                    />
                    <span>{value}</span>
                  </label>
                ))}
              </div>
              {attempted && !awareness && (
                <p className={styles.error} role="alert" id="awareness-error">
                  Choose one answer.
                </p>
              )}
            </fieldset>
            <DiagnosisQuestion
              selected={diagnoses}
              onChange={setDiagnoses}
              invalid={attempted && diagnoses.length === 0}
            />
          </section>
          {error && (
            <p className={styles.failure} role="alert">
              {error}
            </p>
          )}
          <button className={styles.go} type="submit" disabled={submitting}>
            {submitting ? "Saving…" : "Continue"}{" "}
            <ArrowRight className={styles.line} aria-hidden="true" />
          </button>
        </fieldset>
        <p className={styles.assurance}>
          No diagnosis is needed to enjoy Story Pros.
          <br />
          We only save the name and age from this screen.{" "}
          <a className={styles.privacy} href="/privacy" target="_blank" rel="noopener noreferrer">
            Privacy<span className="sr-only"> (opens in a new tab)</span>
          </a>
        </p>
      </form>
    </ProfileLayout>
  );
}
