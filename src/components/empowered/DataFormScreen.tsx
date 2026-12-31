import { useContext, useState } from "react";
import { ArrowRight, ChevronDown, Globe, UserRound, UsersRound } from "lucide-react";
import type { FamilyAnswers } from "@/services/familyReport";
import { cn } from "@/lib/utils";
import { CHILD_AGE_OPTIONS } from "@/data/childAges";
import { CommunityTitle, ProfileLayout } from "./onboarding/ProfileLayout";
import { COUNTRIES, DIAGNOSES, toggleDiagnosis, type DiagnosisChoice } from "./onboarding/choices";
import { CheckOption, MultiSelectQuestion, RequiredMark } from "./onboarding/MultiSelectQuestion";
import { ProfileDraft } from "./onboarding/ProfileDraft";
import { SourceQuestion } from "./onboarding/SourceQuestion";
import styles from "./onboarding/Profile.module.css";

export interface OnboardingFormValues {
  childName: string;
  childAge: number;
}

interface DataFormScreenProps {
  onSubmit: (values: OnboardingFormValues, answers: FamilyAnswers) => Promise<void>;
  profileSaved: boolean;
  onBack: () => void;
  submitting: boolean;
  error: string | null;
}

function errorAttributes(show: boolean, id: string) {
  if (show) return { "aria-invalid": true, "aria-describedby": id };
}

export function DataFormScreen({
  onSubmit,
  profileSaved,
  onBack,
  submitting,
  error,
}: DataFormScreenProps) {
  const { draft, update } = useContext(ProfileDraft)!;
  const { name, age, country, discovery, diagnoses } = draft;
  const firstName = name.trim().split(/\s+/)[0];
  const [attempted, setAttempted] = useState(false);
  const other = discovery.detail.trim();
  const namePart = firstName.toLowerCase();
  const invalidOther =
    /[@\p{Cc}\uFFFF\uFFFE]|https?:\/\/|www\.|^[=+~-]|(?:[0-9][^0-9]*){7}/iu.test(other) ||
    (namePart.length > 1 &&
      other
        .toLowerCase()
        .split(/[^\p{L}\p{M}]+/u)
        .includes(namePart));

  function advance(form: HTMLFormElement) {
    if (submitting) return;
    if (
      !name.trim() ||
      age === null ||
      !country ||
      !discovery.sources.length ||
      !diagnoses.length ||
      invalidOther
    ) {
      setAttempted(true);
      requestAnimationFrame(() => {
        const first = form.querySelector<HTMLElement>('[aria-invalid="true"]');
        first?.focus({ preventScroll: true });
        first?.scrollIntoView({ block: "center" });
      });
      return;
    }
    const profile = { childName: name.trim(), childAge: age };
    const answers = {
      country,
      age,
      diagnoses: diagnoses.map((id) => DIAGNOSES[id]),
      sources: discovery.sources,
      other,
    };
    void onSubmit(profile, answers);
  }

  return (
    <ProfileLayout onBack={onBack} busy={submitting || profileSaved}>
      <form
        className={styles.card}
        aria-label="Child’s profile"
        noValidate
        autoComplete="off"
        // Pressing Enter in a text field does not opt a family into sharing.
        onSubmit={(event) => event.preventDefault()}
        aria-busy={submitting}
      >
        <fieldset disabled={submitting || profileSaved}>
          <p className={styles.requiredNote}>
            <RequiredMark /> Enter a name and age, then answer three family questions.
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
              onChange={(event) => update({ name: event.target.value })}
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
                    onChange={() => update({ age: value })}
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
            <p className={styles.notice}>
              Your answers help us serve families better. We save them with your child’s age,
              without names.
            </p>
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
                  onChange={(event) => update({ country: event.target.value })}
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
            <MultiSelectQuestion
              id="choose"
              question="Has your child received any of the following diagnoses?"
              summary={
                diagnoses.length > 1
                  ? diagnoses.length + " options selected"
                  : diagnoses.length
                    ? DIAGNOSES[diagnoses[0]]
                    : ""
              }
              hint="No diagnosis is needed. You can choose “Prefer not to answer”."
              showHint
              error={
                attempted && !diagnoses.length
                  ? "Choose an answer or select “Prefer not to answer”."
                  : undefined
              }
            >
              {(Object.keys(DIAGNOSES) as DiagnosisChoice[]).map((id) => (
                <CheckOption
                  key={id}
                  value={id}
                  label={DIAGNOSES[id]}
                  checked={diagnoses.includes(id)}
                  onChange={() => update({ diagnoses: toggleDiagnosis(diagnoses, id) })}
                />
              ))}
            </MultiSelectQuestion>
            <SourceQuestion
              value={discovery}
              onChange={(next) => update({ discovery: next })}
              invalid={attempted && discovery.sources.length === 0}
              invalidOther={attempted && invalidOther}
            />
          </section>
        </fieldset>
        {!error && (
          <div className={styles.handoff} id="handoff">
            <span>
              <UsersRound aria-hidden="true" />
            </span>
            <div>
              <strong>Next, it’s {firstName || "your child"}’s turn.</strong>
              <p>
                {firstName ? (
                  <>Wait for “Hi,&nbsp;{firstName}!” before you pass the device.</>
                ) : (
                  "Wait for Dan and Daria to say hello before passing the device."
                )}
              </p>
            </div>
          </div>
        )}
        {error && (
          <p className={styles.failure} role="alert">
            {error}
          </p>
        )}
        <button
          className={styles.go}
          aria-describedby={error ? undefined : "handoff"}
          type="button"
          onClick={(event) => advance(event.currentTarget.form!)}
          disabled={submitting}
        >
          {submitting ? "Saving…" : profileSaved ? "Try again" : "Share & continue"}
          <ArrowRight className={styles.line} aria-hidden="true" />
        </button>
      </form>
    </ProfileLayout>
  );
}
