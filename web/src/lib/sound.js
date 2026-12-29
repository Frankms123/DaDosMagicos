import click from '../assets/sounds/click_01.mp3';
import diceRoll from '../assets/sounds/dice_roll.mp3';
import win from '../assets/sounds/win_01.mp3';
import lose from '../assets/sounds/lose_01.mp3';
import useGameStore from '../game/store';

const FILES = { click, diceRoll, win, lose };
const players = {};

export function playSound(name, volume = 1) {
  if (useGameStore.getState().muted) return;
  const audio = (players[name] ??= new Audio(FILES[name]));
  audio.volume = volume;
  audio.currentTime = 0;
  // El navegador puede bloquear el audio hasta el primer clic
  audio.play().catch(() => {});
}

export function stopSounds() {
  Object.values(players).forEach(audio => audio.pause());
}
