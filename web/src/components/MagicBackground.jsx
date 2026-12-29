const SYMBOLS = ['✦', '◇', '◆', '⚀', '⚂', '⚄'];

const ITEMS = Array.from({ length: 14 }, (_, i) => ({
  symbol: SYMBOLS[i % SYMBOLS.length],
  style: {
    left: `${(i * 17) % 96}%`,
    top: `${8 + ((i * 23) % 84)}%`,
    fontSize: 16 + (i % 5) * 7,
    opacity: 0.05 + (i % 4) * 0.02,
    animationDelay: `${i * -0.7}s`,
    animationDuration: `${5 + i * 0.2}s`,
  },
}));

export default function MagicBackground({ symbols = true }) {
  return (
    <div className="magic-bg" aria-hidden>
      {symbols && ITEMS.map((item, i) => <span key={i} style={item.style}>{item.symbol}{'\uFE0E'}</span>)}
    </div>
  );
}
