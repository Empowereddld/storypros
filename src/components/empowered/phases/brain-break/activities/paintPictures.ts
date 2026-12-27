// One layer per tap target. Decorative details let taps through to the shape underneath.
export const palette = {
  purple: "#9359E5",
  yellow: "#FFCE31",
  pink: "#FF81BC",
  blue: "#61AAFF",
  green: "#72C95C",
  orange: "#FF9A40",
  red: "#F55D64",
  teal: "#41D4D0",
} as const;
export type PaintColour = keyof typeof palette;
export type Fills = Record<string, PaintColour>;

export const outline = "#382454";

type Layer = (
  | {
      kind: "part";
      key: string;
      hue: PaintColour;
      geometry: { d: string } | { cx: number; cy: number; rx: number; ry: number };
    }
  | { kind: "line"; d: string; strokeWidth?: number; strokeDasharray?: string }
  | { kind: "dot"; cx: number; cy: number; r: number; fill: string }
) & { transform?: string };

function part(key: string, hue: PaintColour, d: string, transform?: string): Layer {
  return { kind: "part", key, hue, geometry: { d }, transform: transform || undefined };
}
function oval(key: string, hue: PaintColour, cx: number, cy: number, rx: number, ry = rx): Layer {
  return { kind: "part", key, hue, geometry: { cx, cy, rx, ry } };
}
function line(d: string, strokeWidth?: number, strokeDasharray?: string): Layer {
  return { kind: "line", d, strokeWidth, strokeDasharray };
}
function dot(cx: number, cy: number, r = 6, fill = outline): Layer {
  return { kind: "dot", cx, cy, r, fill };
}

function group(transform: string | undefined, layers: Layer[]): Layer[] {
  return layers.map((layer) => ({ ...layer, transform }));
}

function face(x: number, y: number, size: number) {
  return group(`translate(${x} ${y}) scale(${size})`, [
    dot(-16, 0, 5.5),
    dot(16, 0, 5.5),
    dot(-17.5, -1.7, 1.65, "white"),
    dot(14.5, -1.7, 1.65, "white"),
    line("M-8 10 Q0 21 8 10", 3.7),
  ]);
}

function cloud(key: string, hue: PaintColour, x: number, y: number, scale = 1) {
  return part(
    key,
    hue,
    "M-42 25 C-79 25 -79 -23 -45 -20 C-35 -53 16 -58 25 -19 C55 -36 85 18 42 25 Q0 30 -42 25Z",
    `translate(${x} ${y}) scale(${scale})`,
  );
}

const picture = (id: string, name: string, layers: Layer[]) => ({ id, name, layers });
const butterfly = picture("butterfly", "Butterfly", [
  ...["left", "right"].flatMap((side, i) => {
    const mirror = i ? "translate(480 0) scale(-1 1)" : "";
    return [
      part(
        side + "LowerWing",
        "blue",
        "M231 177 C195 132 57 151 71 241 C77 282 106 273 113 289 C136 335 215 289 231 211 Z",
        mirror,
      ),
      part(
        side + "Wing",
        "purple",
        "M235 162 C207 92 119 2 57 55 C11 95 43 180 105 190 C156 198 176 164 235 183 Z",
        mirror,
      ),
      part(
        side + "Heart",
        "yellow",
        "M107 149 C82 133 63 113 73 94 C80 81 96 81 107 94 C116 79 138 80 143 98 C150 118 123 141 107 149 Z",
        mirror,
      ),
      oval(side + "Spot", "pink", i ? 335 : 145, 240, 30),
    ];
  }),
  line("M225 111 Q219 70 187 58 M255 111 Q261 70 293 58"),
  dot(186, 58, 8),
  dot(294, 58, 8),
  part("body", "yellow", "M216 160 C207 197 217 270 240 271 C263 270 273 197 264 160Z"),
  oval("head", "orange", 240, 139, 43, 40),
  ...face(240, 136, 1.12),
]);
const plane = picture("plane", "Paper airplane", [
  cloud("highCloud", "teal", 112, 73, 0.88),
  cloud("lowCloud", "blue", 391, 278, 0.87),
  line("M38 296 C19 212 132 195 116 249 C101 287 29 232 147 206", undefined, "6 13"),
  part("tail", "purple", "M174 166 L182 278 L279 224 L427 42 Z"),
  part("upperWing", "yellow", "M51 139 Q43 136 54 133 L425 37 Q436 34 427 42 L176 187 Z"),
  part("fold", "orange", "M176 187 L427 42 L231 207 L182 278 Z"),
  part("lowerWing", "yellow", "M229 204 L427 42 L327 265 Q325 271 318 267 Z"),
]);
const flower = picture("flower", "Flower", [
  part("leftLeaf", "green", "M224 296 C146 332 76 278 56 218 C137 200 204 231 224 296 Z"),
  part("rightLeaf", "teal", "M248 300 C337 327 398 265 414 204 C326 194 263 221 248 300 Z"),
  line("M116 248 Q183 268 221 304 M257 300 Q302 259 353 239"),
  part(
    "stem",
    "green",
    "M219 157 Q243 234 219 306 Q216 322 233 322 Q247 322 251 312 Q274 230 246 155 Z",
  ),
  ...["Top", "UpperRight", "LowerRight", "Bottom", "LowerLeft", "UpperLeft"].map((side, i) =>
    part(
      "petal" + side,
      i % 2 ? "pink" : "purple",
      "M214 107 C180 -15 300 -15 266 107 L240 135 Z",
      `rotate(${i * 60} 240 130)`,
    ),
  ),
  oval("centre", "yellow", 240, 130, 51),
  ...face(240, 125, 1.37),
]);
const fish = picture("fish", "Fish", [
  oval("bubble", "blue", 395, 53, 19),
  oval("bigBubble", "teal", 431, 109, 26),
  part(
    "tail",
    "orange",
    "M164 176 C89 130 35 93 44 129 C63 194 60 194 44 251 C35 285 109 245 164 196 Z",
  ),
  line("M85 170 L124 187 L82 209"),
  part("topFin", "yellow", "M164 142 Q214 -10 292 122 Z"),
  part("bottomFin", "yellow", "M190 233 Q201 313 271 311 Q284 310 272 247 Z"),
  part(
    "body",
    "orange",
    "M120 184 C153 116 214 83 295 96 C381 111 431 193 390 232 C347 277 191 306 120 184 Z",
  ),
  part(
    "stripe",
    "yellow",
    "M189 116 Q145 185 199 257 Q229 272 257 272 C196 241 193 130 248 96 Q217 100 189 116 Z",
  ),
  part(
    "face",
    "orange",
    "M298 97 C381 111 431 193 390 232 Q359 263 301 269 C257 237 247 142 298 97 Z",
  ),
  part("sideFin", "red", "M269 196 C253 173 201 157 203 181 C206 232 238 238 269 196 Z"),
  ...face(339, 179, 1.64),
  line("M66 289 Q83 305 100 289 Q117 305 134 289 M350 291 Q367 307 384 291 Q401 307 418 291"),
]);
const rainbow = picture("rainbow", "Rainbow", [
  ...(["red", "orange", "yellow", "green", "blue", "purple"] as const).map((h, i) => {
    const r = 196 - 25 * i;
    return part(
      h + "Band",
      h,
      `M${240 - r} 244 a${r} ${r} 0 0 1 ${2 * r} 0 h-25 a${r - 25} ${r - 25} 0 0 0 ${-2 * (r - 25)} 0 Z`,
    );
  }),
  cloud("leftCloud", "teal", 111, 258, 1.38),
  cloud("rightCloud", "pink", 369, 258, 1.38),
  ...face(109, 253, 1.28),
  ...face(368, 253, 1.28),
  line("M65 56 v28 M51 70 h28 M407 34 v30 M392 49 h30"),
]);
const house = picture("house", "House", [
  part("trunk", "orange", "M75 280 L82 178 L101 178 L109 280 Z"),
  part(
    "leaves",
    "green",
    "M87 112 C145 108 130 156 149 175 C188 228 119 252 91 231 C45 256 3 212 35 174 C57 141 45 115 87 112 Z",
  ),
  line("M91 257 V165 M90 208 L68 187 M92 195 L113 172"),
  part("chimney", "yellow", "M340 124 V52 H385 V156 Z"),
  part("wall", "yellow", "M169 282 V138 L285 67 L410 138 V282 Z"),
  part(
    "roof",
    "red",
    "M133 146 L266 38 Q283 24 301 38 L436 146 Q451 161 431 162 H145 Q119 162 133 146 Z",
  ),
  oval("roundWindow", "teal", 284, 104, 27),
  part("door", "purple", "M200 282 V220 A35 35 0 0 1 270 220 V282 Z"),
  dot(253, 242),
  part("window", "blue", "M309 190 H380 V250 H309 Z"),
  line("M344 190 V250 M309 220 H380 M35 282 H448"),
  part("path", "pink", "M200 282 H270 L248 318 H139 Z"),
]);
const kite = picture("kite", "Kite", [
  cloud("cloud", "blue", 91, 80, 0.82),
  cloud("littleCloud", "teal", 398, 261, 0.87),
  line("M235 226 C256 292 203 333 151 295 C115 269 108 249 48 274"),
  part("upperLeft", "yellow", "M142 104 L266 21 L249 121 Z"),
  part("upperRight", "purple", "M266 21 L362 139 L249 121 Z"),
  part("lowerRight", "pink", "M249 121 L362 139 L231 256 Z"),
  part("lowerLeft", "blue", "M142 104 L249 121 L231 256 Z"),
  part("bow", "orange", "M185 297 L157 281 Q153 298 157 319 L185 309 L214 323 Q220 303 216 278 Z"),
  part(
    "secondBow",
    "green",
    "M100 259 L98 228 Q117 227 135 244 L110 265 L114 297 Q92 297 80 282 Z",
  ),
  line("M340 52 Q375 72 389 110 M369 48 Q387 61 396 77 M167 203 L185 229"),
]);
const sun = picture("sun", "Sunshine", [
  ...[0, 36, 72, 180, 216, 252, 288, 324].map((a, i) =>
    part(
      "ray" + (i + 1),
      i % 2 ? "yellow" : "orange",
      "M225 58 Q216 22 240 19 Q264 22 255 58 Q251 71 240 71 Q229 71 225 58 Z",
      `translate(-40 0) rotate(${a} 240 170)`,
    ),
  ),
  oval("sun", "yellow", 200, 170, 87),
  ...face(200, 157, 2.15),
  cloud("cloud", "blue", 332, 249, 1.6),
]);

const bigShapes = [butterfly, plane, flower, fish, rainbow, house, kite, sun];
const details: Record<string, ReturnType<typeof picture>> = {};

{
  details.butterfly = picture("butterfly-details", "Butterfly", [
    ...["left", "right"].flatMap((side, i) => {
      const s = (k: string, h: PaintColour, d: string) => part(side + k, h, d);
      const o = (k: string, h: PaintColour, x: number, y: number, r: number) =>
        oval(side + k, h, x, y, r);
      return [
        ...group(i ? "translate(480 0) scale(-1 1)" : undefined, [
          s(
            "LowerWing",
            "blue",
            "M225 170 C174 126 40 154 52 239 C62 278 95 277 105 293 C141 349 217 283 225 211Z",
          ),
          s("Tail", "teal", "M219 171 Q225 205 215 235 C150 301 79 282 85 222 Q89 180 140 167Z"),
          s("Flame", "pink", "M218 166 Q180 202 181 260 Q202 247 215 235 Q225 205 219 171Z"),
          s(
            "Drop",
            "pink",
            "M173 197 C142 193 107 198 107 228 C107 257 143 261 156 237 Q166 218 173 197Z",
          ),
          o("Spot", "yellow", 131, 227, 13),
          o("Tip", "purple", 136, 294, 11),
          o("LowerSpot", "purple", 69, 228, 12),
          s(
            "Wing",
            "purple",
            "M235 162 C207 89 120 -17 50 40 C-10 85 32 191 102 195 C155 199 182 164 235 183Z",
          ),
          s(
            "Stripe",
            "pink",
            "M232 159 C190 112 122 41 76 84 C46 113 61 166 104 174 C147 183 189 157 235 182Z",
          ),
          s(
            "Panel",
            "blue",
            "M217 143 Q174 114 154 106 Q174 148 123 175 C158 174 191 158 235 182Z",
          ),
          s(
            "Heart",
            "yellow",
            "M111 158 C93 145 73 130 77 113 C81 96 100 93 111 107 C121 93 142 95 145 113 C148 129 130 146 111 158Z",
          ),
          o("UpperSpot", "teal", 95, 49, 14),
          o("OuterSpot", "pink", 57, 69, 13),
          o("FrontSpot", "yellow", 133, 58, 12),
          o("EdgeSpot", "blue", 43, 111, 11),
        ]),
      ];
    }),
    line(
      "M225 110 Q221 63 195 54 C166 43 172 20 190 26 Q198 29 194 37 M255 110 Q259 63 285 54 C314 43 308 20 290 26 Q282 29 286 37",
    ),
    dot(194, 37, 5),
    dot(286, 37, 5),
    part("body", "yellow", "M213 160 C202 208 216 276 240 276 C264 276 278 208 267 160Z"),
    part(
      "band",
      "orange",
      "M210 202 Q240 218 270 202 Q269 219 265 235 Q240 247 215 235 Q211 219 210 202Z",
    ),
    oval("head", "orange", 240, 139, 43, 40),
    ...face(240, 134, 1.2),
  ]);
  details.flower = picture("flower-details", "Flower", [
    ...["left", "right"].flatMap((side, i) => [
      ...group(i ? "translate(480 0) scale(-1 1)" : undefined, [
        part(side + "Leaf", "teal", "M233 301 C159 335 73 293 45 214 C130 192 212 227 233 301Z"),
        part(side + "LeafBack", "green", "M233 301 Q171 244 45 214 C130 192 212 227 233 301Z"),
        line("M109 233 Q126 269 144 278 M154 250 Q169 246 181 249"),
      ]),
    ]),
    part(
      "stem",
      "green",
      "M219 157 Q243 234 219 306 Q216 322 233 322 Q247 322 251 312 Q274 230 246 155 Z",
    ),
    ...Array.from({ length: 8 }, (_, i) =>
      part(
        "crown" + i,
        i % 2 ? "purple" : "pink",
        "M240 123 C138 -16 342 -16 240 123 Z",
        `rotate(${45 * i} 240 128)`,
      ),
    ),
    ...Array.from({ length: 8 }, (_, i) =>
      part(
        "petal" + i,
        i % 2 ? "red" : "orange",
        "M240 128 C160 10 320 10 240 128 Z",
        `rotate(${45 * i + 22.5} 240 128)`,
      ),
    ),
    oval("centre", "yellow", 240, 128, 50),
    ...face(240, 121, 1.42),
    ...group("translate(85 206) rotate(-3)", [
      line("M19 -29 Q20 -52 35 -53 M31 -25 Q42 -41 51 -36"),
      dot(35, -53, 4),
      dot(51, -36, 4),
      oval("ladyHead", "purple", 29, -14, 19),
      part("ladyWings", "red", "M-36 0 C-42 -57 26 -57 26 0Z"),
      dot(-21, -14, 5),
      dot(-8, -29, 5),
      dot(7, -14, 5),
      dot(32, -17, 3.5, "white"),
    ]),
    ...group("translate(411 92) rotate(-18)", [
      line("M-22 -23 Q-33 -44 -44 -37 M-34 -15 Q-48 -26 -53 -17"),
      dot(-44, -37, 4),
      dot(-53, -17, 4),
      part("wingOne", "blue", "M-4 -11 C-54 -77 16 -88 9 -17Z"),
      part("wingTwo", "teal", "M-4 -11 C9 -72 75 -49 28 -12Z"),
      part("bee", "yellow", "M-42 0 C-42 -39 20 -41 37 -9 L50 0 L37 9 C20 41 -42 39 -42 0Z"),
      part("beeStripe", "orange", "M-7 -29 Q11 -1 -7 29 Q7 29 17 24 Q32 0 17 -24 Q7 -29 -2 -29Z"),
      dot(-26, -3, 4),
      line("M-30 8 Q-24 15 -18 8"),
    ]),
    line("M437 112 Q471 132 443 153 Q423 168 411 151 C397 129 454 132 449 186", 3, "5 10"),
  ]);
}

{
  details.plane = picture("plane-details", "Paper airplane", [
    // The valley sits below the flight path.
    part("ridge", "blue", "M42 309 L122 242 Q134 227 146 242 L204 316Z"),
    part("peak", "purple", "M275 307 L387 219 Q398 211 409 224 L459 292 Q464 308 443 309Z"),
    part("snowcap", "teal", "M355 244 L387 219 Q398 211 409 224 L433 257 L395 249 L377 264Z"),
    part("meadow", "green", "M116 318 C182 267 285 259 354 274 Q443 293 461 318Z"),
    part("sunnyHill", "yellow", "M19 318 Q135 225 276 318Z"),
    part("hillside", "teal", "M199 318 Q353 234 461 318Z"),
    part("treeLeft", "green", "M49 302 L76 243 Q79 236 83 243 L110 302Z"),
    line("M80 302 V318"),
    part("treeRight", "green", "M306 302 L329 261 Q333 253 337 261 L360 302Z"),
    line("M333 302 V318"),
    cloud("highCloud", "teal", 106, 62, 0.87),
    cloud("lowCloud", "blue", 416, 174, 0.76),
    line("M23 234 C17 168 119 161 106 201 C92 239 32 180 144 175", undefined, "6 11"),
    // Parallel bands wrap over both wings of the folded paper.
    part("tail", "purple", "M177 167 L181 259 L269 207 L427 21Z"),
    part("upperWing", "yellow", "M46 125 Q38 122 47 119 L425 18 Q435 15 427 21 L175 169Z"),
    part("topBand", "orange", "M121 99 L175 169 L209 149 L163 88Z"),
    part("topRibbon", "pink", "M163 88 L209 149 L244 128.5 L205 76.8Z"),
    part("topStripe", "purple", "M205 76.8 L244 128.5 L278 108.5 L246 65.8Z"),
    part("fold", "orange", "M175 169 L427 21 L228 186 L181 259Z"),
    part("lowerWing", "yellow", "M227 184 L427 21 L324 242 Q321 248 316 244Z"),
    part("bottomBand", "orange", "M227 184 L259 158 L339 210 L324 242 Q321 248 316 244Z"),
    part("bottomRibbon", "pink", "M259 158 L289 133.5 L355.4 174.5 L339 210Z"),
    part("bottomStripe", "purple", "M289 133.5 L319 109 L371 141 L355.4 174.5Z"),
    part(
      "star",
      "yellow",
      "M304 137 Q307 131 311 137 L319 152 L336 155 Q343 156 338 162 L326 174 L328 191 Q329 198 323 195 L307 187 L292 195 Q285 198 286 191 L289 174 L276 162 Q271 156 278 155 L296 152Z",
    ),
  ]);

  details.kite = picture("kite-details", "Kite", [
    oval("sun", "yellow", 92, 66, 34),
    line("M36 66 H24 M46 32 L35 23 M91 15 V8 M136 34 L149 24"),
    cloud("cloud", "teal", 82, 108, 0.88),
    cloud("littleCloud", "blue", 398, 258, 0.91),
    line("M239 233 C235 309 186 322 140 275 S54 232 28 264"),
    // Patchwork diamonds radiate out from a round smiling hub.
    part("upperLeft", "yellow", "M154 102 L273 15 L254 123Z"),
    part("upperRight", "purple", "M273 15 L382 146 L254 123Z"),
    part("lowerRight", "pink", "M254 123 L382 146 L228 255Z"),
    part("lowerLeft", "blue", "M154 102 L254 123 L228 255Z"),
    part("leftPoint", "orange", "M154 102 L201 67.6 L211 114 L182 160Z"),
    part("topPoint", "pink", "M273 15 L318 69 L264 64 L245 35.5Z"),
    part("rightPoint", "blue", "M382 146 L342 174 L322 135 L349 106.5Z"),
    part("bottomPoint", "teal", "M228 255 L199 195 L243 180 L287 213Z"),
    part("firstPetal", "pink", "M254 123 L211 114 L201 67.6 L257 89Z"),
    part("secondPetal", "yellow", "M254 123 L264 64 L318 69 L297 130.7Z"),
    part("thirdPetal", "orange", "M254 123 L322 135 L287 213 L243 180Z"),
    part("fourthPetal", "purple", "M254 123 L243 180 L199 195 L211 114Z"),
    oval("centre", "yellow", 254, 123, 36),
    ...face(254, 119, 1.05),
    ...(
      [
        ["a", 189, 301, 5, "orange", "yellow"],
        ["b", 121, 257, -48, "pink", "purple"],
        ["c", 52, 247, -16, "blue", "teal"],
      ] as const
    ).flatMap(([key, x, y, a, hue, second]) => {
      const transform = "translate(" + x + " " + y + ") rotate(" + a + ")";
      return [
        part(key + "Left", hue, "M0 -4 L-28 -21 Q-36 -2 -30 20 L0 6Z", transform),
        part(key + "Right", second, "M0 -4 L28 -21 Q36 -2 30 20 L0 6Z", transform),
        oval(key + "Knot", "yellow", x, y, 12),
      ];
    }),
    line("M354 45 Q389 65 406 103 M384 38 Q404 50 416 73 M148 184 L166 212"),
  ]);
}

{
  details.fish = picture("fish-details", "Fish", [
    ...[
      [409, 37, 20],
      [449, 81, 15],
      [391, 96, 24],
      [437, 139, 14],
      [125, 56, 14],
    ].flatMap(([x, y, r], i) => [
      oval("bubble" + i, i % 2 ? "teal" : "blue", x, y, r),
      line(
        `M${x - r * 0.55} ${y - r * 0.14} q${r * 0.04} ${-r * 0.34} ${r * 0.44} ${-r * 0.42}`,
        3,
      ),
    ]),
    part(
      "tail",
      "orange",
      "M148 161 C107 155 81 80 36 87 Q14 91 39 125 Q58 162 40 200 Q17 246 53 237 C95 231 104 187 148 180Z",
    ),
    part(
      "tailFan",
      "red",
      "M143 174 C113 149 88 117 55 130 Q36 141 59 158 Q74 170 56 187 Q37 213 68 212 Q98 208 143 174 Z",
    ),
    line("M88 155 L129 173 L85 188"),
    part(
      "highFin",
      "yellow",
      "M154 139 C176 101 158 59 223 36 C247 28 271 37 291 21 C313 7 324 61 293 111Z",
    ),
    part("finBand", "orange", "M162 119 Q173 61 234 61 Q280 61 285 44 Q299 89 257 106Z"),
    part("lowerFin", "yellow", "M169 211 Q180 281 235 290 Q258 293 279 255 L287 226Z"),
    line("M200 239 Q209 260 230 271 M231 252 L243 271"),
    part(
      "body",
      "orange",
      "M116 169 Q171 77 263 83 C351 86 403 151 400 186 C397 225 344 248 291 253 Q180 265 116 169Z",
    ),
    part(
      "tailStripe",
      "yellow",
      "M147 127 Q135 142 116 169 Q137 202 168 224 Q140 176 166 111 Q153 120 147 127 Z",
    ),
    part(
      "topScale",
      "pink",
      "M193 96 Q219 85 239 84 Q208 108 228 131 Q206 151 185 157 Q168 129 193 96Z",
    ),
    part(
      "middleScale",
      "teal",
      "M185 157 Q206 151 228 131 Q267 156 240 193 Q220 188 193 207 Q163 183 185 157Z",
    ),
    part(
      "smallScale",
      "pink",
      "M193 207 Q220 188 240 193 Q246 232 263 254 Q238 254 217 247 Q186 230 193 207Z",
    ),
    part(
      "highStripe",
      "orange",
      "M239 84 Q280 80 314 95 L265 151 Q249 149 228 131 Q207 107 239 84Z",
    ),
    part(
      "collar",
      "yellow",
      "M275 84 Q319 90 338 107 L330 246 Q286 257 263 254 C222 224 225 121 275 84Z",
    ),
    part(
      "face",
      "orange",
      "M308 91 C379 117 403 158 400 186 C397 225 344 248 291 253 C246 210 256 134 308 91Z",
    ),
    part("wing", "red", "M274 171 Q233 138 204 159 Q191 174 213 194 Q243 224 274 171 Z"),
    line("M224 172 Q237 168 250 172 M231 187 L248 180"),
    ...face(334, 166, 1.7),
    line("M288 193 q5 7 10 0 M371 193 q5 7 10 0"),
    part(
      "seaFloor",
      "yellow",
      "M19 310 Q85 275 160 303 Q233 325 332 300 Q408 280 462 309 Q458 328 225 326 Q31 326 19 310Z",
    ),
    ...["left", "right"].flatMap((key, i) => {
      const t = i ? "translate(484 -8) scale(-1 1)" : "";
      return [
        part(key + "Reed", "green", "M86 309 Q25 281 25 246 Q70 243 86 309Z", t),
        part(key + "Kelp", "teal", "M89 308 Q52 250 94 235 C102 249 87 257 89 308Z", t),
        part(key + "Leaf", "green", "M89 305 Q93 257 155 263 Q136 292 89 305Z", t),
        oval(key + "Stone", i ? "purple" : "blue", i ? 390 : 86, i ? 294 : 302, 35, 16),
        oval(key + "Pebble", "pink", i ? 432 : 49, i ? 303 : 307, 21, 12),
      ];
    }),
  ]);
  details.house = picture("house-details", "House", [
    oval("sun", "yellow", 100, 56, 28),
    line("M100 12 v5 M61 56 h-12 M151 56 h-12 M72 28 l-8 -8 M128 28 l8 -8 M128 84 l8 8"),
    cloud("cloud", "blue", 52, 76, 0.61),
    cloud("smallCloud", "teal", 419, 71, 0.65),
    part("hill", "green", "M15 291 Q221 250 465 291 Q478 321 241 321 Q7 321 15 291Z"),
    part(
      "leaves",
      "green",
      "M90 111 C132 105 137 133 141 150 C194 166 157 243 109 224 Q92 241 65 225 C13 244 0 172 37 156 Q40 113 90 111Z",
    ),
    line("M92 239 V162 M91 213 L65 189 M92 194 L116 170"),
    ...[
      [77, 142],
      [47, 190],
      [132, 196],
    ].flatMap(([x, y], i) => [
      oval("apple" + i, "red", x, y, 14),
      line(`M${x} ${y - 11} q0 -8 7 -12`),
    ]),
    part("chimney", "orange", "M339 139 V49 H379 V144Z"),
    part("cap", "yellow", "M331 50 V29 Q331 25 336 25 H382 Q387 25 387 29 V50Z"),
    part("wall", "yellow", "M162 285 V138 L281 48 L412 138 V285Z"),
    part(
      "roof",
      "red",
      "M141 132 L267 35 Q282 22 300 35 L434 132 Q455 153 423 160 Q402 160 391 147 Q364 175 336 147 Q309 175 283 147 Q255 175 230 147 Q203 175 175 147 Q165 160 145 160 Q117 154 141 132Z",
    ),
    part(
      "roofBand",
      "orange",
      "M166 113 L267 35 Q282 22 300 35 L408 113 Q385 135 355 112 Q333 134 306 112 Q280 134 259 112 Q233 134 210 112 Q186 135 166 113Z",
    ),
    part(
      "roofPeak",
      "red",
      "M215 75 L267 35 Q282 22 300 35 L355 75 Q331 96 306 75 Q280 95 259 75 Q236 94 215 75Z",
    ),
    part("dormer", "yellow", "M235 162 V116 A48 48 0 0 1 331 116 V162Z"),
    oval("attic", "teal", 283, 114, 29),
    line("M283 85 V143 M254 114 H312"),
    part("doorFrame", "orange", "M180 285 V224 A50 50 0 0 1 280 224 V285Z"),
    part("door", "purple", "M197 285 V225 A33 33 0 0 1 263 225 V285Z"),
    oval("doorWindow", "teal", 230, 223, 17),
    dot(247, 256, 5),
    part("leftPane", "teal", "M301 225 V211 A42 35 0 0 1 343 176 V225Z"),
    part("rightPane", "blue", "M343 176 A42 35 0 0 1 385 211 V225 H343Z"),
    part("bottomLeftPane", "blue", "M301 225 H343 V249 H301Z"),
    part("bottomRightPane", "teal", "M343 225 H385 V249 H343Z"),
    part("sill", "orange", "M292 249 H394 L385 269 H301Z"),
    part("path", "pink", "M197 285 H263 Q256 310 281 324 H134 Q150 297 197 285Z"),
    line("M170 298 Q201 307 256 302"),
    ...[false, true].flatMap((i) => {
      const t = i ? "translate(479 36) scale(-1 .88)" : "";
      return [
        part(
          i ? "rightBush" : "leftBush",
          "green",
          "M31 294 C16 271 42 251 60 265 C65 229 119 227 117 265 Q141 241 161 263 Q181 269 165 294Z",
          t,
        ),
        part(
          i ? "rightFlower" : "leftFlower",
          i ? "orange" : "pink",
          "M64 271 Q44 253 69 245 Q76 220 96 240 Q121 229 119 256 Q145 278 110 281 Q100 308 82 284 Q55 297 64 271Z",
          t,
        ),
        oval(i ? "rightCentre" : "leftCentre", "yellow", i ? 387 : 92, i ? 267 : 262, 12),
      ];
    }),
  ]);
}

{
  function sparkle(id: string, hue: PaintColour, x: number, y: number, r: number) {
    return part(
      id,
      hue,
      "M0 -26 C6 -8 8 -7 24 0 Q7 5 0 26 Q-7 5 -24 0 Q-7 -6 0 -26 Z",
      "translate(" + x + " " + y + ") scale(" + r / 25 + ")",
    );
  }
  const rainbowParts: Layer[] = [];
  const xy = (r: number, theta: number) =>
    [240 - r * Math.cos((theta * Math.PI) / 180), 206 - r * Math.sin((theta * Math.PI) / 180)]
      .map((v) => +v.toFixed(2))
      .join(" ");
  const shades: PaintColour[][] = [
    ["red", "pink", "red"],
    ["orange", "red", "orange"],
    ["yellow", "orange", "yellow"],
    ["green", "yellow", "green"],
    ["teal", "green", "teal"],
    ["blue", "teal", "blue"],
  ];
  for (let i = 0; i < 6; i++) {
    const radius = 195 - i * 24.5,
      inside = radius - 24.5,
      split = 54 + (i % 2) * 9;
    const a = [0, split, 180 - split, 180];
    for (let j = 0; j < 3; j++) {
      rainbowParts.push(
        part(
          ["left", "top", "right"][j] + "Band" + (i + 1),
          shades[i][j],
          "M" +
            xy(radius, a[j]) +
            " A" +
            radius +
            " " +
            radius +
            " 0 0 1 " +
            xy(radius, a[j + 1]) +
            " L" +
            xy(inside, a[j + 1]) +
            " A" +
            inside +
            " " +
            inside +
            " 0 0 0 " +
            xy(inside, a[j]) +
            "Z",
        ),
      );
    }
  }
  const extra = [
    sparkle("leftSpark", "yellow", 66, 63, 30),
    sparkle("rightSpark", "yellow", 417, 67, 30),
    line("M97 15V37M86 26H108M381 15V37M370 26H392"),
    part(
      "heart",
      "pink",
      "M240 270 C217 253 194 234 201 213 C207 196 227 190 240 208 C257 189 277 198 280 215 C286 234 262 256 240 270Z",
    ),
  ];
  for (const [side, v] of [
    ["left", 98],
    ["right", 382],
  ] as const) {
    const drops = [-48, 0, 48].map((off, i) =>
      part(
        side + "Drop" + (i + 1),
        i === 1 ? "blue" : "teal",
        "M0 -21 C-4 -15 -17 -3 -17 7 A17 17 0 0 0 17 7 C17 -3 4 -15 0 -21Z",
        "translate(" + (v + off) + " " + (i === 1 ? 308 : 297) + ")",
      ),
    );
    extra.push(
      ...drops,
      cloud(side + "Cloud", side === "left" ? "teal" : "pink", v, 231, 1.28),
      ...face(v, 225, 1.4),
    );
  }
  details.rainbow = picture("rainbow-details", "Rainbow", [...rainbowParts, ...extra]);
}
{
  const sunParts: Layer[] = [];
  for (let j = 0; j < 11; j++) {
    const a = -125 + 25 * j;
    const t = "rotate(" + a + " 240 168)";
    sunParts.push(
      part(
        "ray" + (j + 1),
        j % 2 ? "yellow" : "orange",
        "M218 74 Q219 62 237 18 Q240 11 243 18 Q262 62 262 74 L240 101Z",
        t,
      ),
    );
    if ([3, 5, 7].includes(j))
      sunParts.push(
        part(
          "sunbeam" + (j + 1),
          "yellow",
          "M224 49 Q240 61 256 49 Q262 62 262 74 L240 101 L218 74 Q218 62 224 49 Z",
          t,
        ),
      );
  }
  const sunnyCloud = (name: string, color: PaintColour, x: number, y: number, s: number) =>
    part(
      name,
      color,
      "M-48 19C-84 19 -80 -23 -45 -19 C-36 -62 19 -56 24 -20 C53 -35 86 18 45 19 Z",
      "translate(" + x + " " + y + ") scale(" + s + ")",
    );
  sunParts.push(
    oval("halo", "orange", 240, 168, 93),
    oval("sun", "yellow", 240, 168, 76),
    oval("cheekLeft", "pink", 194, 176, 14, 11),
    oval("cheekRight", "pink", 286, 176, 14, 11),
    dot(213, 153, 8),
    dot(267, 153, 8),
    dot(211, 150, 2.6, "white"),
    dot(265, 150, 2.6, "white"),
    line("M226 178 Q240 196 254 178", 5),
    sunnyCloud("morningCloud", "blue", 85, 113, 1.04),
    sunnyCloud("eveningCloud", "teal", 398, 112, 1.02),
    line("M62 192 V224 M46 208 H78 M415 181V211 M400 196H430"),
    part(
      "distantWave",
      "teal",
      "M19 266 Q62 232 117 247 T215 244 T323 236 T455 253 Q431 291 372 302 L114 304 Q44 295 19 266Z",
    ),
    part(
      "middleWave",
      "blue",
      "M26 275 Q80 292 147 265 Q197 245 273 269 Q357 296 446 265 C416 309 365 316 298 320 C162 329 64 314 26 275Z",
    ),
    part(
      "ocean",
      "purple",
      "M86 308 C143 310 172 282 221 286 C272 285 298 317 385 302 Q262 353 86 308Z",
    ),
    line("M129 285 q14 5 27 -5 M297 254 q13 -6 26 -1"),
  );
  details.sun = picture("sun-details", "Sunshine", sunParts);
}

// Match the position of each design across the two gallery styles.
export const paintPictures = [
  ...bigShapes.map((p) => ({ ...p, strokeWidth: 5.5 })),
  ...bigShapes.map((p) => ({ ...details[p.id], strokeWidth: 4 })),
];
