import { useState } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { useVillageSettings } from "../useVillageSettings";
import { useDressedCharacter } from "./profile";
import { CharacterModel } from "./CharacterModel";

type Props = { moment: "think" | "calm" | "cheer"; className?: string };
export function CharacterReaction({ moment, className }: Props) {
  const { activeChild, children } = useAuth();
  const { reduce } = useVillageSettings();
  const look = useDressedCharacter(activeChild?.id ?? children[0]?.id ?? "");
  const [ready, setReady] = useState<boolean>();
  if (!look || ready === false) return null;
  const portrait = moment !== "cheer";
  return (
    <span
      data-ready={ready || undefined}
      aria-hidden="true"
      className={className}
      style={{
        ...(portrait
          ? {
              borderRadius: "50%",
              overflow: "hidden",
              background: "linear-gradient(135deg,#fff4bf,#ffdb8c)",
            }
          : {}),
        aspectRatio: portrait ? "1" : "4 / 5",
        ...(ready ? {} : { position: "absolute", visibility: "hidden", pointerEvents: "none" }),
      }}
    >
      <CharacterModel
        look={look}
        moment={moment}
        portrait={portrait}
        reduce={reduce}
        onReady={setReady}
      />
    </span>
  );
}
