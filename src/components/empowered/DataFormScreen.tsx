import { useState } from "react";
import { ArrowRight, ChevronDown, Globe, UserRound } from "lucide-react";
import type { FamilyAnswers } from "@/services/familyReport";
import { cn } from "@/lib/utils";
import { CHILD_AGE_OPTIONS } from "@/data/childAges";
import { CommunityTitle, ProfileLayout } from "./onboarding/ProfileLayout";
import { COUNTRIES, DIAGNOSES, toggleDiagnosis, type DiagnosisChoice } from "./onboarding/choices";
import { CheckOption, MultiSelectQuestion, RequiredMark } from "./onboarding/MultiSelectQuestion";
import { SourceQuestion, type Discovery } from "./onboarding/SourceQuestion";
import { StoryCluesSetup } from "./onboarding/StoryCluesSetup";
import styles from "./onboarding/Profile.module.css";

export interface OnboardingFormValues {
  childName: string;
  childAge: number;
  storyClues: boolean;
}

interface DataFormScreenProps {
  onSubmit: (values: OnboardingFormValues, answers: FamilyAnswers | null) => Promise<void>;
  reportUnconfirmed: boolean;
  profileSaved: boolean;
  onBack: () => void;
  step: number;
  totalSteps: number;
  submitting: boolean;
  error: string | null;
}

function errorAttributes(show: boolean, id: string) {
  if (show) return { "aria-invalid": true, "aria-describedby": id };
}

export function DataFormScreen({
  onSubmit,
  reportUnconfirmed,
  profileSaved,
  onBack,
  step,
  totalSteps,
  submitting,
  error,
}: DataFormScreenProps) {
  const [name, setName] = useState("");
  const [age, setAge] = useState<number | null>(null);
  const [country, setCountry] = useState("");
  const [discovery, setDiscovery] = useState<Discovery>({ sources: [], detail: "" });
  const [showClues, setShowClues] = useState(false);
  const [storyClues, setStoryClues] = useState(false);
  const [diagnoses, setDiagnoses] = useState<DiagnosisChoice[]>([]);
  const [attempted, setAttempted] = useState(false);
  const [sharing, setSharing] = useState(false);
  const other = discovery.detail.trim();
  const namePart = name.trim().toLowerCase().split(/\s+/)[0];
  const invalidOther =
    /[@\p{Cc}\uFFFF\uFFFE]|https?:\/\/|www\.|^[=+~-]|(?:[0-9][^0-9]*){7}/iu.test(other) ||
    (namePart.length > 1 &&
      other
        .toLowerCase()
        .split(/[^\p{L}\p{M}]+/u)
        .includes(namePart));

  function advance(form: HTMLFormElement, share: boolean) {
    if (submitting) return;
    setSharing(share);
    if (
      !name.trim() ||
      age === null ||
      (share && (!country || !discovery.sources.length || !diagnoses.length || invalidOther))
    ) {
      setAttempted(true);
      requestAnimationFrame(() => {
        const first = form.querySelector<HTMLElement>('[aria-invalid="true"]');
        first?.focus({ preventScroll: true });
        first?.scrollIntoView({ block: "center" });
      });
      return;
    }
    setShowClues(true);
  }

  if (showClues && age !== null) {
    const profile = { childName: name.trim(), childAge: age, storyClues };
    const answers = sharing
      ? {
          country,
          age,
          diagnoses: diagnoses.map((id) => DIAGNOSES[id]),
          sources: discovery.sources,
          other,
        }
      : null;
    return (
      <ProfileLayout
        onBack={() => setShowClues(false)}
        busy={submitting || profileSaved}
        step={step + 1}
        totalSteps={totalSteps}
      >
        <StoryCluesSetup
          enabled={storyClues}
          onChange={setStoryClues}
          submitting={submitting}
          error={error}
          onContinue={() => void onSubmit(profile, answers)}
          onSkipRetry={reportUnconfirmed ? () => void onSubmit(profile, null) : undefined}
        />
      </ProfileLayout>
    );
  }

  return (
    <ProfileLayout onBack={onBack} busy={submitting} step={step} totalSteps={totalSteps}>
      <form
        className={styles.card}
        aria-label="Child’s profile"
        noValidate
        autoComplete="off"
        // Pressing Enter in a text field does not opt a family into sharing.
        onSubmit={(event) => event.preventDefault()}
        aria-busy={submitting}
      >
        <fieldset disabled={submitting}>
          <p className={styles.requiredNote}>
            <RequiredMark /> Enter a name and age to set up your child’s profile.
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
            <p className={styles.notice}>
              If you choose to share, Empowered DLD saves your child’s age and the next three
              answers in a private Excel file when you finish setup. The report excludes names and
              stays separate from your child’s profile.{" "}
              <a
                className={styles.privacy}
                href="/privacy"
                target="_blank"
                rel="noopener noreferrer"
              >
                Privacy<span className="sr-only"> (opens in a new tab)</span>
              </a>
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
                  onChange={(event) => setCountry(event.target.value)}
                  {...errorAttributes(attempted && sharing && !country, "country-error")}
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
              {attempted && sharing && !country && (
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
              hint="Required. Choose at least one response. You can select “Prefer not to answer”."
              error={
                attempted && sharing && !diagnoses.length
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
                  onChange={() => setDiagnoses(toggleDiagnosis(diagnoses, id))}
                />
              ))}
            </MultiSelectQuestion>
            <SourceQuestion
              value={discovery}
              onChange={setDiscovery}
              invalid={attempted && sharing && discovery.sources.length === 0}
              invalidOther={attempted && sharing && invalidOther}
            />
          </section>
          <button
            className={styles.go}
            type="button"
            onClick={(event) => advance(event.currentTarget.form!, true)}
            disabled={submitting}
          >
            Share &amp; continue <ArrowRight className={styles.line} aria-hidden="true" />
          </button>
          <button
            className={styles.skip}
            type="button"
            onClick={(event) => advance(event.currentTarget.form!, false)}
          >
            Continue without sharing
          </button>
        </fieldset>
        <p className={styles.assurance}>
          Your child can enjoy Story Pros either way. No diagnosis is needed.
        </p>
      </form>
    </ProfileLayout>
  );
}
