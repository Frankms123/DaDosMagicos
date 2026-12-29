import { useEffect } from 'react';
import { Gamepad2, Trophy, User } from 'lucide-react';
import useGameStore from './game/store';
import { actions } from './game/controller';
import { useRoute } from './lib/hooks';
import MagicBackground from './components/MagicBackground';
import DiceFace from './components/DiceFace';
import SoundToggle from './components/SoundToggle';
import AuthScreen from './screens/AuthScreen';
import LobbyScreen from './screens/LobbyScreen';
import RankingScreen from './screens/RankingScreen';
import ProfileScreen from './screens/ProfileScreen';
import ManualScreen from './screens/ManualScreen';
import WaitingRoomScreen from './screens/WaitingRoomScreen';
import GameScreen from './screens/GameScreen';
import ResultsScreen from './screens/ResultsScreen';
import GameOverScreen from './screens/GameOverScreen';
import SpectatorScreen from './screens/SpectatorScreen';

const TABS = [
  { page: 'jugar', label: 'Jugar', icon: Gamepad2 },
  { page: 'ranking', label: 'Ranking', icon: Trophy },
  { page: 'perfil', label: 'Perfil', icon: User },
];

const PAGES = {
  entrar: AuthScreen,
  jugar: LobbyScreen,
  sala: LobbyScreen, // enlace de invitación: #/sala/ABCD
  ranking: RankingScreen,
  perfil: ProfileScreen,
  manual: ManualScreen,
};

const STAGES = {
  waiting: WaitingRoomScreen,
  game: GameScreen,
  results: ResultsScreen,
  over: GameOverScreen,
  spectator: SpectatorScreen,
};

function NavBar({ page }) {
  const active = page === 'sala' ? 'jugar' : page;
  return (
    <header className="nav">
      <a className="nav-brand" href="#/jugar">
        <DiceFace value={3} size={28} tone="gold" />
        <span>Dado Triple</span>
      </a>
      <nav className="nav-tabs" aria-label="Principal">
        {TABS.map(({ page: target, label, icon: Icon }) => (
          <a key={target} href={`#/${target}`} aria-current={active === target ? 'page' : undefined}>
            <Icon size={18} aria-hidden /> {label}
          </a>
        ))}
      </nav>
      <SoundToggle />
    </header>
  );
}

function Toast() {
  const toast = useGameStore(s => s.toast);
  useEffect(() => {
    if (!toast) return undefined;
    const id = setTimeout(() => useGameStore.setState({ toast: null }), 5000);
    return () => clearTimeout(id);
  }, [toast]);
  return (
    <div className="toast-area" role="status">
      {toast && <div key={toast.id} className={`toast toast-${toast.tone}`}>{toast.text}</div>}
    </div>
  );
}

export default function App() {
  const { page, param } = useRoute();
  const stage = useGameStore(s => s.stage);
  const resuming = useGameStore(s => s.resuming);
  const known = useGameStore(s => !!(s.user || s.guestName));

  let content;
  if (stage) {
    const Stage = STAGES[stage];
    content = <Stage />;
  } else if (resuming) {
    content = (
      <main className="center-page">
        <div className="spinner" />
        <h1 className="h2">Recuperando tu partida…</h1>
        <button className="btn btn-quiet" onClick={actions.leave}>Volver al inicio</button>
      </main>
    );
  } else {
    const name = PAGES[page] ? page : known ? 'jugar' : 'entrar';
    const Page = PAGES[name];
    content = (
      <>
        <NavBar page={name} />
        <Page key={name} code={param} />
      </>
    );
  }

  return (
    <>
      <MagicBackground symbols={!stage || stage === 'waiting' || stage === 'over'} />
      {stage && resuming && (
        <div className="conn-banner" role="alert">Conexión perdida. Volviendo a tu partida…</div>
      )}
      {content}
      <Toast />
    </>
  );
}
