import { useEffect, useState } from "react";
import { useNavigate, useRouterState } from "@tanstack/react-router";
import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { useAuth } from "@/contexts/AuthContext";
import {
  isWorkspacePreview,
  setWorkspaceAllStories,
} from "@/lib/workspacePreview";

/**
 * Small floating shortcut so the team can jump straight to the parent
 * dashboard, the story portal or the village from anywhere in the preview.
 * It never appears on the published site.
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

  if (!preview) return null;

  const signIn = pathname === "/login" || pathname === "/signup";
  return (
    <div
      className={
        signIn
          ? "fixed bottom-4 right-4 z-50 flex flex-col items-end gap-2"
          : "fixed bottom-3 right-0 z-50"
      }
    >
      {signIn && (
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
              signIn
                ? "rounded-full border border-border bg-card px-4 py-2 text-xs font-bold uppercase tracking-wider text-muted-foreground shadow-lg transition hover:text-foreground"
                : "h-16 w-6 rounded-l-xl rounded-r-none border border-r-0 border-white/30 bg-white/95 p-0 text-xs font-bold text-primary shadow-md hover:bg-white lg:h-11 lg:w-auto lg:px-3"
            }
          >
            <span
              className={
                signIn ? undefined : "max-lg:rotate-180 max-lg:[writing-mode:vertical-rl]"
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
            {signIn ? "Parent Dashboard" : "Open main dashboard"}
          </Button>
          <Button
            type="button"
            onClick={() => {
              setWorkspaceAllStories(true);
              openWorkspace("/library");
            }}
            className="rounded-xl bg-secondary px-4 py-2 text-sm font-bold text-secondary-foreground transition hover:opacity-90"
          >
            All stories
          </Button>
          <Button
            type="button"
            onClick={() => {
              setWorkspaceAllStories(false);
              openWorkspace("/library");
            }}
            className="rounded-xl bg-secondary px-4 py-2 text-sm font-bold text-secondary-foreground transition hover:opacity-90"
          >
            Three stories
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
