import { useCallback, useEffect, useState } from 'react';
import { RefreshCw } from 'lucide-react';
import Button from '../components/Button';
import useGameStore from '../game/store';
import { api } from '../lib/api';

const day = new Intl.DateTimeFormat('es', { weekday: 'long', day: 'numeric', month: 'long' });
const short = new Intl.DateTimeFormat('es', { day: 'numeric', month: 'short' });

function periodLabel(period) {
  const now = new Date();
  if (period === 'daily') return day.format(now);
  const monday = new Date(now);
  monday.setDate(now.getDate() - ((now.getDay() + 6) % 7));
  const sunday = new Date(monday);
  sunday.setDate(monday.getDate() + 6);
  return `${short.format(monday)} – ${short.format(sunday)}`;
}

function Row({ position, name, score, games, isMe }) {
  return (
    <li className={isMe ? 'is-me' : ''}>
      <span className={`rank rank-${position}`}>{position}</span>
      <span className="sb-name">{name}{isMe && ' (tú)'}</span>
      {games > 0 && <small>{games} partida{games !== 1 && 's'}</small>}
      <b>{Math.round((score ?? 0) * 10) / 10} pts</b>
    </li>
  );
}

export default function RankingScreen() {
  const name = useGameStore(s => s.user?.name);
  const [period, setPeriod] = useState('daily');
  const [{ data, error }, setResult] = useState({});

  const load = useCallback(() => {
    let active = true;
    setResult({});
    api.ranking(period, name)
      .then(d => active && setResult({ data: d }))
      .catch(e => active && setResult({ error: e.message }));
    return () => { active = false; };
  }, [period, name]);
  useEffect(load, [load]);

  const when = period === 'daily' ? 'hoy' : 'esta semana';
  const mine = data?.myPosition;

  return (
    <main className="page">
      <div className="page-head">
        <div><h1>Ranking</h1><p>{periodLabel(period)}</p></div>
        <button className="icon-btn" onClick={load} aria-label="Actualizar" title="Actualizar"><RefreshCw size={20} /></button>
      </div>
      <div className="segmented">
        {[['daily', 'Hoy'], ['weekly', 'Esta semana']].map(([id, label]) => (
          <button key={id} aria-pressed={period === id} onClick={() => setPeriod(id)}>{label}</button>
        ))}
      </div>

      <section className="panel">
        {error ? (
          <div className="state"><p>{error}</p><Button variant="quiet" onClick={load}>Reintentar</Button></div>
        ) : !data ? (
          <div className="state"><div className="spinner" /><p>Cargando ranking…</p></div>
        ) : data.ranking.length === 0 ? (
          <div className="state"><h2>Nadie ha puntuado {when}</h2><p>Juega contra otras personas y quédate en el podio para aparecer aquí.</p></div>
        ) : (
          <>
            <ol className="scoreboard">
              {data.ranking.map((p, i) => <Row key={p.name} position={i + 1} name={p.name} score={p.periodScore} games={p.games} isMe={p.name === name} />)}
              {mine && <li className="gap" aria-hidden>···</li>}
              {mine && <Row position={mine.position} name={name} score={mine.score} isMe />}
            </ol>
            {name && !mine && !data.ranking.some(p => p.name === name) && <p className="hint center">Aún no tienes puntos {when}.</p>}
          </>
        )}
      </section>
    </main>
  );
}
