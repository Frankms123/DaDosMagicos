import { useEffect, useState } from 'react';
import { Eye } from 'lucide-react';
import GameHeader from '../components/GameHeader';
import PlayerCard from '../components/PlayerCard';
import PredictionResults from '../components/PredictionResults';
import Scoreboard from '../components/Scoreboard';
import useGameStore, { phaseOf, turnPlayerId } from '../game/store';
import socket from '../game/socket';

const PHASES = {
  waiting: 'Esperando que empiece', rolling: 'Tirando dados', predicting: 'Haciendo predicciones',
  selecting: 'Presentando manos', scoring: 'Resultados de la ronda', finished: 'Partida terminada',
};

const LOG_EVENTS = {
  player_joined: p => `${p.newPlayer.name} entró a la sala`,
  round_started: p => `Empieza la ronda ${p.round}`,
  turn_started: p => `Turno de ${p.playerName}`,
  prediction_made: p => `${p.playerName} hizo su predicción`,
  auto_selected: p => `${p.playerName} presentó automáticamente`,
  round_ended: p => `Terminó la ronda ${p.round}`,
  game_over: p => `Ganó ${p.winner.name}`,
  player_disconnected: p => `${p.disconnectedPlayerName} se desconectó`,
  player_reconnected: p => `${p.reconnectedPlayerName} volvió`,
};

function useActivityLog() {
  const [log, setLog] = useState([]);
  useEffect(() => {
    let id = 0;
    const offs = Object.entries(LOG_EVENTS).map(([type, describe]) => socket.on(type, payload => {
      const time = new Date().toLocaleTimeString('es', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
      setLog(prev => [{ id: ++id, time, text: describe(payload) }, ...prev].slice(0, 12));
    }));
    return () => offs.forEach(off => off());
  }, []);
  return log;
}

export default function SpectatorScreen() {
  const room = useGameStore(s => s.room);
  const snapshot = useGameStore(s => s.snapshot);
  const gameOver = useGameStore(s => s.gameOver);
  const turnEndsAt = useGameStore(s => s.turnEndsAt);
  const log = useActivityLog();

  const phase = phaseOf(room);
  const turnId = turnPlayerId(room);

  // Con la ronda cerrada ya se pueden mostrar los dados que estaban ocultos
  const reveal = player => {
    const result = snapshot?.players.find(p => p.id === player.id);
    return result ? { ...player, presentedDice: result.presentedDice, hand: result.hand } : player;
  };

  return (
    <>
      <GameHeader room={room} confirmLeave={false}>
        <span className="chip t-gold"><Eye size={14} aria-hidden /> {room.spectators.length}</span>
      </GameHeader>
      <main className="spectator">
        <h1 className="spectator-title">{gameOver ? `Ganó ${gameOver.winner.name} con ${gameOver.winner.totalPoints} pts` : PHASES[phase]}</h1>
        <div className="spectator-players">
          {room.players.map((p, i) => (
            <PlayerCard
              key={p.id} player={reveal(p)} index={i} phase={phase} isTurn={p.id === turnId} turnEndsAt={turnEndsAt}
              roundPoints={snapshot?.players.find(s => s.id === p.id)?.basePoints}
            />
          ))}
        </div>
        <div className="spectator-side">
          <PredictionResults snapshot={snapshot} />
          <section className="panel">
            <h2 className="label">Marcador</h2>
            <Scoreboard players={room.players} />
          </section>
          <section className="panel">
            <h2 className="label">Actividad</h2>
            {log.length === 0 && <p className="hint">Aquí verás lo que pasa en la mesa.</p>}
            <ul className="log">{log.map(e => <li key={e.id}><time>{e.time}</time> {e.text}</li>)}</ul>
          </section>
        </div>
      </main>
    </>
  );
}
