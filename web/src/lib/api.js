import { API_URL } from '../config';

async function request(path, { body, fallback }) {
  let response;
  try {
    response = await fetch(`${API_URL}${path}`, body && {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });
  } catch {
    throw new Error('No se pudo conectar con el servidor. Revisa tu conexión.');
  }
  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw Object.assign(new Error(data.error || fallback), { status: response.status });
  }
  return data;
}

export const api = {
  login: (email, password) =>
    request('/auth/login', { body: { email, password }, fallback: 'Error al iniciar sesión' }),
  register: (name, email, password) =>
    request('/auth/register', { body: { name, email, password }, fallback: 'Error al registrarse' }),
  deleteAccount: (email, password) =>
    request('/auth/delete-account', { body: { email, password }, fallback: 'No se pudo eliminar la cuenta' }),
  playerStats: name =>
    request(`/stats/player/${encodeURIComponent(name)}`, { fallback: 'No se pudo cargar el perfil' }),
  ranking: (period, name) =>
    request(`/stats/ranking/${period}?name=${encodeURIComponent(name || '')}`, { fallback: 'No se pudo cargar el ranking' }),
};
