/** localStorage/sessionStorage tolerante a navegadores que lo bloquean. */
function wrap(getStorage) {
  return {
    get(key) {
      try { return JSON.parse(getStorage().getItem(key)); } catch { return null; }
    },
    set(key, value) {
      try {
        if (value == null) getStorage().removeItem(key);
        else getStorage().setItem(key, JSON.stringify(value));
      } catch { /* sin almacenamiento: solo se pierde al recargar */ }
    },
  };
}

export const local = wrap(() => window.localStorage);
export const session = wrap(() => window.sessionStorage);
