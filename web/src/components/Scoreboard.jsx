import { byTotal } from '../game/rules';

export default function Scoreboard({ players, playerId }) {
  return (
    <ol className="scoreboard">
      {byTotal(players).map((p, i) => (
        <li key={p.id} className={p.id === playerId ? 'is-me' : ''}>
          <span className={`rank rank-${i + 1}`}>{i + 1}</span>
          <span className="sb-name">{p.name}{p.id === playerId && ' (tú)'}</span>
          <b>{p.totalPoints ?? 0} pts</b>
        </li>
      ))}
    </ol>
  );
}
