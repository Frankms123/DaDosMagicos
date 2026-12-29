import { playSound } from '../lib/sound';

/** Botón con el sonido de clic. variant: primary | gold | green | danger | quiet */
export default function Button({ variant = 'primary', className = '', sound = 'click', onClick, busy, disabled, children, ...props }) {
  return (
    <button
      type="button"
      className={`btn btn-${variant} ${className}`}
      disabled={disabled || busy}
      onClick={event => { if (sound) playSound(sound, 0.5); onClick?.(event); }}
      {...props}
    >
      {busy ? <span className="spinner spinner-sm" aria-label="Cargando" /> : children}
    </button>
  );
}
