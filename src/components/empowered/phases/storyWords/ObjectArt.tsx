import { useId } from "react";

export type ObjectName =
  | "food"
  | "animal"
  | "eat"
  | "throw"
  | "flyPlane"
  | "coveredCut"
  | "rope"
  | "ball"
  | "pad"
  | "wheel"
  | "leaf"
  | "fishTank"
  | "freezer"
  | "fruit"
  | "toys"
  | "clothing"
  | "toothbrush"
  | "cook"
  | "sheet"
  | "crumpled"
  | "roots"
  | "wings"
  | "teeth"
  | "bathtub"
  | "lunchbox"
  | "field"
  | "colours";

const paints = {
  poppy: ["#ff8e6c", "#f43e50", "#bf214e"],
  mango: ["#ffcf60", "#ff9235", "#de5218"],
  gold: ["#fff49a", "#ffce32", "#f39609"],
  lime: ["#cef572", "#7fcb46", "#439742"],
  pine: ["#7edc72", "#2ca759", "#14705d"],
  mint: ["#99ffeb", "#32cbb8", "#11839f"],
  blue: ["#92ddff", "#4aaafe", "#3960d7"],
  grape: ["#e9c0ff", "#b177ef", "#7245cf"],
  blush: ["#ffcadb", "#ff8eb3", "#dd4b7b"],
  ivory: ["#ffffff", "#f4faff", "#ccdbf6"],
  silver: ["#effaff", "#c0d7ef", "#849dc7"],
  ink: ["#565584", "#323157", "#221d3f"],
  biscuit: ["#ffdf92", "#f7b753", "#db7629"],
  cocoa: ["#df985a", "#af6034", "#7e3629"],
  cream: ["#ffffef", "#fff0c2", "#ffce89"],
} as const;
type Paint = (colour: keyof typeof paints) => string;

function apple(fill: Paint) {
  return (
    <g stroke="#a62f45">
      <path
        d="M27 17C16 9 1 16 4 34Q10 57 26 52Q43 58 49 33C52 17 39 10 27 17Z"
        fill={fill("poppy")}
      />
      <path d="M26 20Q25 9 31 4" stroke="#693b27" strokeWidth="3.8" />
      <path d="M27 14Q13 16 10 3Q25 1 27 14Z" fill={fill("lime")} stroke="#448637" />
      <path d="M10 33Q9 23 16 21" stroke="#ffe2d2" strokeWidth="4" />
    </g>
  );
}

function beachBall(fill: Paint) {
  return (
    <g stroke="#694362">
      <circle cx="50" cy="50" r="42" fill={fill("poppy")} />
      <path d="M29 37Q42 6 77 18Q65 8 49 8C28 8 13 20 9 39Q13 29 29 37Z" fill={fill("gold")} />
      <path d="M29 37Q61 17 92 51Q91 72 72 86Q67 51 29 37Z" fill={fill("mint")} />
      <path d="M29 37Q53 52 51 92Q28 92 18 77Q10 55 29 37Z" fill={fill("gold")} />
      <ellipse cx="30" cy="37" rx="12" ry="10" transform="rotate(-30 30 37)" fill={fill("ivory")} />
      <path d="M20 23Q32 10 52 13" stroke="#ffffff" strokeWidth="5" opacity=".57" />
      <path
        d="M12 59C22 84 72 94 91 46C95 96 25 113 12 59"
        fill="#371452"
        stroke="none"
        opacity=".13"
      />
    </g>
  );
}

function draw(name: ObjectName, fill: Paint) {
  switch (name) {
    case "food":
      return (
        <>
          <g transform="rotate(11 60 42)" stroke="#a74f25">
            <path d="M39 65L37 37C24 27 36 6 68 11Q101 15 92 39L88 44V68Z" fill={fill("biscuit")} />
            <path d="M45 62L43 35C29 19 64 11 77 23Q88 31 78 40L77 63Z" fill={fill("cream")} />
            <path d="M81 40L90 42" />
          </g>
          <g transform="translate(3 26)">{apple(fill)}</g>
          <g stroke="#b4671a">
            <path d="M35 69L63 49Q86 52 93 66L72 80Z" fill={fill("gold")} />
            <path d="M35 69L93 66V86L35 91Z" fill="#ffb522" />
            <g fill="#dd7821" stroke="none">
              <ellipse cx="62" cy="60" rx="6" ry="3" />
              <ellipse cx="77" cy="57" rx="3" ry="2" />
              <circle cx="47" cy="78" r="4" />
              <circle cx="66" cy="82" r="3" />
              <circle cx="82" cy="75" r="5" />
            </g>
          </g>
        </>
      );
    case "animal":
      return (
        <g stroke="#753822">
          <path
            d="M28 20Q9 18 5 53Q2 76 21 61L32 33M72 20Q91 18 95 53Q98 76 79 61L68 33"
            fill={fill("cocoa")}
          />
          <path d="M17 57Q17 13 50 13Q83 13 83 57C93 98 9 98 17 57Z" fill={fill("biscuit")} />
          <path
            d="M43 15Q56 9 67 18C86 33 79 59 65 59Q43 58 52 32Q55 21 43 15Z"
            fill={fill("cocoa")}
            stroke="none"
          />
          <path d="M39 71V81C39 98 61 98 61 80V71Z" fill={fill("blush")} />
          <path d="M50 73V83" stroke="#c65263" />
          <path d="M50 72C26 88 17 54 49 52C84 53 74 88 50 72Z" fill={fill("cream")} />
          <path d="M50 63V72" />
          <path d="M41 58C43 54 57 54 59 58C61 64 52 69 50 69Q40 64 41 58Z" fill={fill("ink")} />
          {[35, 65].map((x) => (
            <g key={x}>
              <ellipse cx={x} cy="44" rx="6" ry="8" fill={fill("ink")} />
              <circle cx={x - 1.5} cy="41" r="2.5" stroke="none" fill="white" />
            </g>
          ))}
          <path d="M29 32L34 30M66 30L71 32" strokeWidth="3" />
        </g>
      );
    case "eat":
      return (
        <>
          <g stroke="#50467c">
            <path d="M9 57Q11 80 36 88L64 88Q87 83 91 57Z" fill={fill("mint")} />
            <ellipse cx="50" cy="56" rx="41" ry="12" fill={fill("ivory")} />
            <ellipse cx="50" cy="57" rx="35" ry="8" fill={fill("gold")} stroke="#df8230" />
            <path d="M18 67Q25 78 37 81" stroke="#afffeb" strokeWidth="4" />
          </g>
          <g fill="#ef6833" stroke="#b34526">
            <circle cx="33" cy="54" r="4" />
            <path d="M58 58L65 50L70 56Z" />
          </g>
          <path d="M46 55L50 59M73 58L75 57" stroke="#39993e" strokeWidth="5" />
          <g transform="rotate(-14 47 26)" stroke="#526098">
            <path
              d="M22 24Q39 12 54 22L86 20C96 20 95 30 87 29L56 27Q36 40 22 24Z"
              fill={fill("silver")}
            />
            <path d="M25 23Q37 8 49 23Z" fill={fill("gold")} stroke="#d4881d" />
            <path d="M61 22H85" stroke="#fff" strokeWidth="2" />
          </g>
          <path d="M30 35Q37 44 30 45Q24 44 30 35Z" fill="#ffb923" stroke="#d4881d" />
        </>
      );
    case "coveredCut":
      return (
        <g stroke="#8a4935" transform="rotate(-12 50 50)">
          <path
            d="M29 59V14C29 1 48 1 48 14V45Q55 38 63 47Q72 44 78 54Q91 53 87 72L83 82Q78 94 58 94H45Q21 93 17 70Z"
            fill={fill("cocoa")}
          />
          <rect x="48" y="42" width="15" height="29" rx="7.5" fill={fill("biscuit")} />
          <rect x="62" y="47" width="14" height="27" rx="7" fill={fill("biscuit")} />
          <rect x="75" y="54" width="12" height="21" rx="6" fill={fill("biscuit")} />
          <path d="M29 57V14C29 1 48 1 48 14V54" fill={fill("biscuit")} />
          <path d="M34 15Q34 10 39 10" stroke="#fff0ca" strokeWidth="3" />
          <path
            d="M29 89Q15 81 16 64Q17 50 29 50L49 53C58 55 55 68 43 68L35 67Q40 71 40 77"
            fill={fill("biscuit")}
          />
          <path d="M23 59Q25 55 31 55" stroke="#fff0ca" strokeWidth="3" />
          <g stroke="#a45c28" strokeWidth="1.6">
            <rect x="26" y="20" rx="4" width="25" height="20" fill={fill("cream")} />
            <rect x="33" y="23" rx="2.5" width="11" height="14" fill="#ffdda4" />
            <path d="M30 26v.5m0 6v.5M47 26v.5m0 6v.5" strokeWidth="2.4" />
          </g>
          <path d="M16 29H7M20 19L13 12M59 21L66 15M61 31H71" stroke="#8353ca" strokeWidth="3.5" />
        </g>
      );
    case "flyPlane":
    case "throw":
      return (
        <>
          <path
            d={
              name === "flyPlane"
                ? "M9 43L35 32M12 54L48 36M36 52L51 44"
                : "M15 36Q24 15 48 14M26 40Q40 15 76 28M38 43Q51 30 65 34"
            }
            stroke="#9674df"
            strokeWidth="3"
          />
          <g transform="translate(7 49) rotate(-15 32 21)" stroke="#8e4d2b">
            <path
              d="M8 17L30 15L43 8Q49 4 50 8T45 17L66 13C73 13 73 18 68 21L50 31Q41 35 31 31L8 34Z"
              fill={fill("biscuit")}
            />
            <path d="M1 11H21V38H1Z" fill={fill("blue")} stroke="#48417c" />
          </g>
          {name === "flyPlane" ? (
            <g stroke="#673797" strokeWidth="1.8">
              <path d="M32 25L95 7L73 52L60 43L49 48L45 35Z" fill={fill("gold")} />
              <path d="M32 25L95 7L46 34Z" fill={fill("grape")} />
              <path d="M49 48L95 7L73 52L58 40Z" fill={fill("grape")} />
              <path d="M49 48L58 40L61 43Z" fill="#4a277d" />
            </g>
          ) : (
            <g transform="translate(61 15) scale(.37)" strokeWidth="4">
              {beachBall(fill)}
            </g>
          )}
        </>
      );
    case "rope":
      return (
        <g>
          {["#8e471e", "#f3ab4b", "#ffde89", "#b86824"].map((stroke, i) => (
            <path
              key={stroke}
              d="M10 82Q30 93 49 76C81 46 65 16 39 18C3 19 4 76 42 64C66 56 70 43 82 56Q92 67 86 86"
              stroke={stroke}
              strokeWidth={[14, 10, 5, 2.5][i]}
              strokeDasharray={i === 3 ? "2 7" : undefined}
            />
          ))}
          <path d="M16 77L11 89M80 78L92 79" stroke="#803f27" strokeWidth="4" />
        </g>
      );
    case "ball":
      return beachBall(fill);
    case "pad":
      return (
        <g transform="rotate(-26 50 50)">
          <rect
            x="2"
            y="31"
            width="96"
            height="38"
            rx="17"
            fill={fill("biscuit")}
            stroke="#ae6326"
          />
          {[14, 23, 77, 86].map((x) => (
            <g key={x} stroke="none" fill="#ba7838">
              {[42, 50, 58].map((y) => (
                <circle key={y} cx={x} cy={y} r="2" />
              ))}
            </g>
          ))}
          <rect
            x="32"
            y="32"
            width="36"
            height="36"
            rx="8"
            fill={fill("ivory")}
            stroke="#6c36bb"
            strokeWidth="3.5"
          />
          <path
            d="M40 43H60M40 50H60M40 57H60M43 40V60M50 40V60M57 40V60"
            strokeWidth="1.8"
            stroke="#c6beda"
          />
          <path d="M50 12V23M35 17L40 24M65 17L60 24M50 77V88" stroke="#8743c6" strokeWidth="4" />
        </g>
      );
    case "wheel":
      return (
        <>
          <circle cx="50" cy="50" r="43" fill={fill("ink")} />
          <circle cx="50" cy="50" r="38" strokeDasharray="4 7" stroke="#706d90" strokeWidth="4" />
          <circle cx="50" cy="50" r="29" fill={fill("silver")} />
          {[0, 60, 120, 180, 240, 300].map((angle) => (
            <path
              key={angle}
              transform={`rotate(${angle} 50 50)`}
              d="M41 31Q50 25 59 31L54 39H46Z"
              fill="#4a5071"
            />
          ))}
          <circle cx="50" cy="50" r="10" fill={fill("blue")} />
          <circle cx="50" cy="50" r="4" fill="white" />
        </>
      );
    case "leaf":
      return (
        <g stroke="#266746">
          <path d="M23 76C-11 18 63 26 85 7Q99 92 23 76Z" fill={fill("lime")} />
          <path d="M23 76Q56 51 85 7Q99 92 23 76" fill={fill("pine")} />
          <path d="M12 91Q49 55 79 19" strokeWidth="4" />
          <path d="M36 66L32 45M36 66L59 65M53 49L51 34M53 49L72 46" strokeWidth="2.7" />
        </g>
      );
    case "fishTank":
      return (
        <>
          <rect x="6" y="16" width="88" height="69" rx="6" fill={fill("ivory")} />
          <path
            d="M7 30Q24 23 40 30T72 30Q84 25 93 29V80H7Z"
            fill={fill("blue")}
            stroke="#409acc"
          />
          <path
            d="M21 79Q15 53 23 42M20 72Q20 60 32 53M19 69L12 57"
            stroke="#18755c"
            strokeWidth="4"
          />
          <path d="M6 77Q24 70 38 75T69 74L94 68V86H6Z" fill={fill("gold")} stroke="#b4762d" />
          <path d="M6 12H94V22H6ZM6 79H94V89H6Z" fill={fill("ink")} />
          <g stroke="white" strokeWidth="1.4">
            <circle cx="75" cy="34" r="4" />
            <circle cx="83" cy="42" r="2.5" />
            <path d="M12 28V46" strokeWidth="3" opacity=".7" />
          </g>
          <path
            d="M44 51Q62 25 78 51Q64 74 44 54L32 62V42Z"
            fill={fill("mango")}
            stroke="#ac4431"
          />
          <path d="M56 42Q52 52 56 60" stroke="white" strokeWidth="5" />
          <circle cx="69" cy="49" r="2.5" fill="#32214e" />
        </>
      );
    case "freezer":
      return (
        <>
          <path d="M29 9H72L82 16V87L72 92H28Z" fill={fill("blue")} />
          <rect x="17" y="9" width="56" height="83" rx="6" fill={fill("ivory")} />
          <path d="M17 49H73" strokeWidth="3" />
          <path d="M26 34V42M26 58V71" stroke="#586197" strokeWidth="5" />
          <g stroke="#2294de" strokeWidth="3.4">
            {[0, 60, 120, 180, 240, 300].map((angle) => (
              <path
                key={angle}
                transform={`rotate(${angle} 48 29)`}
                d="M48 29V15M44 18L48 22L52 18"
              />
            ))}
          </g>
          <path d="M39 57H63M39 78H63" stroke="white" strokeWidth="4" />
        </>
      );
    case "fruit":
      return (
        <>
          <g stroke="#633694" fill={fill("grape")}>
            {[
              [61, 59],
              [73, 46],
              [54, 45],
              [81, 31],
              [67, 27],
              [49, 30],
              [66, 39],
            ].map(([x, y]) => (
              <circle key={x} cx={x} cy={y} r="11" />
            ))}
            <path d="M65 20Q66 6 86 8Q84 21 65 20Z" fill={fill("lime")} stroke="#377c28" />
          </g>
          <g transform="translate(4 11)">{apple(fill)}</g>
          <path
            d="M89 45C86 65 49 77 12 65Q6 67 12 72C41 106 92 89 92 49L94 42L88 41Z"
            fill={fill("gold")}
            stroke="#9f5924"
          />
          <path d="M23 73Q48 86 75 70" stroke="#fff5b3" strokeWidth="3" />
        </>
      );
    case "toys":
      return (
        <>
          <g stroke="#884522">
            <circle cx="33" cy="21" r="12" fill={fill("biscuit")} />
            <circle cx="69" cy="21" r="12" fill={fill("biscuit")} />
            <ellipse cx="51" cy="63" rx="25" ry="23" fill={fill("biscuit")} />
            <ellipse cx="51" cy="36" rx="27" ry="24" fill={fill("biscuit")} />
            <circle cx="40" cy="33" r="3" fill={fill("ink")} />
            <circle cx="62" cy="33" r="3" fill={fill("ink")} />
            <ellipse cx="51" cy="45" rx="12" ry="9" fill={fill("cream")} />
            <path d="M47 40Q51 38 55 40Q51 49 47 40" fill="#683928" />
            <path d="M46 46Q51 52 56 46" />
            <path d="M50 63L40 57V70L50 65L60 70V57Z" fill={fill("poppy")} />
          </g>
          <path d="M7 61L17 55H44V80L34 87H7Z" fill={fill("blue")} />
          <path d="M7 61H34L44 55M34 61V87" />
          <path
            d="M21 66L24 71L30 72L25 76L26 82L21 79L16 82L17 76L12 72L18 71Z"
            fill={fill("gold")}
            stroke="none"
          />
          <g transform="translate(50 45) scale(.5)" strokeWidth="3">
            {beachBall(fill)}
          </g>
        </>
      );
    case "clothing":
      return (
        <>
          <path d="M53 27L88 25L95 84L79 86L71 47L68 86H52Z" fill={fill("blue")} />
          <path d="M51 35L89 33M78 35Q79 44 89 44M79 79L94 77M54 79H68" stroke="#eff8ff" />
          <path
            d="M24 15L36 12L47 12L58 16L71 34L56 43L51 36L51 78H17L19 37L13 44L3 34Z"
            fill={fill("poppy")}
          />
          <path d="M25 15Q34 35 48 12Z" fill={fill("cream")} />
          <path d="M23 46H47M22 58H47M22 70H47" stroke="#ffcc63" strokeWidth="6" />
        </>
      );
    case "toothbrush":
    case "teeth":
      return (
        <>
          <path
            d="M8 39Q28 29 50 32Q73 31 92 39C84 96 17 96 8 39Z"
            fill={fill("blush")}
            stroke="#ac3052"
          />
          <path d="M14 42Q50 59 86 42C77 81 23 81 14 42Z" fill="#92294a" stroke="#a73353" />
          <g stroke="#777299" strokeWidth="1.5">
            <path d="M15 42L27 46V58Q17 57 15 42Z" fill={fill("ivory")} />
            <path d="M27 46L38 48L39 62Q27 63 27 57Z" fill={fill("ivory")} />
            <path d="M38 48L50 49V60Q50 67 39 62Z" fill={fill("ivory")} />
            <path d="M85 42L73 46V58Q83 57 85 42Z" fill={fill("ivory")} />
            <path d="M73 46L62 48L61 62Q73 63 73 57Z" fill={fill("ivory")} />
            <path d="M62 48L50 49V60Q50 67 61 62Z" fill={fill("ivory")} />
          </g>
          <path d="M32 24L35 24M48 16V24M67 19L64 24" stroke="#f0a627" strokeWidth="4" />
          {name === "toothbrush" && (
            <g transform="rotate(16 50 60)">
              <path
                d="M26 69V57Q28 54 33 57V62V57Q37 54 41 57V62V57Q46 54 50 57V69Z"
                fill={fill("ivory")}
                stroke="#556999"
              />
              <path
                d="M27 67H57L70 64H91Q99 69 91 75H70L57 73H27Q23 70 27 67Z"
                fill={fill("mint")}
              />
              <path d="M72 68H90" stroke="#eaffff" strokeWidth="2" />
              <circle cx="26" cy="59" r="5" fill="white" stroke="#72cedf" />
              <circle cx="19" cy="51" r="3" fill="white" stroke="#72cedf" />
            </g>
          )}
        </>
      );
    case "cook":
      return (
        <>
          <path d="M18 60Q4 61 6 51H18M82 60Q96 61 94 51H82" strokeWidth="5" />
          <path d="M15 46H85L81 75Q80 86 69 86H31Q20 86 19 75Z" fill={fill("poppy")} />
          <path d="M25 55L27 71Q28 77 35 77" stroke="#ffb497" strokeWidth="4" />
          <path d="M14 47Q50 16 86 47L86 50H14Z" fill={fill("silver")} />
          <path d="M43 32V27Q50 21 57 27V32Z" fill={fill("ink")} />
          <path
            d="M29 27C18 18 34 18 26 9M70 27C58 17 80 18 71 8"
            stroke="#8193c2"
            strokeWidth="4"
          />
          <path d="M29 92H71" stroke="#ee852a" strokeWidth="5" />
        </>
      );
    case "sheet":
      return (
        <g transform="rotate(15 50 50)">
          <rect x="21" y="13" width="61" height="79" rx="2" fill="#adc6e3" stroke="none" />
          <rect x="18" y="9" width="61" height="79" rx="2" fill={fill("ivory")} stroke="#6379b0" />
          <path d="M24 81H73V22" stroke="#fff" strokeWidth="3" />
        </g>
      );
    case "crumpled":
      return (
        <g stroke="#7a89b0" strokeWidth="1.8">
          <path
            d="M15 44L21 26L35 23L44 12L56 18L70 15L76 28L88 36L83 52L90 63L73 78L57 82L44 88L22 79L19 68L10 58Z"
            fill={fill("ivory")}
          />
          <path
            d="M22 79L37 64L31 51L10 58L22 61ZM31 51L47 39L35 23L34 36ZM44 88L45 69L58 57L57 82ZM83 52L72 39L64 56L74 72Z"
            fill={fill("silver")}
            stroke="none"
          />
          <path
            d="M21 26L34 36L31 51L10 58M37 64L49 70L58 57L47 39L38 49M56 18L47 39L65 33L70 15M88 36L72 39L64 56M73 78L57 82L58 57L77 62"
            stroke="#a3b4d3"
          />
        </g>
      );
    case "roots":
      return (
        <>
          <path
            d="M11 48Q29 40 51 43L89 49L78 79L60 89L26 80Z"
            fill={fill("cocoa")}
            stroke="#80492c"
          />
          <path d="M50 46Q48 26 62 18" stroke="#28894f" strokeWidth="5" />
          <path d="M49 34Q29 40 19 13Q45 11 49 34Z" fill={fill("lime")} stroke="#2d8245" />
          <path d="M54 29Q54 6 83 7Q77 33 54 29Z" fill={fill("pine")} stroke="#176443" />
          <path
            d="M50 44L55 60L51 86M51 48L35 57L30 78M35 57L20 64M53 54L68 57L80 70M68 57L63 74M55 61L44 70L43 81M53 73L61 83"
            stroke="#ffe5a4"
            strokeWidth="3.7"
          />
          <path d="M11 48Q42 40 89 49" stroke="#73bc38" strokeWidth="5" />
        </>
      );
    case "wings":
      return (
        <>
          <g stroke="#623b99" strokeWidth="1.7">
            <path d="M7 42L24 56L29 76L48 67L92 17Z" fill={fill("grape")} />
            <path d="M24 56L92 17L43 66L29 76Z" fill={fill("gold")} />
            <path d="M35 49L92 17L39 55Z" fill="#703586" />
            <path d="M7 42L92 17L35 49Z" fill={fill("grape")} />
            <path d="M36 67L92 17L55 81Z" fill={fill("grape")} />
          </g>
          <path d="M9 42L34 47L83 21M38 67L55 79L88 25" stroke="#ffde4c" strokeWidth="2.5" />
          <path
            d="M25 31L17 23M34 27L30 14M43 25L45 16M69 80L76 88M75 72L87 78M80 64H91"
            stroke="#ffad12"
            strokeWidth="4"
          />
        </>
      );
    case "bathtub":
      return (
        <>
          <path d="M16 50V25Q16 12 27 12Q36 12 36 26H42" stroke="#556195" strokeWidth="6" />
          <path d="M16 48V25Q16 12 27 12Q36 12 36 26H42" stroke="#ccdcef" strokeWidth="2.6" />
          <path d="M30 79L26 89M70 79L74 89" strokeWidth="7" />
          <path d="M10 51L16 68Q21 82 37 82H64Q81 82 85 67L91 51Z" fill={fill("blue")} />
          <g stroke="#8ccce3" fill={fill("ivory")}>
            <path d="M21 47Q18 31 33 36Q39 27 51 34Q53 16 69 25Q80 26 78 39Q93 37 88 50H23Z" />
            <circle cx="80" cy="16" r="6" />
            <circle cx="51" cy="16" r="3" />
          </g>
          <rect x="5" y="46" width="90" height="11" rx="5.5" fill={fill("ivory")} />
          <path d="M22 63Q24 74 37 75" stroke="#bcf8ff" strokeWidth="4" />
        </>
      );
    case "lunchbox":
      return (
        <>
          <rect x="34" y="12" width="32" height="21" rx="8" fill={fill("grape")} />
          <path d="M41 24Q50 16 59 24V30H41Z" fill="#f6edff" />
          <rect x="8" y="26" width="84" height="61" rx="13" fill={fill("mint")} />
          <rect x="7" y="24" width="86" height="21" rx="10" fill={fill("blue")} />
          <path d="M14 34Q15 29 24 29H69" stroke="#b9eaff" strokeWidth="3" />
          <rect x="17" y="39" width="14" height="15" rx="4" fill={fill("gold")} />
          <rect x="69" y="39" width="14" height="15" rx="4" fill={fill("gold")} />
          <circle cx="50" cy="62" r="18" fill="#fff8e9" stroke="#d2f9fc" />
          <g transform="translate(35 46) scale(.57)">{apple(fill)}</g>
        </>
      );
    case "field":
      return (
        <>
          <circle cx="50" cy="50" r="43" fill={fill("blue")} stroke="#6788c5" />
          <circle cx="63" cy="28" r="12" fill={fill("gold")} stroke="#e89718" />
          <path d="M13 38Q15 30 23 31C25 20 39 21 41 32Q49 32 49 38Z" fill="#fff" stroke="none" />
          <path d="M8 56Q31 34 61 56Q75 48 92 55L83 73H18Z" fill={fill("pine")} stroke="#188751" />
          <path d="M8 55Q51 66 92 55C87 105 15 106 8 55Z" fill={fill("lime")} stroke="#53952b" />
          <path d="M16 66Q54 71 87 63M33 79Q55 76 78 74" stroke="#d7ee83" strokeWidth="4" />
          <path
            d="M26 70L29 75L31 68M54 84L58 88L62 82M73 64L76 68L78 64"
            stroke="#3a992f"
            strokeWidth="2.6"
          />
        </>
      );
    case "colours":
      return (
        <g transform="translate(11 13) scale(.78)">
          {(["poppy", "mango", "gold", "pine", "blue", "grape"] as const).map((c, i) => (
            <g key={c} transform={`rotate(${i * 25 - 62.5} 50 72)`}>
              <rect x="38" y="8" width="24" height="76" rx="5" fill={fill(c)} />
              <path d="M42 26H58M42 41H58" stroke="white" opacity=".7" />
            </g>
          ))}
          <circle cx="50" cy="72" r="6" fill={fill("ivory")} />
        </g>
      );
  }
}

export function ObjectArt({ name }: { name: ObjectName }) {
  const id = useId();
  const used = new Set<keyof typeof paints>();
  const art = draw(name, (colour) => {
    used.add(colour);
    return `url(#${id}-${colour})`;
  });
  return (
    <svg
      aria-hidden="true"
      width="100%"
      height="100%"
      viewBox="0 0 100 100"
      fill="none"
      stroke="#413158"
      strokeWidth="2.2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <defs>
        {Array.from(used, (colour) => {
          const [light, mid, dark] = paints[colour];
          return (
            <linearGradient key={colour} id={`${id}-${colour}`} x2="0.3" y2="1">
              <stop stopColor={light} />
              <stop offset=".55" stopColor={mid} />
              <stop offset="1" stopColor={dark} />
            </linearGradient>
          );
        })}
      </defs>
      {art}
    </svg>
  );
}
