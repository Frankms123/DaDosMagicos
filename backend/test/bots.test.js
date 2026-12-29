/**
 * Pruebas de las máquinas (bots). No necesitan servidor ni MongoDB:
 *   npm test
 */
const test = require('node:test');
const assert = require('node:assert');
const { EventEmitter } = require('node:events');

// Acelerar las esperas del servidor (turnos, resultados, etc.)
const realSetTimeout = global.setTimeout;
global.setTimeout = (fn, ms, ...args) => realSetTimeout(fn, ms / 200, ...args);
const sleep = (ms) => new Promise(r => realSetTimeout(r, ms));

// Sustituir la base de datos
const saved = [];
const stats = [];
function stub(path, exports) {
  const id = require.resolve(path);
  require.cache[id] = { id, filename: id, loaded: true, exports };
}
stub('../src/db/repository', { persistGameResult: async (room) => { saved.push(room.id); } });
stub('../src/db/playerRepository', { updatePlayerStats: async (name) => { stats.push(name); } });

const { handleConnection } = require('../src/websocket/handler');

class FakeClient extends EventEmitter {
  constructor() {
    super();
    this.OPEN = 1;
    this.readyState = 1;
    this.log = [];
    this.auto = false;
    handleConnection(this);
  }
  send(raw) {
    const msg = JSON.parse(raw);
    this.log.push(msg);
    if (msg.payload.playerId && ['room_created', 'room_joined'].includes(msg.type)) this.id = msg.payload.playerId;
    if (msg.payload.state) this.state = msg.payload.state;
    if (this.auto) setImmediate(() => this.play(msg));
  }
  emitMsg(type, payload = {}) { this.emit('message', JSON.stringify({ type, payload })); }
  last(type) { return this.log.filter(m => m.type === type).at(-1)?.payload; }
  close() { this.readyState = 3; this.emit('close'); }
  // Juega sola la parte del humano
  play({ type, payload }) {
    if (type === 'round_started' && payload.isFirstRoundOfLaunch) this.emitMsg('roll_dice');
    if (type === 'phase_changed' && payload.phase === 'predicting') this.emitMsg('make_prediction', { prediction: 'mid' });
    if (type === 'turn_started' && payload.playerId === this.id) {
      const me = payload.state.players.find(p => p.id === this.id);
      const free = me.allDice.map((_, i) => i).filter(i => !me.usedDiceIndices.includes(i));
      this.emitMsg('select_dice', { diceIndices: free.slice(0, 3) });
    }
  }
  async until(type, ms = 8000) {
    for (let t = 0; t < ms; t += 5) {
      if (this.last(type)) return this.last(type);
      await sleep(5);
    }
    throw new Error(`Timeout esperando ${type}`);
  }
}

function hostRoom(bots, maxPlayers = 4) {
  const host = new FakeClient();
  host.emitMsg('create_room', { playerName: 'Ana', maxPlayers });
  for (let i = 0; i < bots; i++) host.emitMsg('add_bot');
  return host;
}

test('el host agrega y quita máquinas hasta llenar la sala', () => {
  const host = hostRoom(3);
  assert.deepEqual(host.state.players.map(p => p.name), ['Ana', 'Máquina 1', 'Máquina 2', 'Máquina 3']);
  assert.deepEqual(host.state.players.map(p => p.isBot), [false, true, true, true]);

  host.emitMsg('add_bot');
  assert.equal(host.last('error').message, 'Sala llena');

  host.emitMsg('remove_bot', { botId: host.state.players[1].id });
  assert.deepEqual(host.state.players.map(p => p.name), ['Ana', 'Máquina 2', 'Máquina 3']);

  host.emitMsg('add_bot');
  assert.equal(host.state.players.at(-1).name, 'Máquina 1');

  host.emitMsg('remove_bot', { botId: host.id });
  assert.equal(host.last('error').message, 'Máquina no encontrada');
  host.close();
});

test('un invitado no puede agregar ni quitar máquinas', () => {
  const host = hostRoom(1);
  const guest = new FakeClient();
  guest.emitMsg('join_room', { roomCode: host.state.code, playerName: 'Beto' });
  guest.emitMsg('add_bot');
  assert.match(guest.last('error').message, /Solo el host/);
  guest.emitMsg('remove_bot', { botId: guest.state.players[1].id });
  assert.equal(host.state.players.length, 3);
  guest.close(); host.close();
});

test('partida completa contra 3 máquinas; no suma al ranking', async () => {
  stats.length = 0;
  const host = hostRoom(3);
  host.auto = true;
  host.emitMsg('start_game');
  const over = await host.until('game_over');

  assert.equal(over.roundLogs.length, 9);
  for (const round of over.roundLogs) {
    assert.equal(round.players.length, 4);
    for (const p of round.players) assert.equal(p.presentedDice.length, 3);
  }
  assert.ok(over.roundLogs[2].players.every(p => p.prediction));
  assert.equal(host.last('error'), undefined);
  assert.equal(host.last('auto_selected'), undefined);
  await sleep(20);
  assert.ok(saved.includes(host.state.id));
  assert.deepEqual(stats, []);
  host.close();
});

test('con 2 humanos solo los humanos suman al ranking', async () => {
  stats.length = 0;
  const host = hostRoom(1);
  const guest = new FakeClient();
  guest.emitMsg('join_room', { roomCode: host.state.code, playerName: 'Beto' });
  host.auto = guest.auto = true;
  host.emitMsg('start_game');
  await host.until('game_over');
  await sleep(20);
  assert.deepEqual([...stats].sort(), ['Ana', 'Beto']);
  guest.close(); host.close();
});

for (const type of ['round_started', 'phase_changed', 'turn_started', 'dice_selected', 'round_ended']) {
  test(`el único humano se cae tras ${type}, vuelve y la partida termina`, async () => {
    const host = hostRoom(3);
    host.auto = true;
    host.emitMsg('start_game');
    await host.until(type);
    host.close();
    await sleep(120); // incluye el paso a la siguiente ronda sin humanos

    const back = new FakeClient();
    back.id = host.id;
    back.auto = true;
    back.emitMsg('reconnect', { playerId: host.id, roomCode: host.state.code });
    const { state } = back.last('reconnected');
    // Retomar lo que tocaba en la fase actual
    if (state.roundPhase === 'rolling') back.emitMsg('roll_dice');
    if (state.roundPhase === 'predicting') back.emitMsg('make_prediction', { prediction: 'low' });
    const over = await back.until('game_over');
    assert.equal(over.roundLogs.length, 9);
    back.close();
  });
}
