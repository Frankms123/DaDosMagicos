import { beforeEach, describe, expect, it, vi } from 'vitest';
import { createRequire } from 'node:module';
import { handName } from './rules';
import { isPasswordValid } from '../lib/passwordRules';

const { evaluateHand } = createRequire(import.meta.url)('../../../backend/src/game/gameEngine.js');

describe('reglas compartidas con el servidor', () => {
  it('nombra las 216 manos igual que el servidor', () => {
    for (let a = 1; a <= 6; a++) for (let b = 1; b <= 6; b++) for (let c = 1; c <= 6; c++) {
      expect(handName([a, b, c])).toBe(evaluateHand([a, b, c]).name);
    }
  });

  it('valida las contraseñas igual que el servidor', () => {
    const server = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]{8,}$/;
    for (const s of ['', 'Abcdef1!', 'abcdef1!', 'ABCDEF1!', 'Abcdefg!', 'Abcdefg1', 'Abc1!', 'Abcdef1!#', 'Abcdef 1!', 'Señal123!']) {
      expect([s, isPasswordValid(s)]).toEqual([s, server.test(s)]);
    }
  });
});

describe('recuperar la partida', () => {
  let sockets, store, controller, storage;

  const latest = () => sockets.at(-1);
  const receive = (type, payload) => latest().onmessage({ data: JSON.stringify({ type, payload }) });
  const room = extra => ({ code: 'ABCD', status: 'playing', roundPhase: 'selecting', currentRound: 2, spectators: [], players: [{ id: 'p1', name: 'Ana', totalPoints: 6 }, { id: 'p2', name: 'Luis', totalPoints: 9 }], ...extra });

  class FakeWebSocket {
    static OPEN = 1;
    readyState = 0;
    sent = [];
    constructor() { sockets.push(this); }
    open() { this.readyState = 1; this.onopen(); }
    send(data) { this.sent.push(JSON.parse(data)); }
    close() { this.readyState = 3; }
    drop() { this.readyState = 3; this.onclose({}); }
  }

  const load = async () => {
    vi.resetModules();
    store = (await import('./store')).default;
    controller = await import('./controller');
    controller.startController();
  };

  beforeEach(async () => {
    vi.useFakeTimers();
    sockets = [];
    storage = new Map();
    const fakeStorage = { getItem: k => storage.get(k) ?? null, setItem: (k, v) => storage.set(k, v), removeItem: k => storage.delete(k) };
    vi.stubGlobal('window', { sessionStorage: fakeStorage, localStorage: fakeStorage, addEventListener() {} });
    vi.stubGlobal('WebSocket', FakeWebSocket);
    await load();
    latest().open();
    receive('room_joined', { playerId: 'p1', roomCode: 'ABCD', state: room({ status: 'waiting', currentRound: 0 }) });
  });

  it('avisa que está listo al entrar a la sala', () => {
    expect(latest().sent.map(m => m.type)).toEqual(['player_ready']);
    expect(store.getState().stage).toBe('waiting');
  });

  it('se reconecta sola si se cae la conexión', () => {
    latest().drop();
    expect(store.getState().resuming).toBe(true);
    vi.advanceTimersByTime(1000);
    latest().open();
    expect(latest().sent).toEqual([{ type: 'reconnect', payload: { playerId: 'p1', roomCode: 'ABCD' } }]);
    receive('reconnected', { playerId: 'p1', state: room() });
    expect(store.getState()).toMatchObject({ resuming: false, stage: 'game' });
  });

  it('tras recargar insiste mientras el servidor no libere la conexión anterior', async () => {
    await load();
    latest().open();
    receive('error', { message: 'Ya está conectado' });
    expect(store.getState().resuming).toBe(true);
    vi.advanceTimersByTime(2000);
    expect(latest().sent.map(m => m.type)).toEqual(['reconnect', 'reconnect']);
  });

  it('vuelve al menú si la sala ya no existe', async () => {
    await load();
    latest().open();
    receive('error', { message: 'Sala no encontrada' });
    expect(store.getState()).toMatchObject({ resuming: false, stage: null });
    expect(storage.has('dt.session')).toBe(false);
  });

  it('al volver a una partida terminada muestra al ganador', async () => {
    await load();
    latest().open();
    receive('reconnected', { playerId: 'p1', state: room({ status: 'finished', roundPhase: 'scoring' }) });
    expect(store.getState().stage).toBe('over');
    expect(store.getState().gameOver.winner.name).toBe('Luis');
  });

  it('salir cierra la conexión y no intenta volver', () => {
    const before = latest();
    controller.actions.leave();
    expect(before.readyState).toBe(3);
    latest().open();
    expect(latest().sent).toEqual([]);
    expect(store.getState()).toMatchObject({ stage: null, resuming: false });
  });
});
