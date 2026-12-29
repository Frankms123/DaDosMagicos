export default function StatRow({ stats }) {
  const items = [
    [stats.totalScore, 'puntos'], [stats.gamesPlayed, 'partidas'], [stats.podiums, 'podios'], [stats.wins, 'victorias'],
  ];
  return (
    <dl className="stat-row">
      {items.map(([value, label]) => <div key={label}><dd>{Math.round((value ?? 0) * 10) / 10}</dd><dt>{label}</dt></div>)}
    </dl>
  );
}
