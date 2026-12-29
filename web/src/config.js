/**
 * Mismo backend que la app móvil (DadoTriple/src/config.js).
 * Para apuntar a otro servidor, define VITE_API_BASE en web/.env.local.
 */
const API_BASE = (import.meta.env.VITE_API_BASE || 'https://dadosmagicos.duckdns.org').replace(/\/+$/, '');

export const API_URL = `${API_BASE}/api`;
export const WS_URL = API_BASE.replace(/^http/, 'ws');
