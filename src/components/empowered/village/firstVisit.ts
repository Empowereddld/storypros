// Only a newly created character needs directions. Existing children should
// keep their familiar header. Never store the child's name or family answers.
const key = (childId: string) => "storypros_find_portal_" + childId;
const pending = new Set<string>();

export function showPortalHint(childId: string) {
  if (!childId) return false;
  try {
    return pending.has(childId) || localStorage.getItem(key(childId)) === "1";
  } catch {
    return pending.has(childId);
  }
}

export function setPortalHint(childId: string, show: boolean) {
  if (!childId) return;
  pending.delete(childId);
  try {
    if (show) localStorage.setItem(key(childId), "1");
    else localStorage.removeItem(key(childId));
  } catch {
    // The in-memory hint still works when device storage is unavailable.
    if (show) pending.add(childId);
  }
}
