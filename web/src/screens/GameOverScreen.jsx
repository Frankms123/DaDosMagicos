import { useEffect, useState } from 'react';
import { LogOut, RotateCcw } from 'lucide-react';
import Button from '../components/Button';
import GameHeader from '../components/GameHeader';
import Scoreboard from '../components/Scoreboard';
import StatRow from '../components/StatRow';
import useGameStore from '../game/store';
import { actions } from '../game/controller';
import { byTotal } from '../game/rules';
import { api } from '../lib/api';
import { playSound } from '../lib/sound';

/** Orden visual del podio: 2.º, 1.º, 3.º */
const PODIUM_ORDER = [1, 0, 2];

export default function GameOverScreen() {
  const room = useGameStore(s => s.room);
  const { winner, state } = useGameStore(s => s.gameOver);
  const playerId = useGameStore(s => s.playerId);
  const user = useGameStore(s => s.user);
  const [stats, setStats] = useState(null);

  const players = byTotal(state.players);
  const won = winner.id === playerId;
  const position = players.findIndex(p => p.id === playerId);
  // Mismas condiciones que endGame en el servidor
  const ranked = state.players.filter(p => !p.isBot).length >= 2;
  const saved = user && ranked && position >= 0 && position < 3;

  useEffect(() => { playSound(won ? 'win' : 'lose', 0.8); }, [won]);

  useEffect(() => {
    if (!user) return undefined;
    // El servidor guarda los puntos justo después de avisar el final
    const id = setTimeout(() => {
      api.playerStats(user.name).then(d => setStats(d.stats)).catch(() => {});
    }, 1500);
    return () => clearTimeout(id);
  }, [user]);

  return (
    <>
      <GameHeader room={room} confirmLeave={false} />
      <main className="over">
        <div className={`over-title ${won ? 'won' : ''}`}>
          <h1>{won ? '¡Ganaste!' : `Ganó ${winner.name}`}</h1>
          <p>{won ? `Con ${winner.totalPoints} puntos` : `Quedaste en el lugar ${position + 1} de ${players.length}`}</p>
        </div>

        <div className="podium">
          {PODIUM_ORDER.map(i => players[i] && (
            <div key={i} className={`podium-slot place-${i + 1}`}>
              <b>{players[i].name}</b>
              <span>{players[i].totalPoints} pts</span>
              <div className="podium-block">{i + 1}</div>
            </div>
          ))}
        </div>

        <section className="panel">
          <h2 className="label">Resultado final</h2>
          <Scoreboard players={players} playerId={playerId} />
          <p className="hint center">
            {saved ? `Se sumaron ${players[position].totalPoints} puntos a tu perfil.`
              : !ranked ? 'Partida de práctica: no suma al ranking.'
                : !user ? 'Juegas como invitado: esta partida no suma al ranking.'
                  : 'Solo los 3 primeros lugares suman puntos al perfil.'}
          </p>
        </section>

        {stats && (
          <section className="panel">
            <h2 className="label">Tu perfil</h2>
            <StatRow stats={stats} />
          </section>
        )}

        <div className="row center">
          <Button variant="gold" className="big" onClick={actions.rematch}><RotateCcw size={20} aria-hidden /> Jugar otra vez</Button>
          <Button variant="quiet" className="big" onClick={actions.leave}><LogOut size={20} aria-hidden /> Salir</Button>
        </div>
      </main>
    </>
  );
}
