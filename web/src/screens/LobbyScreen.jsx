import { useState } from 'react';
import { BookOpen, Eye, LogIn, PlusCircle, User } from 'lucide-react';
import Avatar from '../components/Avatar';
import Button from '../components/Button';
import Field from '../components/Field';
import useGameStore from '../game/store';
import { actions } from '../game/controller';

const MODES = {
  create: { tab: 'Crear', cta: 'Crear sala', icon: PlusCircle, variant: 'primary', hint: 'Abre una sala para 2 a 4 jugadores. También puedes agregar máquinas.' },
  join: { tab: 'Unirse', cta: 'Unirse a la sala', icon: LogIn, variant: 'green', hint: 'Escribe el código de 4 letras que te compartieron.' },
  watch: { tab: 'Ver', cta: 'Entrar a ver', icon: Eye, variant: 'gold', hint: 'Mira una partida en vivo sin participar.' },
};

export default function LobbyScreen({ code: invite = '' }) {
  const user = useGameStore(s => s.user);
  const guestName = useGameStore(s => s.guestName);
  const setGuestName = useGameStore(s => s.setGuestName);
  const seenManual = useGameStore(s => s.seenManual);
  const online = useGameStore(s => s.online);
  const busy = useGameStore(s => s.busy);

  const [mode, setMode] = useState(invite ? 'join' : 'create');
  const [code, setCode] = useState(cleanCode(invite));
  const [error, setError] = useState(null);
  const { cta, icon: Icon, variant, hint } = MODES[mode];

  const submit = event => {
    event.preventDefault();
    const name = (user?.name ?? guestName).trim();
    if (!name) return setError('Ingresa tu nombre');
    if (mode !== 'create' && code.length !== 4) return setError('El código tiene 4 caracteres');
    setError(null);
    if (mode === 'create') actions.createRoom(name);
    else if (mode === 'join') actions.joinRoom(code, name);
    else actions.watchRoom(code, name);
  };

  return (
    <main className="narrow">
      <div className="hero">
        <h1>{invite ? 'Te invitaron a jugar' : '¿Listo para tirar?'}</h1>
        <p className={`conn ${online ? 'on' : ''}`}><i /> {online ? 'En línea' : 'Conectando con el servidor…'}</p>
      </div>

      <form className="panel" onSubmit={submit}>
        <div className="segmented">
          {Object.entries(MODES).map(([id, m]) => (
            <button key={id} type="button" aria-pressed={mode === id} onClick={() => { setMode(id); setError(null); }}>
              <m.icon size={16} aria-hidden /> {m.tab}
            </button>
          ))}
        </div>
        <p className="hint">{hint}</p>

        {user ? (
          <div className="identity">
            <Avatar name={user.name} />
            <div><small>Juegas como</small><b>{user.name}</b></div>
          </div>
        ) : (
          <Field label="Tu nombre de jugador" icon={User} value={guestName} onChange={setGuestName} placeholder="Ej. Frank" maxLength={18} autoComplete="nickname" />
        )}

        {mode !== 'create' && (
          <Field
            label="Código de sala" className="code-input" value={code} onChange={v => setCode(cleanCode(v))}
            placeholder="ABCD" autoComplete="off" autoCapitalize="characters" spellCheck={false}
          />
        )}

        {error && <p className="form-error" role="alert">{error}</p>}
        <Button type="submit" variant={variant} className="wide big" busy={busy} disabled={!online}>
          <Icon size={20} aria-hidden /> {cta}
        </Button>
        {!user && <p className="hint center"><a href="#/entrar">Inicia sesión</a> para sumar puntos al ranking.</p>}
      </form>

      <a className={`manual-link ${seenManual ? '' : 'is-new'}`} href="#/manual">
        <BookOpen size={20} aria-hidden />
        <span>{seenManual ? 'Manual del jugador' : '¿Primera vez? Aprende a jugar en 2 minutos'}</span>
      </a>
    </main>
  );
}

function cleanCode(value) {
  return value.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 4);
}
