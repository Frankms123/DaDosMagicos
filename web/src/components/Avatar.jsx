import { Bot } from 'lucide-react';

const COLORS = ['#7C3AED', '#B45309', '#047857', '#DC2626', '#2563EB', '#DB2777'];

export const colorFor = name => COLORS[[...(name ?? '')].reduce((sum, c) => sum + c.charCodeAt(0), 0) % COLORS.length];

export default function Avatar({ name, index, isBot, size = 40, off }) {
  const background = off ? undefined : index == null ? colorFor(name) : COLORS[index % COLORS.length];
  return (
    <span className="avatar" style={{ width: size, height: size, fontSize: size * 0.42, background }} aria-hidden>
      {isBot ? <Bot size={size * 0.55} /> : name?.[0]?.toUpperCase() ?? '?'}
    </span>
  );
}
