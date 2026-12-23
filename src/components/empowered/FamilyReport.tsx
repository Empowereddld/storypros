import { useEffect, useState } from "react";
import { Download } from "lucide-react";
import {
  downloadFamilyReport,
  getFamilyReportStatus,
  type FamilyReportStatus,
} from "@/services/familyReport";

export function FamilyReport() {
  const [status, setStatus] = useState<FamilyReportStatus | null>(null);
  const [failed, setFailed] = useState(false);
  const [busy, setBusy] = useState<number | null>(null);

  useEffect(() => {
    let active = true;
    async function refresh() {
      try {
        const next = await getFamilyReportStatus();
        if (active) {
          setStatus(next);
          setFailed(false);
        }
      } catch {
        if (active) setFailed(true);
      }
    }
    void refresh();
    const timer = window.setInterval(() => void refresh(), 60000);
    return () => {
      active = false;
      window.clearInterval(timer);
    };
  }, []);

  async function download(volume: number) {
    if (busy !== null) return;
    setBusy(volume);
    try {
      await downloadFamilyReport(volume);
      setFailed(false);
    } catch {
      setFailed(true);
    } finally {
      setBusy(null);
    }
  }

  if (!status && !failed) return null;
  const lastCheck = status && new Date(status.lastCheck);
  const late = lastCheck && Date.now() - lastCheck.getTime() > 15 * 60000;
  return (
    <section className="mt-9" aria-label="Family responses">
      <h2 className="mb-2 text-[12px] font-semibold uppercase tracking-[0.12em] text-ink-soft/80">
        Family responses
      </h2>
      <div className="rounded-xl border border-border bg-card p-4">
        <p className="text-sm text-ink-soft">
          Private Excel report. New answers are added every 10 minutes. Keep downloads secure.
        </p>
        {lastCheck && (
          <p className="mt-1 text-sm text-ink-soft">Last check {lastCheck.toLocaleString()}</p>
        )}
        {late && <p role="status">The update is overdue. New answers may still be waiting.</p>}
        {status?.volumes.map(({ volume, rows }) => (
          <button
            type="button"
            key={volume}
            className="mt-3 flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-primary px-3 py-2 text-sm font-semibold text-primary-foreground disabled:opacity-70"
            disabled={busy !== null}
            onClick={() => void download(volume)}
          >
            <Download size={18} aria-hidden="true" />
            {busy === volume ? "Downloading…" : "Download Excel"}
            {status.volumes.length > 1 && " · Part " + volume} · {rows}{" "}
            {rows === 1 ? "response" : "responses"}
          </button>
        ))}
        {failed && (
          <p className="mt-2 text-sm" role="alert">
            Couldn’t load the report. Try again in a moment.
          </p>
        )}
      </div>
    </section>
  );
}
