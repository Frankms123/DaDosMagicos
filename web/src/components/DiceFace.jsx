const T = 28, M = 50, B = 72;
const PIPS = {
  1: [[M, M]],
  2: [[T, T], [B, B]],
  3: [[T, T], [M, M], [B, B]],
  4: [[T, T], [B, T], [T, B], [B, B]],
  5: [[T, T], [B, T], [M, M], [T, B], [B, B]],
  6: [[T, T], [B, T], [T, M], [B, M], [T, B], [B, B]],
};

/**
 * Cara de un dado. Sin `value` se dibuja oculto (?).
 * El color sale del valor, salvo que se pase `tone`.
 */
export default function DiceFace({ value, size = 44, tone, className = '' }) {
  const pips = PIPS[value];
  const color = tone ? `t-${tone}` : pips ? `v${value}` : 't-blue';
  return (
    <svg
      className={`die-face ${color} ${className}`}
      width={size} height={size} viewBox="0 0 100 100"
      role="img" aria-label={pips ? `Dado ${value}` : 'Dado oculto'}
    >
      <rect x="3" y="3" width="94" height="94" rx="22" />
      {pips
        ? pips.map(([x, y]) => <circle key={`${x}-${y}`} cx={x} cy={y} r="8.5" />)
        : <text x="50" y="69" textAnchor="middle">?</text>}
    </svg>
  );
}
