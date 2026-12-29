import { LogOut } from 'lucide-react';
import { actions } from '../game/controller';
import { launchOf, roundInLaunch } from '../game/rules';
import SoundToggle from './SoundToggle';

/** Barra superior durante la partida: progreso de las 9 rondas, sala y salir. */
export default function GameHeader({ room, label, confirmLeave = true, children }) {
  const round = room.currentRound;
  const leave = () => {
    if (!confirmLeave || window.confirm('¿Salir de la partida? No podrás volver a entrar y tus turnos se jugarán solos.')) {
      actions.leave();
    }
  };
  return (
    <header className="game-header">
      <div className="gh-round">
        {round > 0 && (
          <>
            <strong>Lanzamiento {launchOf(round)} · Ronda {roundInLaunch(round)}</strong>
            <span className="dots" role="img" aria-label={`Ronda ${round} de 9`}>
              {Array.from({ length: 9 }, (_, i) => (
                <i key={i} className={i < round - 1 ? 'done' : i === round - 1 ? 'now' : ''} />
              ))}
            </span>
          </>
        )}
      </div>
      <div className="gh-room"><small>Sala</small><b>{room.code}</b></div>
      <div className="gh-actions">
        {label && <span className="gh-label">{label}</span>}
        {children}
        <SoundToggle />
        <button className="icon-btn" onClick={leave} aria-label="Salir" title="Salir"><LogOut size={20} /></button>
      </div>
    </header>
  );
}
