import { useEffect } from 'react';
import Button from '../components/Button';
import DiceFace from '../components/DiceFace';
import GameHeader from '../components/GameHeader';
import PredictionResults from '../components/PredictionResults';
import Scoreboard from '../components/Scoreboard';
import useGameStore from '../game/store';
import { actions } from '../game/controller';
import { handTone } from '../game/rules';
import { useSecondsLeft } from '../lib/hooks';

/** Quienes empatan comparten posición. */
const Rank = ({ position }) => <span className={`rank rank-${position}`}>{position}</span>;

export default function ResultsScreen() {
  const room = useGameStore(s => s.room);
  const snapshot = useGameStore(s => s.snapshot);
  const playerId = useGameStore(s => s.playerId);
  const gameOver = useGameStore(s => s.gameOver);
  const seconds = useSecondsLeft(useGameStore(s => s.resultsEndAt));

  useEffect(() => {
    if (gameOver && seconds === 0) actions.showPodium();
  }, [gameOver, seconds]);

  const mine = snapshot.players.find(p => p.id === playerId);

  return (
    <>
      <GameHeader room={room} />
      <main className="results">
        <div className="results-head">
          <h1>{mine ? <>+{mine.basePoints} pts con <span className={`c-${handTone(mine.hand?.name)}`}>{mine.hand?.name}</span></> : 'Resultados de la ronda'}</h1>
          {gameOver
            ? <Button variant="gold" onClick={actions.showPodium}>Ver podio ({seconds})</Button>
            : <p role="timer">Siguiente ronda en {seconds} s</p>}
        </div>

        <section className="panel">
          <h2 className="label">Manos presentadas</h2>
          <ol className="hands">
            {snapshot.players.map((p, i) => (
              <li key={p.id} className={p.id === playerId ? 'is-me' : ''} style={{ '--i': i }}>
                <Rank position={snapshot.players.findIndex(o => o.basePoints === p.basePoints) + 1} />
                <div className="hand-info">
                  <b>{p.name}{p.id === playerId && ' (tú)'}</b>
                  <span className={`c-${handTone(p.hand?.name)}`}>{p.hand?.name ?? 'Sin mano'}{p.position?.includes('empate') && ' · empate'}</span>
                </div>
                <div className="hand-dice">
                  {p.presentedDice.map((value, d) => (
                    <span key={d} className={p.presentedIndices[d] >= 9 ? 'was-hidden' : ''} title={p.presentedIndices[d] >= 9 ? 'Era un dado oculto' : undefined}>
                      <DiceFace value={value} size={40} />
                    </span>
                  ))}
                </div>
                <b className="hand-points">+{p.basePoints}</b>
              </li>
            ))}
          </ol>
        </section>

        <div className="results-side">
          <PredictionResults snapshot={snapshot} playerId={playerId} />
          <section className="panel">
            <h2 className="label">Marcador</h2>
            <Scoreboard players={snapshot.players} playerId={playerId} />
          </section>
        </div>
      </main>
    </>
  );
}
