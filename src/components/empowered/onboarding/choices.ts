// ISO 3166-1 alpha-2 plus Kosovo. Resolve labels locally without looking up the family's location.
const regions = new Intl.DisplayNames("en", { type: "region" });
export const COUNTRIES =
  `AD AE AF AG AI AL AM AO AQ AR AS AT AU AW AX AZ BA BB BD BE BF BG BH BI BJ BL BM BN BO BQ
BR BS BT BV BW BY BZ CA CC CD CF CG CH CI CK CL CM CN CO CR CU CV CW CX CY CZ DE DJ DK DM
DO DZ EC EE EG EH ER ES ET FI FJ FK FM FO FR GA GB GD GE GF GG GH GI GL GM GN GP GQ GR GS
GT GU GW GY HK HM HN HR HT HU ID IE IL IM IN IO IQ IR IS IT JE JM JO JP KE KG KH KI KM KN
KP KR KW KY KZ LA LB LC LI LK LR LS LT LU LV LY MA MC MD ME MF MG MH MK ML MM MN MO MP MQ
MR MS MT MU MV MW MX MY MZ NA NC NE NF NG NI NL NO NP NR NU NZ OM PA PE PF PG PH PK PL PM
PN PR PS PT PW PY QA RE RO RS RU RW SA SB SC SD SE SG SH SI SJ SK SL SM SN SO SR SS ST SV
SX SY SZ TC TD TF TG TH TJ TK TL TM TN TO TR TT TV TW TZ UA UG UM US UY UZ VA VC VE VG VI
VN VU WF WS XK YE YT ZA ZM ZW`
    .split(/\s+/)
    .map((code) => ({ code, label: regions.of(code) ?? code }))
    .sort((a, b) => a.label.localeCompare(b.label, "en"));

export const AWARENESS = ["Yes", "No", "I’m not sure"] as const;

export const DIAGNOSES = {
  dld: "Developmental Language Disorder (DLD)",
  adhd: "ADHD",
  dyslexia: "Dyslexia",
  dcd: "Developmental Coordination Disorder (DCD)",
  autism: "Autism",
  speech: "Another speech or language disorder",
  other: "Another diagnosis",
  none: "No diagnosis at this time",
  waiting: "Currently awaiting an assessment",
  unsure: "I’m unsure",
  decline: "Prefer not to answer",
} as const;

export type DiagnosisChoice = keyof typeof DIAGNOSES;

export function toggleDiagnosis(selected: DiagnosisChoice[], choice: DiagnosisChoice) {
  if (selected.includes(choice)) return selected.filter((item) => item !== choice);

  // A child can be waiting for an assessment with or without a previous diagnosis.
  const compatible = selected.filter((item) => {
    if (choice === "decline" || item === "decline") return false;
    if (choice === "waiting" || item === "waiting") return true;
    return ![choice, item].some((value) => value === "none" || value === "unsure");
  });
  return [...compatible, choice];
}
