/** The ShortStar mark: an SVG star with a liquid-chrome gradient + wordmark. Written in code. */
export function StarMark({ size = 32 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 48 48" aria-hidden="true" focusable="false">
      <defs>
        <linearGradient id="sm-g" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#FFFFFF" />
          <stop offset="0.35" stopColor="#FFC56B" />
          <stop offset="0.6" stopColor="#8A5BFF" />
          <stop offset="1" stopColor="#5CE1E6" />
        </linearGradient>
      </defs>
      <path d="M24 3l5.6 12.8L43.5 17l-10.5 9.2 3.1 13.6L24 32.6 11.9 39.8 15 26.2 4.5 17l13.9-1.2z" fill="url(#sm-g)" />
    </svg>
  );
}

export function Wordmark({ size = 22 }: { size?: number }) {
  return (
    <span className="wordmark" style={{ fontSize: size }}>
      <StarMark size={size * 1.3} />
      <span>Short<b>{' '}Star</b></span>
    </span>
  );
}
