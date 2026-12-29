import { Check, X } from 'lucide-react';
import { PREDICTIONS } from '../game/rules';

/** Al cerrar un lanzamiento: quién acertó su predicción y qué bono ganó. */
export default function PredictionResults({ snapshot, playerId }) {
  const rows = snapshot?.launchSummary?.filter(p => p.prediction);
  if (!rows?.length) return null;
  return (
    <section className="panel">
      <h2 className="label">Predicciones del lanzamiento {snapshot.launch}</h2>
      <ul className="pred-results">
        {rows.map(p => (
          <li key={p.id}>
            <span className={`pred-mark ${p.predictionHit ? 'hit' : 'miss'}`}>
              {p.predictionHit ? <Check size={16} /> : <X size={16} />}
            </span>
            <span className="grow">
              <b>{p.name}{p.id === playerId && ' (tú)'}</b>
              <small>Predijo {PREDICTIONS[p.prediction].label.toLowerCase()} · obtuvo {p.launchPoints}</small>
            </span>
            <b className={p.predictionHit ? 'c-green' : 'c-muted'}>
              {p.predictionHit ? `+${p.predictionBonus} bono` : 'Sin bono'}
            </b>
          </li>
        ))}
      </ul>
    </section>
  );
}
