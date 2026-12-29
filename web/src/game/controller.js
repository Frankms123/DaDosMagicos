/**
 * Une el socket con el estado: traduce cada evento del servidor y expone
 * las acciones que usan las pantallas.
 */
import socket from './socket';
import useGameStore, { playerNameOf } from './store';
import { byTotal } from './rules';
import { session } from '../lib/storage';

const RESULTS_MS = 10_000;           // ROUND_RESULTS_DELAY_MS en el servidor
const RESUME_WINDOW_MS = 3 * 60_000; // RECONNECT_WINDOW_MS en el servidor
const RESUME_RETRY_MS = 2000;
const BUSY_TIMEOUT_MS = 8000;

const { getState: get, setState: set } = useGameStore;

/** Partida en curso de esta pestaña: { role, playerId, roomCode, name }. Sobrevive a una recarga. */
let current = null;
let resumeSince = null;
let resumeTimer = null;
let busyTimer = null;

function saveSession(value) {
  current = value;
  session.set('dt.session', value);
}

function setBusy(busy) {
  clearTimeout(busyTimer);
  set({ busy });
  if (busy) {
    busyTimer = setTimeout(() => {
      set({ busy: false });
      get().notify('El servidor no respondió. Inténtalo de nuevo.', 'error');
    }, BUSY_TIMEOUT_MS);
  }
}

// ─── Recuperar la partida ─────────────────────────────────────────────────────

function tryResume() {
  if (!current || !socket.isOpen) return;
  if (current.role === 'spectator') {
    socket.send('join_room', { roomCode: current.roomCode, playerName: current.name, role: 'spectator' });
  } else {
    socket.send('reconnect', { playerId: current.playerId, roomCode: current.roomCode });
  }
}

function startResuming() {
  resumeSince ??= Date.now();
  set({ resuming: true });
}

function stopResuming() {
  clearTimeout(resumeTimer);
  resumeSince = null;
  set({ resuming: false });
}

function handleResumeError(message) {
  // El servidor aún no notó que la conexión anterior se cerró: hay que insistir
  if (message === 'Ya está conectado' && Date.now() - resumeSince < RESUME_WINDOW_MS) {
    clearTimeout(resumeTimer);
    resumeTimer = setTimeout(tryResume, RESUME_RETRY_MS);
    return;
  }
  stopResuming();
  saveSession(null);
  get().resetGame();
  get().notify('Esa partida ya no está disponible.', 'error');
}

// ─── Eventos del servidor ─────────────────────────────────────────────────────

const applyState = ({ state }) => set({ room: state });

function enterRoom({ playerId, roomCode, state }) {
  setBusy(false);
  saveSession({ role: 'player', playerId, roomCode, name: playerNameOf(get()) });
  get().resetGame();
  set({ stage: 'waiting', playerId, room: state });
  socket.send('player_ready');
}

/** Para quien vuelve cuando la partida ya terminó y no recibió `game_over`. */
function gameOverFromState(state) {
  const [winner] = byTotal(state.players);
  return { winner, state };
}

const HANDLERS = {
  __open: () => { set({ online: true }); tryResume(); },
  __closed: () => {
    set({ online: false });
    if (current) startResuming();
  },

  room_created: enterRoom,
  room_joined: enterRoom,

  spectator_joined: ({ state }) => {
    setBusy(false);
    stopResuming();
    saveSession({ role: 'spectator', roomCode: state.code, name: current?.name ?? playerNameOf(get()) });
    set({ stage: 'spectator', room: state });
  },

  reconnected: ({ playerId, state }) => {
    stopResuming();
    const { stage, gameOver } = get();
    const base = { playerId, room: state, selected: [], presenting: false, predicting: false, turnEndsAt: null };
    if (state.status === 'waiting') set({ ...base, stage: 'waiting', startsAt: null });
    else if (state.status === 'finished') set({ ...base, stage: 'over', gameOver: gameOver ?? gameOverFromState(state) });
    else if (state.roundPhase === 'scoring' && stage === 'results') set(base);
    else set({ ...base, stage: 'game' });
    if (state.status === 'waiting') socket.send('player_ready');
  },

  player_joined: applyState,
  player_left: applyState,
  player_ready: applyState,
  spectator_entered: applyState,
  spectator_left: applyState,
  player_disconnected: applyState,
  player_reconnected: applyState,

  game_starting: ({ state, countdownMs }) => set({ room: state, startsAt: Date.now() + (countdownMs ?? 3600) }),

  round_started: ({ state }) => set(s => ({
    room: state,
    stage: s.stage === 'spectator' ? 'spectator' : 'game',
    startsAt: null, turnEndsAt: null, resultsEndAt: null,
    snapshot: null, selected: [], presenting: false, predicting: false,
  })),

  dice_rolled: applyState,
  prediction_made: applyState,
  phase_changed: ({ state }) => set({ room: state, turnEndsAt: null, selected: [], presenting: false, predicting: false }),
  turn_started: ({ state, timeoutMs }) => set({ room: state, turnEndsAt: Date.now() + timeoutMs }),
  dice_selected: ({ state, selectedPlayerId }) => set(s => ({
    room: state, turnEndsAt: null,
    ...(selectedPlayerId === s.playerId && { selected: [], presenting: false }),
  })),
  auto_selected: ({ state, playerId, hand }) => {
    const mine = playerId === get().playerId;
    set({ room: state, turnEndsAt: null, ...(mine && { selected: [], presenting: false }) });
    if (mine) get().notify(`Se presentó automáticamente tu mejor mano: ${hand}.`);
  },

  round_ended: ({ state, snapshot }) => set(s => ({
    room: state, snapshot, turnEndsAt: null, selected: [], presenting: false,
    resultsEndAt: Date.now() + RESULTS_MS,
    stage: s.stage === 'spectator' ? 'spectator' : 'results',
  })),

  // Llega justo después del último round_ended: los resultados se quedan en
  // pantalla y desde ahí se pasa al podio (showPodium).
  game_over: payload => set({ room: payload.state, gameOver: payload }),

  error: ({ message }) => {
    if (get().resuming) return handleResumeError(message);
    setBusy(false);
    set({ presenting: false, predicting: false, startsAt: null });
    get().notify(message, 'error');
  },
};

export function startController() {
  for (const [type, handler] of Object.entries(HANDLERS)) socket.on(type, handler);

  current = session.get('dt.session');
  if (current) startResuming();

  window.addEventListener('online', () => socket.connect());
  window.addEventListener('beforeunload', event => {
    if (['game', 'results'].includes(get().stage)) event.preventDefault();
  });
  socket.connect();
}

// ─── Acciones ─────────────────────────────────────────────────────────────────

function enter(type, payload) {
  setBusy(true);
  if (!socket.send(type, payload)) {
    setBusy(false);
    get().notify('Sin conexión con el servidor.', 'error');
  }
}

function act(type, payload) {
  const sent = socket.send(type, payload);
  if (!sent) get().notify('Sin conexión. Reconectando…', 'error');
  return sent;
}

export const actions = {
  createRoom: name => enter('create_room', { playerName: name, maxPlayers: 4 }),
  joinRoom: (roomCode, name) => enter('join_room', { roomCode, playerName: name }),
  watchRoom: (roomCode, name) => enter('join_room', { roomCode, playerName: name, role: 'spectator' }),

  startGame: () => act('start_game'),
  addBot: () => act('add_bot'),
  removeBot: botId => act('remove_bot', { botId }),

  roll: () => act('roll_dice'),
  predict: prediction => { if (act('make_prediction', { prediction })) set({ predicting: true }); },
  present: diceIndices => { if (act('select_dice', { diceIndices })) set({ presenting: true }); },

  showPodium: () => set({ stage: 'over', resultsEndAt: null }),

  leave: () => {
    stopResuming();
    saveSession(null);
    get().resetGame();
    socket.restart();
  },

  /** Igual que en la app: la revancha abre una sala nueva. */
  rematch: () => {
    const name = current?.name || playerNameOf(get()) || 'Jugador';
    actions.leave();
    setBusy(true);
    socket.once('__open', () => enter('create_room', { playerName: name, maxPlayers: 4 }));
  },
};
