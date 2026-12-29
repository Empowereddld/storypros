import { useEffect, useRef, type ReactNode } from "react";
import { ChevronRight } from "lucide-react";
import { CharacterReaction } from "@/components/empowered/village/character/CharacterReaction";
import celebrate from "@/assets/dan-daria-celebrate.webp";
import { CoinIcon } from "../../StoryProsUi";
import type { useListen } from "../ListenButton";
import { useTurnVoice } from "./useTurnVoice";
import s from "./YourTurn.module.css";

interface Props {
  title: string;
  earned: number;
  total: number;
  bonus: number;
  voice: ReturnType<typeof useListen>;
  onContinue: () => void;
  children: ReactNode;
}

export function PaperCutCelebration({
  title,
  earned,
  total,
  bonus,
  voice,
  onContinue,
  children,
}: Props) {
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    heading.current?.focus({ preventScroll: true });
  }, []);
  // Allow the completion chime to finish before starting the praise.
  const { speaker, quiet } = useTurnVoice(
    voice,
    "done",
    [`You did it! You finished ${title}!`],
    750,
  );
  const coins = `You earned ${earned} coins this story. Your total is ${total} coins.`;
  return (
    <div className={s.turn}>
      <section className={s.ending}>
        <div className={s.party}>
          <img src={celebrate} alt="Dan and Daria cheering" />
          <CharacterReaction moment="cheer" className={s.celebrant} />
        </div>
        <div className={s.cheers}>
          <h1 ref={heading} tabIndex={-1}>
            You did it!
          </h1>
          {speaker("Hear the message")}
        </div>
        <p>
          You finished <strong>{title}!</strong>
        </p>
        <div className={s.reward} data-coin-summary="">
          <div className={s.tally}>
            <CoinIcon className={s.coin} />
            <div>
              <strong>Story complete</strong>
              <p>{total} coins in total</p>
            </div>
            {speaker("Hear your coins", coins, "coins")}
          </div>
          {earned > 0 && (
            <p>
              <strong>+{earned} coins this story</strong>
            </p>
          )}
          {bonus > 0 && <p>Includes {bonus} coins for finishing the story!</p>}
        </div>
        <button
          className={s.primary}
          onClick={() => {
            quiet();
            onContinue();
          }}
        >
          Continue <ChevronRight aria-hidden />
        </button>
        <div className={s.family} onClickCapture={quiet}>
          {children}
        </div>
      </section>
    </div>
  );
}
