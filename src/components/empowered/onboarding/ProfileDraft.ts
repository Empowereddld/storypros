import { createContext, useState } from "react";
import { useMatches } from "@tanstack/react-router";
import { useAuth } from "@/contexts/AuthContext";
import type { Discovery } from "./SourceQuestion";
import type { DiagnosisChoice } from "./choices";

type Draft = {
  name: string;
  age: number | null;
  country: string;
  discovery: Discovery;
  diagnoses: DiagnosisChoice[];
};

const empty: Draft = {
  name: "",
  age: null,
  country: "",
  discovery: { sources: [], detail: "" },
  diagnoses: [],
};

export const ProfileDraft = createContext<{
  draft: Draft;
  update: (fields: Partial<Draft>) => void;
} | null>(null);

// Welcome and profile setup are separate routes. Keep answers in React memory
// only while this parent visits those two screens, never in history or storage.
export function useProfileDraftState() {
  const { user } = useAuth();
  const inSetup = useMatches({
    select: (matches) => /^\/(intro|onboarding\/profile)\/?$/.test(matches.at(-1)?.pathname ?? ""),
  });
  const owner = inSetup ? user?.id : undefined;
  const [saved, setSaved] = useState<{ owner: string; answers: Draft } | null>(null);
  if (saved && saved.owner !== owner) setSaved(null);
  const draft = saved?.answers ?? empty;
  function update(fields: Partial<Draft>) {
    if (owner) setSaved({ owner, answers: { ...draft, ...fields } });
  }
  return { draft, update };
}
