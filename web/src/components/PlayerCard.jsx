import Avatar from './Avatar';
import DiceFace from './DiceFace';
import TurnBar from './TurnBar';
import { PREDICTIONS, handTone } from '../game/rules';

function statusOf(player, phase, isTurn) {
  if (!player.isConnected) return ['Sin conexión', 'muted'];
  if (phase === 'rolling') return player.hasRolled ? ['Ya tiró', 'green'] : ['Por tirar', 'muted'];
  if (phase === 'predicting') return player.hasPredicted ? ['Predicción lista', 'green'] : ['Prediciendo…', 'muted'];
  if (phase !== 'selecting') return ['', 'muted'];
  if (player.hasSelectedDice) return ['Mano presentada', 'green'];
  if (isTurn) return ['Eligiendo dados…', 'gold'];
  return ['Espera su turno', 'muted'];
}

/** Jugador en la mesa: puntos, estado y los dados que todos pueden ver. */
export default function PlayerCard({ player, index, phase, isMe, isTurn, turnEndsAt, roundPoints }) {
  const [status, tone] = statusOf(player, phase, isTurn);
  // El servidor solo envía la predicción a su dueño
  const prediction = PREDICTIONS[player.prediction];
  const presented = player.presentedDice ?? [];
  const dice = (player.visibleDice ?? [])
    .map((value, i) => ({ value, i, used: player.usedDiceIndices?.includes(i) }))
    .sort((a, b) => a.value - b.value);

  return (
    <article className={`player-card ${isTurn ? 'is-turn' : ''} ${isMe ? 'is-me' : ''} ${player.isConnected ? '' : 'is-off'}`}>
      <div className="pc-head">
        <Avatar name={player.name} index={index} isBot={player.isBot} off={!player.isConnected} size={36} />
        <div className="pc-name">
          <b>{player.name}{isMe && ' (tú)'}</b>
          <span className={`c-${tone}`}>{status}</span>
        </div>
        <div className="pc-points">
          <b>{player.totalPoints ?? 0}</b><small>pts</small>
          {roundPoints != null && <span className="c-gold">+{roundPoints}</span>}
        </div>
      </div>

      {isTurn && !isMe && <TurnBar endsAt={turnEndsAt} />}

      {prediction && <span className={`chip t-${prediction.tone}`}>Predicción: {prediction.label.toLowerCase()}</span>}

      {presented.length > 0 ? (
        <div className="pc-hand">
          {presented.map((value, i) => <DiceFace key={i} value={value} size={32} />)}
          <span className={`c-${handTone(player.hand?.name)}`}>{player.hand?.name ?? 'Usó dados ocultos'}</span>
        </div>
      ) : !isMe && dice.length > 0 && (
        <div className="pc-dice">
          {dice.map(d => <DiceFace key={d.i} value={d.value} size={22} className={d.used ? 'used' : ''} />)}
          {Array.from({ length: player.hiddenDiceRemaining ?? 0 }, (_, i) => <DiceFace key={`h${i}`} size={22} />)}
        </div>
      )}
    </article>
  );
}
