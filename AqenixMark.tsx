type Variant = "color" | "mono";

/**
 * AQENIX AI — "Ascension Lattice" mark.
 * Three nested, counter-rotating open hexagonal pathways spiralling into a
 * luminous core: quantum geometry + guided career ascent. Negative space
 * forms a continuous inward aperture. Symmetrical construction on a 200 grid.
 */
export function AqenixMark({
  className,
  variant = "color",
  idPrefix = "aqx",
}: {
  className?: string;
  variant?: Variant;
  idPrefix?: string;
}) {
  const mono = variant === "mono";
  const s1 = mono ? "currentColor" : `url(#${idPrefix}g1)`;
  const s2 = mono ? "currentColor" : `url(#${idPrefix}g2)`;
  const s3 = mono ? "currentColor" : `url(#${idPrefix}g3)`;
  const core = mono ? "currentColor" : `url(#${idPrefix}c)`;

  return (
    <svg viewBox="0 0 200 200" className={className} role="img" aria-label="AQENIX AI">
      {!mono && (
        <defs>
          <linearGradient id={`${idPrefix}g1`} x1="8%" y1="0%" x2="92%" y2="100%">
            <stop offset="0%" stopColor="#00E5FF" />
            <stop offset="100%" stopColor="#6C4DFF" />
          </linearGradient>
          <linearGradient id={`${idPrefix}g2`} x1="100%" y1="10%" x2="0%" y2="90%">
            <stop offset="0%" stopColor="#6C4DFF" />
            <stop offset="100%" stopColor="#00E5FF" />
          </linearGradient>
          <linearGradient id={`${idPrefix}g3`} x1="20%" y1="100%" x2="80%" y2="0%">
            <stop offset="0%" stopColor="#00E5FF" />
            <stop offset="100%" stopColor="#00E676" />
          </linearGradient>
          <radialGradient id={`${idPrefix}c`} cx="50%" cy="38%" r="65%">
            <stop offset="0%" stopColor="#FFFFFF" />
            <stop offset="55%" stopColor="#00E676" />
            <stop offset="100%" stopColor="#00B85E" />
          </radialGradient>
        </defs>
      )}
      <g transform="translate(100 100)" fill="none" strokeLinecap="round" strokeLinejoin="round">
        <path
          d="M -50.30 -58.96 L 0.00 -88.00 L 76.21 -44.00 L 76.21 44.00 L 0.00 88.00 L -50.30 58.96"
          stroke={s1}
          strokeWidth="9"
        />
        <path
          d="M 35.32 -42.79 L 62.04 -10.94 L 40.50 48.26 L -21.55 59.20 L -62.04 10.94 L -47.82 -28.13"
          stroke={s2}
          strokeWidth="8"
        />
        <path
          d="M 29.12 16.50 L 13.00 35.71 L -24.43 29.11 L -37.42 -6.60 L -13.00 -35.71 L 11.70 -31.35"
          stroke={s3}
          strokeWidth="7"
        />
        <circle cx="0" cy="0" r="10" fill={core} />
      </g>
    </svg>
  );
}
