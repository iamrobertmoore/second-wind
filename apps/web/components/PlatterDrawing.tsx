// Line drawing of the PL-225 platter turned upside down, the new belt, and where it goes.
// 2:1 dimetric. Ink keylines carry the form; fills are paper and plate gray only.

const INK = "#111111";
const PAPER = "#FFFFFF";
const PLATE = "#D9D9D9";
const BRICK = "#E53935";
const SKY = "#AEE1FF";

export function PlatterDrawing() {
  return (
    <svg
      viewBox="0 0 720 440"
      role="img"
      aria-labelledby="drawing-title drawing-desc"
      fill="none"
      stroke={INK}
      strokeWidth="2"
      strokeLinejoin="round"
      strokeLinecap="round"
    >
      <title id="drawing-title">The belt goes from the platter to the motor pulley</title>
      <desc id="drawing-desc">
        Line drawing of the turntable platter turned upside down, showing the drive rim on its underside. The new belt,
        in red, sits above it. A dashed arrow runs from the belt to the motor pulley on the deck.
      </desc>
      <defs>
        <clipPath id="platter-inside">
          <ellipse cx="250" cy="268" rx="188" ry="94" />
        </clipPath>
        <clipPath id="hub-inside">
          <ellipse cx="250" cy="270" rx="70" ry="35" />
        </clipPath>
      </defs>

      {/* Deck fragment with the motor pulley */}
      <g>
        <path d="M470 300 L582 356 L582 374 L470 318 Z" fill={PLATE} />
        <path d="M582 356 L712 291 L712 309 L582 374 Z" fill={PLATE} />
        <path d="M470 300 L600 235 L712 291 L582 356 Z" fill={PAPER} />
        <path d="M562 246 L562 270 A13 6.5 0 0 0 588 270 L588 246 Z" fill={PLATE} />
        <ellipse cx="575" cy="246" rx="13" ry="6.5" fill={PAPER} />
        <ellipse cx="575" cy="246" rx="4" ry="2" fill={INK} stroke="none" />
      </g>

      {/* Platter, upside down: outer wall, rim, recessed underside */}
      <g>
        <path d="M50 268 A200 100 0 0 0 450 268 L450 298 A200 100 0 0 1 50 298 Z" fill={PLATE} />
        <ellipse cx="250" cy="268" rx="200" ry="100" fill={PAPER} />
        <ellipse cx="250" cy="268" rx="188" ry="94" fill={PLATE} />
        <g clipPath="url(#platter-inside)">
          <ellipse cx="250" cy="290" rx="188" ry="94" fill={PAPER} />
        </g>
        <ellipse cx="250" cy="268" rx="188" ry="94" />
        {/* finger hole used when fitting the belt */}
        <ellipse cx="374" cy="318" rx="17" ry="8.5" fill={SKY} />
        {/* drive rim on the underside, where the belt runs */}
        <path d="M166 270 A84 42 0 0 0 334 270 L334 290 A84 42 0 0 1 166 290 Z" fill={PLATE} />
        <ellipse cx="250" cy="270" rx="84" ry="42" fill={PAPER} />
        <ellipse cx="250" cy="270" rx="70" ry="35" fill={PLATE} />
        <g clipPath="url(#hub-inside)">
          <ellipse cx="250" cy="284" rx="70" ry="35" fill={PAPER} />
        </g>
        <ellipse cx="250" cy="270" rx="70" ry="35" />
        <ellipse cx="250" cy="290" rx="10" ry="5" fill={INK} stroke="none" />
      </g>

      {/* Where the belt goes */}
      <path d="M392 134 L566 240" strokeWidth="2.5" strokeDasharray="9 8" />
      <path d="M559 228 L566 240 L552 239" strokeWidth="2.5" />

      {/* The new part */}
      <g className="belt-drop">
        <ellipse cx="300" cy="120" rx="86" ry="43" strokeWidth="12" />
        <ellipse cx="300" cy="120" rx="86" ry="43" stroke={BRICK} strokeWidth="7" />
      </g>

      {/* Labels */}
      <g fill={INK} stroke="none" fontFamily="inherit" fontSize="20" fontWeight="700">
        <text x="150" y="50">New belt</text>
        <text x="716" y="206" textAnchor="end">Motor pulley</text>
        <text x="50" y="432">Platter, turned upside down</text>
      </g>
      <path d="M200 58 L232 86" />
      <path d="M622 214 L588 238" />
    </svg>
  );
}
