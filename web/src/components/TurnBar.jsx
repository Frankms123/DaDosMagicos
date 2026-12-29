import { useSecondsLeft } from '../lib/hooks';

/** Tiempo restante del turno (30 s, lo controla el servidor). */
export default function TurnBar({ endsAt, total = 30 }) {
  const seconds = useSecondsLeft(endsAt);
  if (seconds == null) return null;
  const tone = seconds <= 5 ? 'low' : seconds <= 15 ? 'mid' : 'ok';
  return (
    <div className={`turnbar ${tone}`} role="timer" aria-label={`${seconds} segundos`}>
      <div><i style={{ width: `${Math.min(100, (seconds / total) * 100)}%` }} /></div>
      <b>{seconds}s</b>
    </div>
  );
}
