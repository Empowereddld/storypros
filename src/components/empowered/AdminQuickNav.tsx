import { useEffect, useState } from "react";
import { useNavigate, useRouterState } from "@tanstack/react-router";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/contexts/AuthContext";
import { isWorkspacePreview } from "@/lib/workspacePreview";
import { WORKSPACE_PERSONA_ID } from "@/services/demoAccounts";

const SHOW_ON_PATHS = ["/", "/login", "/landingpage"];

/**
 * Small floating shortcut so the admin can jump straight to the
 * parent dashboard or the story library from the landing/login pages.
 */
export function AdminQuickNav() {
  const [open, setOpen] = useState(false);
  const [preview, setPreview] = useState(false);
  const { user, startDemoSession } = useAuth();
  const navigate = useNavigate();
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  useEffect(() => { setPreview(isWorkspacePreview()); }, []);

  function openWorkspace(to: "/dashboard" | "/library" | "/home") {
    if (!user) startDemoSession(WORKSPACE_PERSONA_ID, { workspace: true });
    void navigate({ to });
  }

  if (!preview || !SHOW_ON_PATHS.includes(pathname)) return null;

  return (
    <div className="fixed bottom-4 right-4 z-50 flex flex-col items-end gap-2">
      {open && (
        <div className="flex flex-col gap-2 rounded-2xl border border-border bg-card p-2 shadow-xl">
          <Button
            type="button"
            onClick={() => openWorkspace("/dashboard")}
            className="rounded-xl bg-primary px-4 py-2 text-sm font-bold text-primary-foreground transition hover:opacity-90"
          >
            Parent Dashboard
          </Button>
          <Button
            type="button"
            onClick={() => openWorkspace("/library")}
            className="rounded-xl bg-secondary px-4 py-2 text-sm font-bold text-secondary-foreground transition hover:opacity-90"
          >
            Stories
          </Button>
          <Button
            type="button"
            onClick={() => openWorkspace("/home")}
            className="rounded-xl bg-muted px-4 py-2 text-sm font-bold text-foreground transition hover:opacity-90"
          >
            Kids Home
          </Button>
        </div>
      )}
      <Button onClick={() => openWorkspace("/dashboard")} className="min-h-11 shadow-lg">
        Open main dashboard
      </Button>
      <Button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-label="Admin shortcuts"
        className="rounded-full border border-border bg-card px-4 py-2 text-xs font-bold uppercase tracking-wider text-muted-foreground shadow-lg transition hover:text-foreground"
      >
        Admin
      </Button>
    </div>
  );
}
