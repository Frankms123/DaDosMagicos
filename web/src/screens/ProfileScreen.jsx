import { useCallback, useEffect, useRef, useState } from 'react';
import { BookOpen, Crown, Gamepad2, LogOut, Medal, Star, Target, Trash2, TrendingUp, Trophy, Zap } from 'lucide-react';
import Avatar from '../components/Avatar';
import Button from '../components/Button';
import Field from '../components/Field';
import StatRow from '../components/StatRow';
import useGameStore from '../game/store';
import { api } from '../lib/api';
import { go } from '../lib/hooks';

const percent = (part, total) => (total > 0 ? Math.round((part / total) * 100) : 0);

function levelOf({ wins = 0, podiums = 0, gamesPlayed = 0 }) {
  if (wins >= 10) return 'Leyenda';
  if (wins >= 5) return 'Experto';
  if (podiums >= 5) return 'Veterano';
  return gamesPlayed >= 1 ? 'Jugador' : 'Novato';
}

const BADGES = [
  { label: 'Primera partida', icon: Gamepad2, test: s => s.gamesPlayed >= 1 },
  { label: 'Primer podio', icon: Medal, test: s => s.podiums >= 1 },
  { label: 'Primera victoria', icon: Trophy, test: s => s.wins >= 1 },
  { label: '5 victorias', icon: Zap, test: s => s.wins >= 5 },
  { label: 'Leyenda', icon: Crown, test: s => s.wins >= 10 },
  { label: '10 partidas', icon: Star, test: s => s.gamesPlayed >= 10 },
  { label: '100 puntos', icon: TrendingUp, test: s => s.totalScore >= 100 },
  { label: 'Podio constante', icon: Target, test: s => percent(s.podiums, s.gamesPlayed) >= 75 },
];

function Rate({ label, value }) {
  return (
    <div className="rate">
      <span>{label}</span><b>{value}%</b>
      <div><i style={{ width: `${Math.min(value, 100)}%` }} /></div>
    </div>
  );
}

function DeleteAccount({ user, onDeleted }) {
  const dialog = useRef(null);
  const [password, setPassword] = useState('');
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);

  const submit = async event => {
    event.preventDefault();
    if (!password) return setError('Escribe tu contraseña.');
    setBusy(true);
    setError(null);
    try {
      await api.deleteAccount(user.email, password);
      onDeleted();
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  };

  return (
    <>
      <button className="link-btn" onClick={() => { setPassword(''); setError(null); dialog.current.showModal(); }}>
        <Trash2 size={15} aria-hidden /> Eliminar mi cuenta
      </button>
      <dialog ref={dialog} aria-labelledby="delete-title" onCancel={e => busy && e.preventDefault()}>
        <form onSubmit={submit}>
          <h2 id="delete-title">Eliminar cuenta</h2>
          <p>
            Se borrarán para siempre tu nombre, correo, contraseña y estadísticas. En el historial de
            partidas aparecerás como «Jugador eliminado». Esta acción no se puede deshacer.
          </p>
          <Field label="Escribe tu contraseña para confirmar" type="password" autoComplete="current-password" value={password} onChange={setPassword} disabled={busy} />
          {error && <p className="form-error" role="alert">{error}</p>}
          <div className="row">
            <Button variant="quiet" className="grow" disabled={busy} onClick={() => dialog.current.close()}>Cancelar</Button>
            <Button type="submit" variant="danger" className="grow" busy={busy}>Eliminar cuenta</Button>
          </div>
        </form>
      </dialog>
    </>
  );
}

export default function ProfileScreen() {
  const user = useGameStore(s => s.user);
  const setUser = useGameStore(s => s.setUser);
  const [{ stats, error }, setResult] = useState({});

  const load = useCallback(() => {
    if (!user) return undefined;
    let active = true;
    setResult({});
    api.playerStats(user.name)
      .then(d => active && setResult({ stats: d.stats }))
      .catch(e => active && setResult({ error: e.message }));
    return () => { active = false; };
  }, [user]);
  useEffect(load, [load]);

  if (!user) {
    return (
      <main className="narrow">
        <section className="panel state">
          <h1>Juegas como invitado</h1>
          <p>Con una cuenta guardas tus puntos, ganas insignias y apareces en el ranking.</p>
          <Button onClick={() => go('entrar')}>Iniciar sesión o registrarse</Button>
        </section>
      </main>
    );
  }

  const signOut = () => { setUser(null); go('entrar'); };

  return (
    <main className="page">
      <div className="profile-head">
        <Avatar name={user.name} size={84} />
        <div><h1>{user.name}</h1><p>{stats ? levelOf(stats) : user.email}</p></div>
      </div>

      {error ? (
        <section className="panel state"><p>{error}</p><Button variant="quiet" onClick={load}>Reintentar</Button></section>
      ) : !stats ? (
        <section className="panel state"><div className="spinner" /><p>Cargando perfil…</p></section>
      ) : (
        <>
          <section className="panel">
            <h2 className="label">Estadísticas</h2>
            <StatRow stats={stats} />
            <Rate label="Tasa de victoria" value={percent(stats.wins, stats.gamesPlayed)} />
            <Rate label="Tasa de podio" value={percent(stats.podiums, stats.gamesPlayed)} />
          </section>
          <section className="panel">
            <h2 className="label">Insignias</h2>
            <ul className="badges">
              {BADGES.map(({ label, icon: Icon, test }) => {
                const earned = test(stats);
                return <li key={label} className={earned ? 'earned' : ''}><Icon size={24} aria-hidden />{label}<span className="sr-only">{earned ? ' (conseguida)' : ' (pendiente)'}</span></li>;
              })}
            </ul>
          </section>
        </>
      )}

      <div className="row">
        <Button variant="quiet" onClick={() => go('manual')}><BookOpen size={18} aria-hidden /> Manual de juego</Button>
        <Button variant="quiet" onClick={signOut}><LogOut size={18} aria-hidden /> Cerrar sesión</Button>
      </div>
      <DeleteAccount user={user} onDeleted={signOut} />
    </main>
  );
}
