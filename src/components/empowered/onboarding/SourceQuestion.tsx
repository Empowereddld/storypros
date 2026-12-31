import { BookOpen, Globe, MessageCircle, UsersRound } from "lucide-react";
import { CheckOption, MultiSelectQuestion } from "./MultiSelectQuestion";
import styles from "./Profile.module.css";

const groups = [
  {
    title: "Books and resources",
    Icon: BookOpen,
    labels: [
      "Dan and Daria books",
      "Dan and Daria music",
      "Podcast",
      "Free printables or resources",
    ],
  },
  {
    title: "Social media",
    Icon: MessageCircle,
    labels: ["Private Facebook group", "Facebook page", "YouTube channel", "Instagram"],
  },
  {
    title: "Recommendations",
    Icon: UsersRound,
    labels: ["Friend or family member", "Speech therapist or SLP", "Teacher or school"],
  },
  {
    title: "Web and email",
    Icon: Globe,
    labels: ["Empowered DLD website", "Email newsletter", "Google or another search"],
  },
];
const unsure = "I don’t remember";
const other = "Other";

export type Discovery = { sources: string[]; detail: string };

export function SourceQuestion({
  value,
  onChange,
  invalid,
  invalidOther,
}: {
  value: Discovery;
  onChange: (next: Discovery) => void;
  invalid: boolean;
  invalidOther: boolean;
}) {
  const { sources, detail } = value;

  function toggle(label: string) {
    const next = sources.includes(label)
      ? sources.filter((item) => item !== label)
      : label === unsure
        ? [unsure]
        : [...sources.filter((item) => item !== unsure), label];
    onChange({ sources: next, detail: next.includes(other) ? detail : "" });
  }

  function option(label: string) {
    return (
      <CheckOption
        key={label}
        value={label}
        label={label}
        checked={sources.includes(label)}
        onChange={() => toggle(label)}
      />
    );
  }

  return (
    <>
      <MultiSelectQuestion
        id="sources"
        count={sources.length}
        question="How did you hear about Story Pros?"
        summary={sources.length > 3 ? sources.length + " selected" : sources.join(", ")}
        hint="Required. Select all that apply, or choose “I don’t remember”."
        error={invalid ? "Select at least one option or choose “I don’t remember”." : undefined}
      >
        <div className={styles.sources}>
          <div className={styles.extras}>{option(unsure)}</div>
          {groups.map(({ title, Icon, labels }) => (
            <div key={title} role="group" aria-label={title}>
              <h3>
                <Icon aria-hidden="true" />
                {title}
              </h3>
              {labels.map(option)}
            </div>
          ))}
          <div className={styles.extras}>{option(other)}</div>
        </div>
      </MultiSelectQuestion>
      {sources.includes(other) && (
        <div className={styles.writeIn}>
          <label htmlFor="other-source">
            Tell us where <span>(optional)</span>
          </label>
          <div className={styles.textField}>
            <input
              id="other-source"
              autoComplete="off"
              spellCheck={false}
              maxLength={80}
              placeholder="For example, a workshop"
              aria-invalid={invalidOther || undefined}
              aria-describedby={invalidOther ? "other-error" : "other-hint"}
              value={detail}
              onChange={(event) => onChange({ sources, detail: event.target.value })}
            />
          </div>
          {invalidOther ? (
            <p id="other-error" className={styles.error} role="alert">
              Just name the source. Leave out names, contact details and links, or leave this blank.
            </p>
          ) : (
            <p id="other-hint">Please leave out names and contact details.</p>
          )}
        </div>
      )}
    </>
  );
}
