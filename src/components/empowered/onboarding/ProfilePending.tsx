import { useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { CHILD_AGE_OPTIONS } from "@/data/childAges";
import { ProfileLayout } from "./ProfileLayout";
import styles from "./Profile.module.css";
import loading from "./ProfilePending.module.css";

// Public layout only. Do not mount fields or read a draft before the account matches.
export function ProfilePending() {
  const navigate = useNavigate();
  const [stalled, setStalled] = useState(false);
  useEffect(() => {
    const timer = window.setTimeout(() => setStalled(true), 9000);
    return () => window.clearTimeout(timer);
  }, []);

  return (
    <ProfileLayout busy={false} pending onBack={() => navigate({ to: "/intro" })}>
      <div className={stalled ? styles.card : `${styles.card} ${loading.panel}`}>
        {stalled ? (
          <>
            <p role="status" className={loading.message}>
              Still connecting to Story Pros
            </p>
            <p className={styles.notice}>Check your connection, then try again.</p>
            <button className={styles.go} type="button" onClick={() => window.location.reload()}>
              Try again
            </button>
          </>
        ) : (
          <p role="status" className={`${loading.message} ${loading.waiting}`}>
            <span aria-hidden="true" className={loading.dots}>
              <i />
              <i />
              <i />
            </span>
            Getting the form ready…
          </p>
        )}
        <div hidden={stalled} aria-hidden="true" className={loading.outline}>
          <div className={loading.line} />
          <div className={loading.field} />
          <div className={loading.line} />
          <div className={styles.ageChoices}>
            {CHILD_AGE_OPTIONS.map((age) => (
              <div className={loading.field} key={age} />
            ))}
          </div>
          <div className={styles.community}>
            <div className={loading.line} />
            <div className={loading.field} />
            <div className={loading.line} />
            <div className={loading.field} />
          </div>
        </div>
      </div>
    </ProfileLayout>
  );
}
