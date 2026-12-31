import { pens } from "../village/pens";

const sheen = "#fff5dc40";
const shade = "#250f3138";

export function longBack(c: CanvasRenderingContext2D, id: number, col: string) {
  const { p, transform, end, grad } = pens(c);
  if (id === 15) {
    // High ponytail with a turned-up tip and a visible scrunchie.
    const tail =
      "M17 -39 C28 -68 59 -60 58 -31 C58 -14 45 -4 60 10 " +
      "C52 16 44 13 41 8 Q42 14 47 19 C28 14 32 -9 33 -20 Q35 -36 17 -39Z";
    p(tail, col);
    p(tail, grad(-57, 16, "#fff0c813", "#14092109", "#270f284d"));
    p("M31 -47 C44 -53 55 -41 52 -26 C49 -38 44 -45 31 -47Z", sheen);
    p("M43 -24 Q38 -9 43 -2", null, "#fff7ec29", 2.5);
    p("M16 -35 Q23 -49 31 -37", null, "#92295c", 10);
    p("M16 -36 Q23 -50 31 -38", null, "#f86995", 9);
    p("M21 -43 Q24 -45 26 -43", null, "#ffe0c9", 2.6);
    return;
  }
  if (id !== 21) return;
  for (const side of [-1, 1]) {
    transform(0, 0, 0, side, side === 1 ? 0.97 : 1);
    const length =
      "M14 -37 C37 -40 44 -23 42 -10 C40 4 55 6 49 21 " +
      "C44 31 43 36 53 40 Q46 48 39 46 Q39 51 45 53 " +
      "C30 60 20 47 23 37 Q17 32 19 16Z";
    p(length, col);
    p(length, grad(-30, 56, "#32132b00", "#2a13342b", "#200b2d57"));
    p("M27 11 C53 20 20 35 39 49 Q14 42 27 11Z", shade);
    p("M33 -22 C30 0 54 8 42 25 Q35 37 47 41 Q31 45 25 25Z", col);
    p("M40 6 Q47 14 41 23 Q37 30 38 33 Q35 30 38 21 Q42 14 40 6Z", sheen);
    p("M29 34 Q27 41 33 46", null, "#ffebd82c", 2.2);
    end();
  }
}

export function longTop(c: CanvasRenderingContext2D, id: number, col: string) {
  const { p, grad } = pens(c);
  if (id === 15) {
    p(
      "M-35 1 C-44 -44 -3 -51 20 -41 Q42 -34 35 0 " +
        "Q28 -19 13 -26 Q-14 -13 -23 -19 Q-29 -13 -35 1Z",
      col,
    );
    p("M-31 -15 C-29 -34 -6 -42 13 -38 Q-16 -34 -31 -15Z", sheen);
    p("M-20 -23 Q-8 -22 8 -32 M21 -33 Q30 -28 32 -19", null, "#ffefd828", 2.4);
    return;
  }
  if (id !== 21) return;
  const crown =
    "M8 -43 C21 -51 45 -33 40 -12 Q37 -3 41 3 Q23 -2 16 -18 " +
    "Q12 -23 8 -23 Q-1 -16 -15 -17 Q-30 -19 -34 2 " +
    "C-51 -16 -36 -45 -14 -47 Q-1 -49 8 -43Z";
  p(crown, col);
  p(crown, grad(-47, 2, "#ffeedb10", "#fff0d000", "#32132929"));
  p("M-34 -15 C-34 -33 -13 -46 2 -40 C-15 -38 -26 -32 -34 -15Z", sheen);
  p("M-24 -23 Q-16 -29 -8 -29", null, "#ffe7c432", 2.7);
  p("M14 -39 C28 -41 38 -27 36 -15 Q30 -33 14 -39Z", sheen);
  p("M8 -42 Q5 -36 9 -30 Q10 -36 14 -39Z", shade);
}
