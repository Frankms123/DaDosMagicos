import { useEffect, useState } from 'react';

const remaining = deadline => (deadline ? Math.max(0, Math.ceil((deadline - Date.now()) / 1000)) : null);

/** Segundos que faltan para `deadline` (timestamp en ms), o null si no hay. */
export function useSecondsLeft(deadline) {
  const [, tick] = useState(0);
  useEffect(() => {
    if (!deadline) return undefined;
    const id = setInterval(() => {
      tick(n => n + 1);
      if (Date.now() >= deadline) clearInterval(id);
    }, 250);
    return () => clearInterval(id);
  }, [deadline]);
  return remaining(deadline);
}

/** Ruta en el hash: funciona en cualquier hosting estático sin configurar nada. */
const readRoute = () => {
  const [page = '', param = ''] = window.location.hash.replace(/^#\/?/, '').split('/');
  return { page, param };
};

export function useRoute() {
  const [route, setRoute] = useState(readRoute);
  useEffect(() => {
    const update = () => { setRoute(readRoute()); window.scrollTo(0, 0); };
    window.addEventListener('hashchange', update);
    return () => window.removeEventListener('hashchange', update);
  }, []);
  return route;
}

export const go = page => { window.location.hash = `/${page}`; };
