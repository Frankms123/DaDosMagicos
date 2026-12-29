/** Reglas que la interfaz necesita conocer. La autoridad siempre es backend/src/game/gameEngine.js. */

export const VALUES = [1, 2, 3, 4, 5, 6];
export const VISIBLE_DICE = 9; // los índices 9 (azul) y 10 (rojo) son los ocultos
export const HIDDEN_DICE = [
  { index: 9, name: 'Azul', tone: 'blue' },
  { index: 10, name: 'Rojo', tone: 'red' },
];

export const PREDICTIONS = {
  high: { label: 'Más de 10', tag: 'Alta', bonus: 'Duplica tus puntos', tone: 'red' },
  mid: { label: '7 a 10', tag: 'Media', bonus: 'Duplica tus puntos', tone: 'gold' },
  low: { label: '1 a 6', tag: 'Baja', bonus: 'Duplica tus puntos', tone: 'blue' },
  zero: { label: 'Exactamente 0', tag: 'Cero', bonus: '+40 puntos fijos', tone: 'silver' },
};

export const launchOf = round => Math.max(1, Math.ceil(round / 3));
export const roundInLaunch = round => (round > 0 ? ((round - 1) % 3) + 1 : 0);

/** Nombre de la mano, igual que evaluateHand en el servidor. */
export function handName(dice) {
  const [a, b, c] = [...dice].sort((x, y) => x - y);
  if (a === b && b === c) return `Trío de ${a}`;
  if (b === a + 1 && c === b + 1) return `Escalera ${a}-${b}-${c}`;
  if (a === b || b === c) return `Par de ${b}`;
  return `Nada (${a}-${b}-${c})`;
}

/** Clase de color de una mano. */
export function handTone(name = '') {
  if (name?.startsWith('Trío')) return 'violet';
  if (name?.startsWith('Escalera')) return 'green';
  if (name?.startsWith('Par')) return 'blue';
  return 'muted';
}

export const byTotal = players => [...players].sort((a, b) => (b.totalPoints ?? 0) - (a.totalPoints ?? 0));
