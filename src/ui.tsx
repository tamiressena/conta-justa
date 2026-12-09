import { ReactNode, useEffect } from 'react';
import { ArrowLeft, Info } from './icons';

export function Nav({ title, onBack }: { title?: string; onBack?: () => void }) {
  return (
    <div className="nav">
      {onBack ? (
        <button className="icon-btn" onClick={onBack} aria-label="Voltar">
          <ArrowLeft size={24} />
        </button>
      ) : (
        <span className="nav-spacer" />
      )}
      <div className="title h-nav">{title}</div>
      <span className="nav-spacer" />
    </div>
  );
}

export function Switch({ on, onChange, label }: { on: boolean; onChange: (v: boolean) => void; label: string }) {
  return (
    <button role="switch" aria-checked={on} aria-label={label} className={`switch ${on ? 'on' : ''}`} onClick={() => onChange(!on)} />
  );
}

export function Modal({ onClose, children, label }: { onClose: () => void; children: ReactNode; label: string }) {
  useEffect(() => {
    const k = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', k);
    return () => window.removeEventListener('keydown', k);
  }, [onClose]);
  return (
    <div className="overlay" onClick={onClose}>
      <div className="modal" role="dialog" aria-modal="true" aria-label={label} onClick={(e) => e.stopPropagation()}>
        <div className="handle" />
        {children}
      </div>
    </div>
  );
}

export function DemoBanner({ children }: { children: ReactNode }) {
  return (
    <div className="demo-banner">
      <Info size={16} color="var(--icon-action)" style={{ marginTop: 0 }} />
      <div>{children}</div>
    </div>
  );
}
