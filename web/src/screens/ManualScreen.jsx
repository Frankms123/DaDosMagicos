import { useEffect } from 'react';
import Button from '../components/Button';
import DiceFace from '../components/DiceFace';
import useGameStore from '../game/store';
import { go } from '../lib/hooks';

const HANDS = [
  { name: 'Trío', desc: '3 dados con el mismo número', dice: [5, 5, 5] },
  { name: 'Escalera', desc: '3 números consecutivos', dice: [2, 3, 4] },
  { name: 'Par', desc: '2 dados con el mismo número', dice: [6, 6, 1] },
  { name: 'Nada', desc: 'Sin combinación', dice: [1, 3, 6] },
];

const STEPS = [
  ['Lanza todos tus dados', 'Tiras 9 dados visibles, que todos ven, y 2 ocultos, que solo ves tú.'],
  ['Haz tu predicción', 'Mira tus dados y di cuántos puntos crees que ganarás en las 3 rondas del lanzamiento.'],
  ['Juega 3 rondas', 'En tu turno presentas 3 dados. Tienes 30 segundos y cada dado se usa una sola vez por lanzamiento.'],
  ['Se verifica la predicción', 'Al terminar las 3 rondas se suman tus puntos. Si acertaste, recibes el bono.'],
  ['Nuevo lanzamiento', 'Todo se repite con dados nuevos. Tras 3 lanzamientos gana quien tenga más puntos.'],
];

export default function ManualScreen() {
  useEffect(() => { useGameStore.getState().markManualSeen(); }, []);

  return (
    <main className="page manual">
      <h1>Manual del jugador</h1>
      <p className="lead">Una partida son 3 lanzamientos de 3 rondas. En cada ronda gana la mejor mano de 3 dados.</p>

      <section className="panel">
        <h2>Cómo se juega</h2>
        <ol className="steps">{STEPS.map(([title, text]) => <li key={title}><b>{title}</b><p>{text}</p></li>)}</ol>
        <p className="tip">Tus dados ocultos son tu ventaja: los rivales ven tus dados visibles e intentarán adivinar tu mano, pero no saben lo que escondes.</p>
      </section>

      <section className="panel">
        <h2>Manos, de mejor a peor</h2>
        <ul className="manual-hands">
          {HANDS.map(h => (
            <li key={h.name}>
              <div className="hand-dice">{h.dice.map((v, i) => <DiceFace key={i} value={v} size={36} />)}</div>
              <div><b>{h.name}</b><small>{h.desc}</small></div>
            </li>
          ))}
        </ul>
      </section>

      <section className="panel">
        <h2>Puntos por ronda</h2>
        <dl className="stat-row">
          {[[6, '1.er lugar'], [3, '2.º lugar'], [1, '3.er lugar'], [0, '4.º lugar']].map(([n, label]) => <div key={label}><dd>{n}</dd><dt>{label}</dt></div>)}
        </dl>
        <p className="hint">Si hay empate, los puntos de esos lugares se reparten en partes iguales.</p>
      </section>

      <section className="panel">
        <h2>Bono por predicción</h2>
        <table>
          <thead><tr><th>Predicción</th><th>Aciertas si obtienes</th><th>Bono</th></tr></thead>
          <tbody>
            <tr><td>Más de 10</td><td>Más de 10 puntos</td><td>Duplica tus puntos</td></tr>
            <tr><td>7 a 10</td><td>Entre 7 y 10 puntos</td><td>Duplica tus puntos</td></tr>
            <tr><td>1 a 6</td><td>Entre 1 y 6 puntos</td><td>Duplica tus puntos</td></tr>
            <tr><td>Exactamente 0</td><td>0 puntos</td><td>+40 fijos</td></tr>
          </tbody>
        </table>
        <p className="hint">Si no aciertas, conservas tus puntos normales sin bono.</p>
      </section>

      <Button className="big" onClick={() => go('jugar')}>Entendido, ¡a jugar!</Button>
    </main>
  );
}
