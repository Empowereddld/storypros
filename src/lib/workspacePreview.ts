/** Workspace shortcuts are local UI previews, never access to cloud accounts. */
export function isWorkspacePreviewHost(hostname: string): boolean {
  return hostname === "localhost" || hostname === "127.0.0.1" ||
    (hostname.startsWith("id-preview--") && hostname.endsWith(".lovable.app")) ||
    hostname.endsWith(".lovableproject.com");
}

export function isWorkspacePreview(): boolean {
  return typeof window !== "undefined" && isWorkspacePreviewHost(window.location.hostname);
}