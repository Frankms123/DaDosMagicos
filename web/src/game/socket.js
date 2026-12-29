/**
 * Cliente WebSocket. Se mantiene conectado siempre: si se cae, reintenta
 * con espera creciente. Recuperar la partida es tarea de controller.js.
 */
import { WS_URL } from '../config';

const RETRY_MIN_MS = 1000;
const RETRY_MAX_MS = 8000;

class Socket {
  ws = null;
  listeners = new Map();
  retryTimer = null;
  retryMs = RETRY_MIN_MS;

  get isOpen() { return this.ws?.readyState === WebSocket.OPEN; }

  connect() {
    if (this.ws && this.ws.readyState <= WebSocket.OPEN) return;
    clearTimeout(this.retryTimer);

    const ws = new WebSocket(WS_URL);
    this.ws = ws;
    // Los eventos de un socket ya reemplazado se ignoran
    const current = fn => event => { if (this.ws === ws) fn(event); };

    ws.onopen = current(() => { this.retryMs = RETRY_MIN_MS; this.emit('__open'); });
    ws.onmessage = current(({ data }) => {
      let msg;
      try { msg = JSON.parse(data); } catch { return; }
      this.emit(msg.type, msg.payload);
    });
    ws.onclose = current(() => {
      this.ws = null;
      this.emit('__closed');
      this.retryTimer = setTimeout(() => this.connect(), this.retryMs);
      this.retryMs = Math.min(this.retryMs * 2, RETRY_MAX_MS);
    });
  }

  /** Abre una conexión nueva. Es la única forma de salir de una sala: el servidor no tiene evento "salir". */
  restart() {
    const old = this.ws;
    this.ws = null;
    old?.close();
    this.emit('__closed');
    this.connect();
  }

  send(type, payload = {}) {
    if (!this.isOpen) return false;
    this.ws.send(JSON.stringify({ type, payload }));
    return true;
  }

  on(type, fn) {
    if (!this.listeners.has(type)) this.listeners.set(type, new Set());
    this.listeners.get(type).add(fn);
    return () => this.listeners.get(type).delete(fn);
  }

  once(type, fn) {
    const off = this.on(type, payload => { off(); fn(payload); });
    return off;
  }

  emit(type, payload) {
    for (const fn of [...(this.listeners.get(type) ?? [])]) {
      try { fn(payload); } catch (e) { console.error(`[socket] ${type}`, e); }
    }
  }
}

export default new Socket();
