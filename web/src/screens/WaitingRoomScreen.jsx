import { Copy, Link2, Plus, X } from 'lucide-react';
import Avatar from '../components/Avatar';
import Button from '../components/Button';
import GameHeader from '../components/GameHeader';
import useGameStore, { isHost as selectIsHost } from '../game/store';
import { actions } from '../game/controller';
import { useSecondsLeft } from '../lib/hooks';

function statusOf(player, index) {
  if (!player.isConnected) return 'Desconectado';
  if (index === 0) return 'Anfitrión';
  if (player.isBot) return 'Juega automáticamente';
  return player.isReady ? 'Listo' : 'Entrando…';
}

async function copy(text, message) {
  const { notify } = useGameStore.getState();
  try {
    await navigator.clipboard.writeText(text);
    notify(message);
  } catch {
    notify('No se pudo copiar. Comparte el código de la sala.', 'error');
  }
}

function StartCountdown({ startsAt }) {
  const seconds = useSecondsLeft(startsAt);
  const shown = Math.min(3, seconds);
  return (
    <div className="countdown" role="alert">
      <b key={shown}>{shown || '¡Ya!'}</b>
      <span>Preparando la mesa…</span>
    </div>
  );
}

export default function WaitingRoomScreen() {
  const room = useGameStore(s => s.room);
  const playerId = useGameStore(s => s.playerId);
  const startsAt = useGameStore(s => s.startsAt);
  const host = useGameStore(selectIsHost);

  const { players, spectators, maxPlayers, code } = room;
  const empty = Math.max(0, maxPlayers - players.length);
  const canEdit = host && !startsAt;
  const practice = players.some(p => p.isBot) && players.filter(p => !p.isBot).length === 1;
  const link = `${window.location.href.split('#')[0]}#/sala/${code}`;

  return (
    <>
      <GameHeader room={room} confirmLeave={false} />
      <main className="waiting">
        <section className="panel code-panel">
          <h1 className="label">Código de sala</h1>
          <div className="room-code">{code}</div>
          <p>Comparte el código o el enlace. Quien use la app móvil también puede entrar.</p>
          <div className="row">
            <Button variant="quiet" onClick={() => copy(code, 'Código copiado')}><Copy size={18} aria-hidden /> Copiar código</Button>
            <Button variant="quiet" onClick={() => copy(link, 'Enlace copiado')}><Link2 size={18} aria-hidden /> Copiar enlace</Button>
          </div>
        </section>

        <section className="panel">
          <h2 className="label">Jugadores · {players.length}/{maxPlayers}</h2>
          <ul className="seats">
            {players.map((p, i) => (
              <li key={p.id} className={p.id === playerId ? 'is-me' : ''}>
                <Avatar name={p.name} index={i} isBot={p.isBot} off={!p.isConnected} size={44} />
                <div className="grow">
                  <b>{p.name}{p.id === playerId && ' (tú)'}</b>
                  <small>{statusOf(p, i)}</small>
                </div>
                {canEdit && p.isBot && (
                  <button className="icon-btn" aria-label={`Quitar ${p.name}`} title="Quitar" onClick={() => actions.removeBot(p.id)}><X size={18} /></button>
                )}
              </li>
            ))}
            {Array.from({ length: empty }, (_, i) => (
              <li key={i} className="seat-empty">
                {canEdit && i === 0
                  ? <button onClick={actions.addBot}><Plus size={18} aria-hidden /> Agregar máquina</button>
                  : <span>Esperando jugador…</span>}
              </li>
            ))}
          </ul>

          {host ? (
            <>
              <Button variant="gold" className="wide big" disabled={players.length < 2 || !!startsAt} onClick={actions.startGame}>Iniciar partida</Button>
              <p className="hint center">
                {players.length < 2 ? 'Se necesitan al menos 2 jugadores'
                  : practice ? 'Partida de práctica: no suma al ranking'
                    : empty ? `También inicia sola al llegar a ${maxPlayers} jugadores` : 'Sala completa: ya puedes iniciar'}
              </p>
            </>
          ) : <p className="hint center">Esperando que el anfitrión inicie la partida…</p>}

          {spectators.length > 0 && <p className="hint center">Observando: {spectators.map(s => s.name).join(', ')}</p>}
        </section>
      </main>
      {startsAt && <StartCountdown startsAt={startsAt} />}
    </>
  );
}
