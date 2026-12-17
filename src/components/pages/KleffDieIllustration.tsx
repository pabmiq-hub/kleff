import { KLEFF_DIE_FACES } from "@/lib/membership";

/**
 * Isometric d6 die illustration with strictly distinct, geometrically valid
 * adjacent faces (top = 6, left = 2, right = 3 — opposite faces sum to 7).
 */
export function KleffDieIllustration({ className = "w-28 h-28" }: { className?: string }) {
  const [topFace, leftFace, rightFace] = KLEFF_DIE_FACES;
  // Coordinates mapped onto each isometric rhombus face
  const topPips: Record<number, [number, number][]> = {
    6: [
      [49.2, 20.8], [57.6, 25.6], [66.0, 30.4],
      [34.0, 29.6], [42.4, 34.4], [50.8, 39.2],
    ],
  };
  const leftPips: Record<number, [number, number][]> = {
    2: [
      [24, 52],
      [40, 82],
    ],
  };
  const rightPips: Record<number, [number, number][]> = {
    3: [
      [76, 52],
      [68, 67],
      [60, 82],
    ],
  };

  return (
    <svg
      viewBox="0 0 100 108"
      fill="none"
      aria-hidden="true"
      className={className}
      data-die-faces={`${topFace}-${leftFace}-${rightFace}`}
    >
      {/* Subtle tactile drop shadow */}
      <ellipse cx="50" cy="100" rx="30" ry="6" fill="currentColor" opacity="0.12" />
      {/* Top face (6) */}
      <polygon
        points="50,8 88,30 50,52 12,30"
        fill="#FFFBF5"
        stroke="#1C1917"
        strokeWidth="3"
        strokeLinejoin="round"
      />
      {/* Left face (2) */}
      <polygon
        points="12,30 50,52 50,94 12,72"
        fill="#F4EDE2"
        stroke="#1C1917"
        strokeWidth="3"
        strokeLinejoin="round"
      />
      {/* Right face (3) */}
      <polygon
        points="88,30 50,52 50,94 88,72"
        fill="#E8604C"
        stroke="#1C1917"
        strokeWidth="3"
        strokeLinejoin="round"
      />
      {/* Top pips (6) */}
      {(topPips[topFace] ?? []).map(([cx, cy], i) => (
        <ellipse key={`t-${i}`} cx={cx} cy={cy} rx="3.8" ry="2.5" fill="#1C1917" />
      ))}
      {/* Left pips (2) */}
      {(leftPips[leftFace] ?? []).map(([cx, cy], i) => (
        <ellipse
          key={`l-${i}`}
          cx={cx}
          cy={cy}
          rx="3.2"
          ry="4"
          transform={`rotate(-28 ${cx} ${cy})`}
          fill="#1C1917"
        />
      ))}
      {/* Right pips (3) */}
      {(rightPips[rightFace] ?? []).map(([cx, cy], i) => (
        <ellipse
          key={`r-${i}`}
          cx={cx}
          cy={cy}
          rx="3.2"
          ry="4"
          transform={`rotate(28 ${cx} ${cy})`}
          fill="#FFFBF5"
        />
      ))}
    </svg>
  );
}