import { useState } from 'react';
import { CheckCircle2, Circle, Gamepad2, Lock, Mail, User, XCircle } from 'lucide-react';
import Button from '../components/Button';
import Field from '../components/Field';
import DiceFace from '../components/DiceFace';
import useGameStore from '../game/store';
import { api } from '../lib/api';
import { go } from '../lib/hooks';
import { PASSWORD_RULES, isPasswordValid } from '../lib/passwordRules';

function PasswordRules({ password }) {
  return (
    <ul className="pw-rules" aria-label="Tu contraseña debe tener">
      {PASSWORD_RULES.map(({ id, label, test }) => {
        const ok = test(password);
        // Lo único que puede estar "mal" mientras se escribe es un carácter no permitido
        const bad = id === 'allowed' && password.length > 0 && !ok;
        const Icon = ok ? CheckCircle2 : bad ? XCircle : Circle;
        return <li key={id} className={ok ? 'c-green' : bad ? 'c-red' : ''}><Icon size={15} aria-hidden /> {label}</li>;
      })}
    </ul>
  );
}

export default function AuthScreen() {
  const [mode, setMode] = useState('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);
  const registering = mode === 'register';

  const submit = async event => {
    event.preventDefault();
    if (registering && !name.trim()) return setError('Ingresa tu nombre');
    if (!email.includes('@')) return setError('Ingresa un correo válido');
    if (!password) return setError('Ingresa tu contraseña');
    if (registering && !isPasswordValid(password)) return setError('Revisa los requisitos de la contraseña');

    setError(null);
    setBusy(true);
    try {
      const { user } = registering
        ? await api.register(name.trim(), email.trim(), password)
        : await api.login(email.trim(), password);
      useGameStore.getState().setUser({ name: user.name || user.email, email: user.email });
      useGameStore.getState().notify(registering ? '¡Cuenta creada!' : `¡Hola de nuevo, ${user.name}!`);
      go('jugar');
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  };

  return (
    <main className="narrow">
      <div className="hero">
        <div className="hero-dice" aria-hidden>
          <DiceFace value={5} size={56} /><DiceFace value={5} size={72} /><DiceFace value={5} size={56} />
        </div>
        <h1>Dado Triple</h1>
        <p>Tira, predice y presenta tu mejor mano.</p>
      </div>

      <form className="panel" onSubmit={submit} noValidate>
        <div className="segmented">
          {[['login', 'Iniciar sesión'], ['register', 'Registrarse']].map(([id, label]) => (
            <button key={id} type="button" aria-pressed={mode === id} onClick={() => { setMode(id); setError(null); }}>{label}</button>
          ))}
        </div>

        {registering && (
          <Field label="Tu nombre" icon={User} value={name} onChange={setName} placeholder="Ej: Alice" autoComplete="nickname" maxLength={18} />
        )}
        <Field label="Correo electrónico" icon={Mail} type="email" value={email} onChange={setEmail} placeholder="ejemplo@correo.com" autoComplete="email" />
        <Field
          label="Contraseña" icon={Lock} type="password" value={password} onChange={setPassword} placeholder="••••••••"
          autoComplete={registering ? 'new-password' : 'current-password'}
        />
        {registering && <PasswordRules password={password} />}
        {error && <p className="form-error" role="alert">{error}</p>}

        <Button type="submit" className="wide" busy={busy}>{registering ? 'Crear cuenta' : 'Entrar'}</Button>
        <div className="or">o también</div>
        <Button variant="outline" className="wide" onClick={() => go('jugar')}>
          <Gamepad2 size={20} aria-hidden /> Entrar como invitado
        </Button>
      </form>
    </main>
  );
}
