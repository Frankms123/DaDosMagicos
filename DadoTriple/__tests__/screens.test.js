import React from 'react';
import { Text } from 'react-native';
import renderer, { act } from 'react-test-renderer';
import { it, expect, jest, beforeEach, afterEach } from '@jest/globals';

jest.mock('lucide-react-native', () => new Proxy({ __esModule: true }, {
  get: (t, k) => (k in t ? t[k] : () => null),
}));
jest.mock('react-native-safe-area-context', () => ({ SafeAreaView: 'SafeAreaView' }));
jest.mock('../src/components/MagicBackground', () => () => null);
jest.mock('../src/services/soundService', () => ({ playSound: jest.fn() }));
jest.mock('../src/services/apiService', () => ({ authApi: { register: jest.fn(), login: jest.fn() } }));
jest.mock('../src/services/socketService', () => ({
  __esModule: true,
  default: { on: jest.fn(() => () => {}), playerReady: jest.fn(), addBot: jest.fn(), removeBot: jest.fn() },
}));

import AuthScreen from '../src/screens/AuthScreen';
import WaitingRoomScreen from '../src/screens/WaitingRoomScreen';
import { authApi } from '../src/services/apiService';
import socketService from '../src/services/socketService';
import useGameStore from '../src/store/useGameStore';
import { isPasswordValid } from '../src/utils/passwordRules';

let tree;
beforeEach(() => jest.useFakeTimers());
afterEach(() => { act(() => tree?.unmount()); tree = null; jest.useRealTimers(); });

const render = el => act(() => { tree = renderer.create(el); });
const texts = () => tree.root.findAllByType(Text).map(t => [t.props.children].flat(9).join(''));
const press = label => {
  let node = tree.root.findAll(n => n.props.accessibilityLabel === label)[0]
    ?? tree.root.findAllByType(Text).find(t => [t.props.children].flat().join('') === label);
  while (!node.props.onPress) node = node.parent;
  return act(async () => { await node.props.onPress(); });
};
const type = (placeholder, value) => act(() => {
  tree.root.findAll(n => n.props.placeholder === placeholder && n.props.onChangeText)[0].props.onChangeText(value);
});

it('las reglas coinciden con la validación del servidor', () => {
  const server = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]{8,}$/;
  const samples = ['', 'Abcdef1!', 'abcdef1!', 'ABCDEF1!', 'Abcdefg!', 'Abcdefg1', 'Abc1!', 'Abcdef1!#', 'Abcdef 1!', 'Señal123!', 'Abcdef1.'];
  for (const s of samples) expect([s, isPasswordValid(s)]).toEqual([s, server.test(s)]);
});

it('muestra los requisitos solo al registrarse y frena contraseñas inválidas', async () => {
  render(<AuthScreen navigation={{ replace: jest.fn(), navigate: jest.fn() }} />);
  expect(texts()).not.toContain('Tu contraseña debe tener:');
  await press('Registrarse');
  expect(texts()).toContain('Tu contraseña debe tener:');

  type('Ej: Alice', 'Ana');
  type('ejemplo@correo.com', 'ana@correo.com');
  type('••••••••', 'abc');
  await press('Crear cuenta');
  expect(texts()).toContain('Revisa los requisitos de la contraseña');
  expect(authApi.register).not.toHaveBeenCalled();

  authApi.register.mockResolvedValue({ user: { name: 'Ana', email: 'ana@correo.com' } });
  type('••••••••', 'Abcdef1!');
  await press('Crear cuenta');
  expect(authApi.register).toHaveBeenCalledWith('Ana', 'ana@correo.com', 'Abcdef1!');
});

const ana = { id: 'a', name: 'Ana', isConnected: true };
const bot = n => ({ id: `b${n}`, name: `Máquina ${n}`, isBot: true, isReady: true, isConnected: true });
const room = (players, isHost) => {
  useGameStore.setState({ players, spectators: [], playerId: 'a', roomState: { maxPlayers: 4 } });
  render(<WaitingRoomScreen navigation={{}} route={{ params: { roomCode: 'ABCD', isHost } }} />);
};

it('el host agrega y quita máquinas', async () => {
  room([ana, bot(1)], true);
  expect(texts()).toContain('Partida de práctica: no suma al ranking');
  await press('Agregar máquina');
  expect(socketService.addBot).toHaveBeenCalledTimes(1);
  await press('Quitar Máquina 1');
  expect(socketService.removeBot).toHaveBeenCalledWith('b1');
});

it('con la sala llena no se pueden agregar más', () => {
  room([ana, bot(1), bot(2), bot(3)], true);
  expect(texts()).not.toContain('Agregar máquina');
  expect(texts()).toContain('Sala completa: ya puedes iniciar');
});

it('un invitado no ve los controles de máquinas', () => {
  room([ana, bot(1)], false);
  expect(texts()).not.toContain('Agregar máquina');
  expect(tree.root.findAll(n => n.props.accessibilityLabel === 'Quitar Máquina 1')).toHaveLength(0);
});
