import { useId } from 'react';

export default function Field({ label, icon: Icon, onChange, className = '', ...props }) {
  const id = useId();
  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      <div className={`field-box ${className}`}>
        {Icon && <Icon size={18} aria-hidden />}
        <input id={id} onChange={e => onChange(e.target.value)} {...props} />
      </div>
    </div>
  );
}
