import { useEffect, useState } from 'react';
import { Check } from 'lucide-react';
import Button from '../components/Button';
import DiceFace from '../components/DiceFace';
import GameHeader from '../components/GameHeader';
import PlayerCard from '../components/PlayerCard';
import TurnBar from '../components/TurnBar';
import useGameStore, { meIn, phaseOf, turnPlayerId } from '../game/store';
import { actions } from '../game/controller';
import { HIDDEN_DICE, PREDICTIONS, VALUES, VISIBLE_DICE, handName, handTone } from '../game/rules';
import { playSound } from '../lib/sound';

const ROLL_MS = 1300;
const randomDice = () => Array.from({ length: 11 }, () => 1 + Math.floor(Math.random() * 6));

/** Dado que se puede elegir. */
function PickDie({ index, value, label, tone, used, selected, enabled, onPick }) {
  return (
    <button
      className={`pick ${selected ? 'is-selected' : ''} ${used ? 'is-used' : ''} ${tone ? `pick-${tone}` : ''}`}
      style={{ '--i': index }}
      disabled={!enabled || used}
      aria-pressed={selected}
      aria-label={`${label ? `Dado oculto ${label.toLowerCase()}` : 'Dado'}: ${value}${used ? ', ya usado' : ''}`}
      onClick={() => { playSound('click', 0.4); onPick(index); }}
    >
      <DiceFace value={value} size={52} tone={tone} />
      {label && <small>{label}</small>}
      {selected && <span className="pick-check"><Check size={13} strokeWidth={4} /></span>}
    </button>
  );
}

function RollingDice() {
  const [dice, setDice] = useState(randomDice);
  useEffect(() => {
    const id = setInterval(() => setDice(randomDice()), 110);
    return () => clearInterval(id);
  }, []);
  return (
    <div className="rolling" aria-label="Tirando dados">
      {dice.map((value, i) => (
        <span key={i} style={{ '--i': i }}><DiceFace value={value} size={56} tone={HIDDEN_DICE[i - VISIBLE_DICE]?.tone} /></span>
      ))}
    </div>
  );
}

function Board({ me, enabled }) {
  const selected = useGameStore(s => s.selected);
  const toggle = useGameStore(s => s.toggleDie);
  const pick = index => ({
    index, value: me.allDice[index], onPick: toggle, enabled,
    used: me.usedDiceIndices.includes(index),
    selected: selected.includes(index),
  });

  return (
    <div className="board">
      <section>
        <h2 className="label">Tus dados visibles <small>Todos los ven</small></h2>
        <div className="columns">
          {VALUES.map(value => {
            const indices = me.allDice.slice(0, VISIBLE_DICE).flatMap((v, i) => (v === value ? [i] : []));
            return (
              <div key={value} className={`column v${value}`}>
                <span className="column-head" aria-hidden>{value}</span>
                {indices.map(i => <PickDie key={i} {...pick(i)} />)}
              </div>
            );
          })}
        </div>
      </section>
      <section className="hidden-dice">
        <h2 className="label">Ocultos <small>Solo tú los ves</small></h2>
        <div>
          {HIDDEN_DICE.map(({ index, name, tone }) => <PickDie key={index} {...pick(index)} label={name} tone={tone} />)}
        </div>
      </section>
    </div>
  );
}

function PredictionPicker({ busy }) {
  const [choice, setChoice] = useState(null);
  return (
    <div className="dock dock-predict">
      <div className="dock-text">
        <h2>¿Cuántos puntos harás en estas 3 rondas?</h2>
        <p>Cada ronda reparte 6, 3, 1 y 0 puntos según tu posición. Si aciertas, ganas un bono.</p>
      </div>
      <div className="pred-options" role="group" aria-label="Predicción">
        {Object.entries(PREDICTIONS).map(([key, p]) => (
          <button key={key} className={`pred t-${p.tone}`} aria-pressed={choice === key} onClick={() => { playSound('click', 0.4); setChoice(key); }}>
            <b>{p.label}</b><small>{p.bonus}</small>
          </button>
        ))}
      </div>
      <Button className="big" disabled={!choice} busy={busy} onClick={() => actions.predict(choice)}>
        {choice ? 'Confirmar predicción' : 'Elige una opción'}
      </Button>
    </div>
  );
}

function PresentDock({ me, busy }) {
  const selected = useGameStore(s => s.selected);
  const turnEndsAt = useGameStore(s => s.turnEndsAt);
  const dice = selected.map(i => me.allDice[i]);
  const hand = dice.length === 3 ? handName(dice) : null;
  const missing = 3 - dice.length;
  return (
    <div className="dock dock-turn">
      <div className="dock-text">
        <h2>¡Es tu turno! Elige 3 dados</h2>
        <TurnBar endsAt={turnEndsAt} />
      </div>
      <div className="tray">
        {[0, 1, 2].map(i => (dice[i] ? <DiceFace key={i} value={dice[i]} size={44} /> : <span key={i} className="tray-empty" />))}
        <b className={`c-${handTone(hand)}`}>{hand ?? 'Tu mano'}</b>
      </div>
      <Button variant="gold" className="big" disabled={!hand} busy={busy} onClick={() => actions.present(selected)}>
        {hand ? 'Presentar mano' : `Falta${missing > 1 ? 'n' : ''} ${missing} dado${missing > 1 ? 's' : ''}`}
      </Button>
    </div>
  );
}

const DockMessage = ({ children }) => <div className="dock dock-message" role="status"><span>{children}</span></div>;

export default function GameScreen() {
  const room = useGameStore(s => s.room);
  const playerId = useGameStore(s => s.playerId);
  const turnEndsAt = useGameStore(s => s.turnEndsAt);
  const presenting = useGameStore(s => s.presenting);
  const predicting = useGameStore(s => s.predicting);
  const me = useGameStore(meIn);
  const [rolling, setRolling] = useState(false);

  const phase = phaseOf(room);
  const turnId = turnPlayerId(room);
  const myTurn = turnId === playerId && !me.hasSelectedDice;

  useEffect(() => {
    if (!rolling) return undefined;
    const id = setTimeout(() => setRolling(false), ROLL_MS);
    return () => clearTimeout(id);
  }, [rolling]);

  const roll = () => {
    if (!actions.roll()) return;
    playSound('diceRoll', 0.9);
    setRolling(true);
  };

  let dock;
  if (rolling) dock = <DockMessage>Tirando…</DockMessage>;
  else if (phase === 'rolling') {
    dock = me.hasRolled
      ? <DockMessage>Esperando que los demás tiren…</DockMessage>
      : (
        <div className="dock">
          <div className="dock-text"><h2>Nuevo lanzamiento</h2><p>Tira 9 dados visibles y 2 ocultos. Te sirven para las próximas 3 rondas.</p></div>
          <Button variant="gold" className="big" sound={null} onClick={roll}>Tirar dados</Button>
        </div>
      );
  } else if (phase === 'predicting') {
    dock = me.hasPredicted
      ? <DockMessage>Esperando las demás predicciones…</DockMessage>
      : <PredictionPicker busy={predicting} />;
  } else if (phase === 'selecting') {
    const active = room.players.find(p => p.id === turnId);
    if (myTurn) dock = <PresentDock me={me} busy={presenting} />;
    else dock = <DockMessage>{active && turnId !== playerId ? <>Turno de <b>{active.name}</b></> : 'Esperando a los demás…'}</DockMessage>;
  } else dock = <DockMessage>Calculando puntos…</DockMessage>;

  return (
    <>
      <GameHeader room={room} />
      <main className="table">
        <aside className="table-players" aria-label="Jugadores">
          {room.players.map((p, i) => (
            <PlayerCard key={p.id} player={p} index={i} phase={phase} isMe={p.id === playerId} isTurn={p.id === turnId} turnEndsAt={turnEndsAt} />
          ))}
        </aside>
        <div className="table-main">
          {rolling ? <RollingDice />
            : me.allDice?.length > 0
              ? <Board me={me} enabled={myTurn && !presenting} />
              : <div className="board-empty" aria-hidden>{[2, 5, 3].map(v => <DiceFace key={v} value={v} size={72} />)}</div>}
        </div>
        {dock}
      </main>
    </>
  );
}
