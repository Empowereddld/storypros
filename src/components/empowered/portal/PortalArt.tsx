/* Room overlays. The domed ceiling, shelves and all covers are the original Story Pros artwork. */
const colors = {
  foil: [
    "#733018",
    "#c57318",
    "#ffe490",
    "#fffbd2",
    "#ffcf5d",
    "#9a4615",
    "#f2a037",
    "#ffef94",
    "#b66019",
  ],
  gold: ["#fffdd7", "#ffe07b", "#e59228", "#974116", "#71321a", "#ec9b24", "#ffec8b"],
  indigo: ["#bb94ff", "#7350c4", "#432277", "#281347", "#694197", "#2a1a60"],
  sky: ["#fff5bd", "#dfa847", "#7b371d", "#4b1f1c"],
  wood: ["#6a2e17", "#a05524", "#d8903c", "#6f3014", "#552111", "#995027", "#592411"],
  pages: ["#fffad7", "#ffeea1", "#ffc354", "#eb8227"],
  badge: ["#442390", "#24134e", "#160e37"],
  shield: ["#403466", "#231b44", "#171232"],
  jewel: ["#ffdeff", "#a564fa", "#7a3ad6", "#45168e", "#9b55ec"],
};
export function Gold() {
  return (
    <svg
      style={{ position: "absolute", width: 0, height: 0 }}
      aria-hidden="true"
      xmlns="http://www.w3.org/2000/svg"
    >
      <defs>
        {Object.entries(colors).map(([name, stops]) => (
          <linearGradient
            key={name}
            id={"portal-" + name}
            x1={0}
            y1={0}
            x2={["foil", "indigo", "wood"].includes(name) ? 1 : 0}
            y2={["foil", "indigo", "wood"].includes(name) ? 0 : 1}
          >
            {stops.map((s, i) => (
              <stop key={i} offset={i / (stops.length - 1)} stopColor={s} />
            ))}
          </linearGradient>
        ))}
        <path id="portal-flare" d="M0 -12 Q1 -1 9 0 Q1 1 0 12 Q-1 1 -9 0 Q-1 -1 0 -12" />
        <radialGradient id="portal-pool">
          <stop stopColor="#fffdaa" stopOpacity=".85" />
          <stop offset="1" stopColor="#ffbd4b" stopOpacity="0" />
        </radialGradient>
        <path
          id="portal-leaf"
          d="M0 0 Q-9 -8 0 -22 Q9 -9 0 0"
          fill="url(#portal-gold)"
          stroke="#713413"
          strokeWidth="1"
        />
      </defs>
    </svg>
  );
}
export function Frame({ active }: { active: boolean }) {
  const side = active ? "indigo" : "wood";
  const arch = "M23 377V189 A177 166 0 0 1 377 189 V377";
  return (
    <svg className="ornament" viewBox="0 0 400 424" preserveAspectRatio="none" aria-hidden>
      <g fill="none">
        {[
          ["#51211a", 40],
          ["url(#portal-foil)", 37],
          ["#ffdf85", 31],
          ["#5e251d", 28],
          ["url(#portal-" + side + ")", 25],
          ["#451637", 13],
          ["url(#portal-foil)", 11],
          ["#ffec91", 3],
        ].map(([stroke, w], i) => (
          <path key={i} d={arch} stroke={String(stroke)} strokeWidth={w} />
        ))}
        <path
          d="M38 345V190 A162 150 0 0 1 362 190 V345"
          stroke={active ? "#fff4b1" : "#ffcd68"}
          strokeWidth="5"
        />
        <path
          d="M46 350V189 A154 142 0 0 1 354 189 V350"
          stroke="#ffdc6b"
          strokeWidth="2.2"
          opacity={active ? 0.93 : 0.45}
        />
        {Array.from({ length: 13 }, (_, i) => {
          const a = ((i + 1) * Math.PI) / 14;
          return (
            <g
              key={i}
              transform={
                "translate(" +
                (200 - 177 * Math.cos(a)) +
                " " +
                (189 - 166 * Math.sin(a)) +
                ") rotate(" +
                ((i + 1) * 180) / 14 +
                ")"
              }
            >
              <path d="M0 -6 L4 0 L0 6 L-4 0Z" fill="#ffd969" />
              <path d="M0 -5V5L-3 0Z" fill="#fffcdc" />
            </g>
          );
        })}
      </g>
      {[1, -1].map((d) => (
        <g key={d} transform={d < 0 ? "translate(400 0) scale(-1 1)" : ""}>
          <path
            d="M7 183H39V345H7Z"
            fill={"url(#portal-" + side + ")"}
            stroke="#60221b"
            strokeWidth="3"
          />
          <path d="M11 195V342M33 195V342" fill="none" stroke="url(#portal-gold)" strokeWidth="3" />
          <path
            d="M22 214L29 264L22 307L15 264Z"
            fill="url(#portal-foil)"
            stroke="#713215"
            strokeWidth="2"
          />
          <path d="M22 239L26 264L22 283L18 264Z" fill={active ? "#b172ff" : "#452076"} />
          {[
            [167, 1],
            [352, -1],
          ].map(([y, s]) => (
            <g key={y} transform={"translate(0 " + y + ") scale(1 " + s + ")"}>
              <path
                d="M1 2L44 2L44 12L40 17L37 30L9 30L6 17L1 12Z"
                fill="url(#portal-gold)"
                stroke="#713110"
                strokeWidth="2.8"
                strokeLinejoin="round"
              />
              <rect
                x="0"
                y="1"
                width="46"
                height="9"
                rx="3"
                fill="url(#portal-foil)"
                stroke="#ffe886"
                strokeWidth="2"
              />
              <rect
                x="5"
                y="25"
                width="36"
                height="7"
                rx="2"
                fill="url(#portal-foil)"
                stroke="#683516"
                strokeWidth="1.6"
              />
              <path
                d="M23 -9L34 6L23 21L12 6Z"
                fill="url(#portal-gold)"
                stroke="#854022"
                strokeWidth="1.4"
              />
              <path d="M23 -4L30 6L23 16L16 6Z" fill="url(#portal-jewel)" />
            </g>
          ))}
          <g transform="translate(20 168) rotate(-14)">
            <use href="#portal-leaf" transform="scale(.86 1.42)" />
            <use href="#portal-leaf" transform="rotate(-45) scale(.65 .84)" />
            <use href="#portal-leaf" transform="rotate(45) scale(.65 .84)" />
          </g>
        </g>
      ))}
      <g stroke="#5c2918" strokeWidth="2.6">
        <path d="M10 367H390L421 399V409Q407 420 200 420T-21 409V399Z" fill="url(#portal-gold)" />
        <path
          d="M10 364H390L421 399Q409 410 200 410T-21 399Z"
          fill="url(#portal-indigo)"
          stroke="#ffd866"
        />
        <path d="M1 375L399 375V389Q366 398 200 398T1 389Z" fill="url(#portal-gold)" />
        <path d="M24 352H376L399 375Q369 384 200 384T1 375Z" fill="#7f439d" stroke="#fbd071" />
      </g>
    </svg>
  );
}
export function Book() {
  return (
    <svg className="bookmark" viewBox="0 0 240 105" aria-hidden>
      <ellipse cx="120" cy="42" rx="102" ry="50" fill="url(#portal-pool)" />
      {[1, -1].map((d) => (
        <g key={d} transform={d < 0 ? "translate(240 0) scale(-1 1)" : ""}>
          <path
            d="M120 70 Q100 44 58 49 Q21 55 24 35 C5 46 12 67 34 66 Q5 74 3 52 Q-6 90 57 71 Q91 58 120 89Z"
            fill="url(#portal-gold)"
            stroke="#873913"
            strokeWidth="2.2"
          />
          <path
            d="M120 77 Q100 58 66 62 C29 69 21 57 21 54"
            fill="none"
            stroke="#ffe39a"
            strokeWidth="3"
          />
          <path
            d="M121 76 Q105 51 54 57 L29 48 L51 34 L81 25 L118 45Z"
            fill="#81381e"
            stroke="#f9b639"
            strokeWidth="3"
          />
          <path
            d="M120 72 Q117 34 88 27 L54 5 L60 21 L43 14 L53 30 L35 26 L54 43 L34 39 C55 58 99 38 120 72"
            stroke="#f8bc4d"
            strokeWidth="2"
            strokeLinejoin="round"
            fill="url(#portal-pages)"
          />
          <path
            d="M120 66Q109 40 65 24 M120 66Q101 39 55 33 M120 68Q106 47 63 44"
            stroke="#fff9c5"
            strokeWidth="2.5"
            fill="none"
          />
          <path d="M120 62Q114 36 89 25L55 7C68 27 100 25 120 62" fill="#fffce4" />
        </g>
      ))}
      <path
        d="M120 64L140 84L120 104L100 84Z"
        fill="url(#portal-foil)"
        stroke="#9f5422"
        strokeWidth="2.5"
      />
      <path
        d="M120 70L134 84L120 98L106 84Z"
        fill="url(#portal-jewel)"
        stroke="#ffeaa7"
        strokeWidth="2"
      />
      <use href="#portal-flare" transform="translate(120 15) scale(.95 1.2)" fill="#fff" />
      <use href="#portal-flare" transform="translate(104 21) scale(.44)" fill="#fffb94" />
      <use href="#portal-flare" transform="translate(138 23) scale(.4)" fill="#fffccb" />
    </svg>
  );
}
export function Plaque({ active }: { active: boolean }) {
  const d =
    "M17 15 Q28 13 31 4 Q196 -3 369 4 Q373 14 383 15 L398 49 L383 83 Q372 85 369 94 Q200 100 31 94 Q28 84 17 83 L2 49Z";
  return (
    <svg className="plaque" viewBox="0 0 400 100" preserveAspectRatio="none" aria-hidden>
      <path d={d} fill="#34122c" stroke="#572018" strokeWidth="7" />
      <path
        d={d}
        fill={active ? "url(#portal-badge)" : "url(#portal-shield)"}
        stroke="url(#portal-foil)"
        strokeWidth="6"
      />
      <path
        d={d}
        transform="translate(8 7) scale(.96 .86)"
        stroke="#ffdc77"
        opacity=".64"
        fill="none"
        strokeWidth="1.3"
      />
      {[21, 379].map((x) => (
        <use
          key={x}
          href="#portal-flare"
          transform={"translate(" + x + " 49) scale(.8 1.1)"}
          fill="#ffda7b"
        />
      ))}
    </svg>
  );
}

export function Rim() {
  return (
    <svg width="0" height="0" style={{ position: "absolute" }} aria-hidden="true">
      <defs>
        <filter
          id="portal-lightEdge"
          colorInterpolationFilters="sRGB"
          x="22%"
          y="55%"
          width="56%"
          height="45%"
        >
          <feComponentTransfer in="SourceAlpha" result="body">
            <feFuncA type="linear" slope="6" intercept="-3.6" />
          </feComponentTransfer>
          <feMorphology in="body" operator="dilate" radius="1.45" result="wide" />
          <feGaussianBlur stdDeviation=".55" in="wide" result="soft" />
          <feFlood floodColor="#ffedb8" floodOpacity=".91" result="tint" />
          <feComposite in="tint" in2="soft" operator="in" result="rim" />
          <feGaussianBlur stdDeviation="4" in="rim" result="radiance" />
          <feComponentTransfer in="radiance" result="aura">
            <feFuncA type="linear" slope=".45" />
          </feComponentTransfer>
          <feMerge>
            <feMergeNode in="aura" />
            <feMergeNode in="rim" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
      </defs>
    </svg>
  );
}
