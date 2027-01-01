/** Workspace shortcuts are local UI previews, never access to cloud accounts. */
export const WORKSPACE_SESSION_KEY = "storypros_workspace_session";
const ALL_STORIES_KEY = "storypros_workspace_all_stories";

export function isWorkspacePreviewHost(hostname: string): boolean {
  return hostname === "localhost" || hostname === "127.0.0.1" ||
    (hostname.startsWith("id-preview--") && hostname.endsWith(".lovable.app")) ||
    hostname.endsWith(".lovableproject.com");
}

export function isWorkspacePreview(): boolean {
  return typeof window !== "undefined" && isWorkspacePreviewHost(window.location.hostname);
}

/** True while the editor-only local workspace session is open. */
export function isWorkspaceSessionActive(): boolean {
  if (!isWorkspacePreview()) return false;
  try {
    const raw = localStorage.getItem(WORKSPACE_SESSION_KEY);
    if (!raw) return false;
    const role = (JSON.parse(raw) as { role?: unknown })?.role;
    return role === "parent" || role === "slp" || role === "teacher";
  } catch {
    return false;
  }
}

/** True while the preview workspace is set to show every story in the portal. */
export function isWorkspaceAllStories(): boolean {
  if (!isWorkspacePreview()) return false;
  try {
    return localStorage.getItem(ALL_STORIES_KEY) === "true";
  } catch {
    return false;
  }
}

/** Turn the every-story portal on or off for this preview workspace. */
export function setWorkspaceAllStories(on: boolean): void {
  if (!isWorkspacePreview()) return;
  try {
    if (on) localStorage.setItem(ALL_STORIES_KEY, "true");
    else localStorage.removeItem(ALL_STORIES_KEY);
  } catch {
    /* Keep this visit's state. */
  }
}
