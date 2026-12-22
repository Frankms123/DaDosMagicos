/**
 * Central configuration for the app.
 * Configured to ALWAYS use the DigitalOcean backend.
 */

const API_BASE = 'https://dadosmagicos.duckdns.org';

export const CONFIG = {
  API_URL: `${API_BASE}/api`,
  WS_URL: API_BASE.replace('https', 'wss'),
};
