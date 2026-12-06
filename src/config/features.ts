/* ─────────────────────────────────────────────
 * Feature flags
 * Flip these to bring hidden surfaces back —
 * the code paths behind them stay intact.
 * ───────────────────────────────────────────── */

export const FEATURES = {
  /**
   * SLP / teacher accounts, sharing codes, caseload dashboard.
   * Hidden for the parent-first web launch: signup assumes parent.
   */
  slp: false,

  /**
   * The "Grown-Up Check" gate on settings/paywall.
   * Off for web (kids may click around freely); required again
   * for app-store Kids Category builds.
   */
  parentGate: false,

  /** Floating decorative stars / mini paper planes. */
  decorations: false,
} as const;

/**
 * Upload retell recordings to the cloud (retell_recordings table + the
 * retell-recordings storage bucket) and show the parent Retell Library.
 * Off for the beta: children can still record, play back, re-record and
 * delete on the recording screen, but audio stays in memory on the device.
 * Settings keeps "Delete all voice recordings now" for older recordings.
 */
export const SAVE_RETELL_RECORDINGS = false;
