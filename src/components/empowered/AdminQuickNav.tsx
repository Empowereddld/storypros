import { useEffect, useState } from "react";
import { useNavigate, useRouterState } from "@tanstack/react-router";
import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { useAuth } from "@/contexts/AuthContext";
import { isWorkspacePreview } from "@/lib/workspacePreview";

const SHOW_ON_PATHS = ["/", "/login", "/landingpage"];

/**
 * Small floating shortcut so the admin can jump straight to the
 * parent dashboard or the story library from the landing/login pages.
 */
export function AdminQuickNav() {
  const [preview, setPreview] = useState(false);
  const { user, startWorkspaceSession } = useAuth();
  const navigate = useNavigate();
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  useEffect(() => {
    setPreview(isWorkspacePreview());
  }, []);

  function openWorkspace(to: "/dashboard" | "/library" | "/home") {
    if (!user) startWorkspaceSession();
    void navigate({ to });
  }

  if (!preview || !SHOW_ON_PATHS.includes(pathname)) return null;

  const landing = pathname !== "/login";
  return (
    <div
      className={
        landing
          ? "fixed bottom-3 right-0 z-50"
          : "fixed bottom-4 right-4 z-50 flex flex-col items-end gap-2"
      }
    >
      {!landing && (
        <Button onClick={() => openWorkspace("/dashboard")} className="min-h-11 shadow-lg">
          Open main dashboard
        </Button>
      )}
      <Popover>
        <PopoverTrigger asChild>
          <Button
            type="button"
            aria-label="Admin shortcuts"
            className={
              landing
                ? "h-16 w-6 rounded-l-xl rounded-r-none border border-r-0 border-white/30 bg-white/95 p-0 text-xs font-bold text-primary shadow-md hover:bg-white lg:h-11 lg:w-auto lg:px-3"
                : "rounded-full border border-border bg-card px-4 py-2 text-xs font-bold uppercase tracking-wider text-muted-foreground shadow-lg transition hover:text-foreground"
            }
          >
            <span
              className={
                landing ? "max-lg:rotate-180 max-lg:[writing-mode:vertical-rl]" : undefined
              }
            >
              Admin
            </span>
          </Button>
        </PopoverTrigger>
        <PopoverContent
          side="top"
          align="end"
          collisionPadding={8}
          aria-label="Admin shortcuts"
          className="flex w-auto flex-col gap-2 rounded-2xl bg-card p-2 shadow-xl [&_button]:min-h-11"
        >
          <Button
            type="button"
            onClick={() => openWorkspace("/dashboard")}
            className="rounded-xl bg-primary px-4 py-2 text-sm font-bold text-primary-foreground transition hover:opacity-90"
          >
            {landing ? "Open main dashboard" : "Parent Dashboard"}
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
        </PopoverContent>
      </Popover>
    </div>
  );
}
