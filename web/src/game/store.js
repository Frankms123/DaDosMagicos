/**
 * Estado global. `room` es siempre el último estado que envió el servidor;
 * todo lo que se puede derivar de él (fase, turno, dados) se deriva, no se copia.
 */
import { create } from 'zustand';
import { local } from '../lib/storage';

const EMPTY_GAME = {
  /** null (menú) | waiting | game | results | over | spectator */
  stage: null,
  playerId: null,
  room: null,
  selected: [],          // índices de los dados elegidos
  presenting: false,     // se envió la mano y falta la confirmación
  predicting: false,     // se envió la predicción y falta la confirmación
  startsAt: null,        // fin de la cuenta atrás inicial
  turnEndsAt: null,
  resultsEndAt: null,
  snapshot: null,        // resultado de la última ronda
  gameOver: null,
  resuming: false,       // recuperando la partida tras una caída o recarga
};

const useGameStore = create(set => ({
  user: local.get('dt.user'),          // { name, email } con cuenta
  guestName: local.get('dt.guest') ?? '',
  seenManual: local.get('dt.manual') ?? false,
  muted: local.get('dt.muted') ?? false,

  online: false,
  busy: false,           // creando o entrando a una sala
  toast: null,           // { text, tone, id }

  ...EMPTY_GAME,

  setUser: user => { local.set('dt.user', user); set({ user }); },
  setGuestName: guestName => { local.set('dt.guest', guestName); set({ guestName }); },
  markManualSeen: () => { local.set('dt.manual', true); set({ seenManual: true }); },
  toggleMuted: () => set(s => { local.set('dt.muted', !s.muted); return { muted: !s.muted }; }),
  notify: (text, tone = 'info') => set({ toast: { text, tone, id: Date.now() } }),
  resetGame: () => set(EMPTY_GAME),

  toggleDie: index => set(s => {
    if (s.selected.includes(index)) return { selected: s.selected.filter(i => i !== index) };
    if (s.selected.length >= 3) return s;
    return { selected: [...s.selected, index] };
  }),
}));

// ─── Derivados ────────────────────────────────────────────────────────────────

/** waiting | rolling | predicting | selecting | scoring | finished */
export function phaseOf(room) {
  if (!room || room.status === 'waiting') return 'waiting';
  if (room.status === 'finished') return 'finished';
  return room.roundPhase;
}

export const meIn = s => s.room?.players.find(p => p.id === s.playerId) ?? null;
/** El anfitrión es el primer jugador de la sala, igual que en el servidor. */
export const isHost = s => !!s.playerId && s.room?.players[0]?.id === s.playerId;
export const turnPlayerId = room => (phaseOf(room) === 'selecting' ? room.currentTurnPlayerId : null);
export const playerNameOf = s => s.user?.name ?? s.guestName.trim();

export default useGameStore;
