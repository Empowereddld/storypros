/**
 * Editor workspace data
 *
 * The preview-only workspace uses local sample data so the team can inspect
 * the app without signing in. It never creates a cloud account or session.
 */
import { startPremiumSubscription } from "./subscription";

export type WorkspaceRole = "parent" | "slp" | "teacher";

export interface WorkspacePersona {
  id: string;
  displayName: string;
  email: string;
  childId: string;
  childName: string;
}

export const WORKSPACE_PERSONA_ID = "preview-workspace";

export const WORKSPACE_PERSONA: WorkspacePersona = {
  id: WORKSPACE_PERSONA_ID,
  displayName: "App Workspace",
  email: "workspace@storypros.app",
  childId: "preview-workspace-child",
  childName: "Ava",
};

const SEEDED_KEY_PREFIX = "storypros_workspace_seeded_";

/** Populate the local workspace child with realistic-looking sample progress. */
export function seedWorkspacePersonaData(persona: WorkspacePersona): void {
  if (typeof window === "undefined") return;
  const seededKey = SEEDED_KEY_PREFIX + persona.id;
  if (localStorage.getItem(seededKey) === "true") return;

  const now = new Date();
  const daysAgo = (d: number) => {
    const date = new Date(now);
    date.setDate(date.getDate() - d);
    return date.toISOString();
  };

  localStorage.setItem(
    `storypros_progress_${persona.childId}`,
    JSON.stringify({
      completions: [
        {
          storyId: "dan-and-the-paper-cut",
          completedAt: daysAgo(5),
          firstAttemptAccuracy: 0.9,
          replayCount: 0,
          domainScores: {
            listening: 92,
            story_structure: 88,
            vocabulary: 90,
            grammar: 85,
            phonological: 90,
          },
          overallScore: 89,
        },
        {
          storyId: "darias-carnival-ticket",
          completedAt: daysAgo(2),
          firstAttemptAccuracy: 0.8,
          replayCount: 0,
          domainScores: {
            listening: 84,
            story_structure: 78,
            vocabulary: 80,
            grammar: 76,
            phonological: 82,
          },
          overallScore: 80,
        },
      ],
      attempts: [],
      paperPlanes: 55,
      currentLevel: 1,
      streak: 2,
      lastPlayedDate: now.toISOString().slice(0, 10),
    }),
  );

  const shop = JSON.parse(localStorage.getItem("storypros_shop") || "{}");
  shop[persona.childId] = ["plane-classic", "badge-first-story"];
  localStorage.setItem("storypros_shop", JSON.stringify(shop));

  void startPremiumSubscription(persona.childId);
  localStorage.setItem(seededKey, "true");
}
