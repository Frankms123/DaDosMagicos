import { Volume2, VolumeX } from 'lucide-react';
import useGameStore from '../game/store';
import { stopSounds } from '../lib/sound';

export default function SoundToggle() {
  const muted = useGameStore(s => s.muted);
  const toggle = useGameStore(s => s.toggleMuted);
  const Icon = muted ? VolumeX : Volume2;
  return (
    <button
      className="icon-btn" aria-label={muted ? 'Activar sonido' : 'Silenciar'} title={muted ? 'Activar sonido' : 'Silenciar'}
      onClick={() => { toggle(); stopSounds(); }}
    >
      <Icon size={20} />
    </button>
  );
}
