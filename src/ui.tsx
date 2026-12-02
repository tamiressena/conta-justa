import { ReactNode, useEffect } from 'react';
import { ArrowLeft, Check, Info } from './icons';

export function Nav({ title, onBack }: { title?: string; onBack?: () => void }) {
  return (
    <div className="nav">
      {onBack ? (
        <button className="icon-btn" onClick={onBack} aria-label="Voltar">
          <ArrowLeft size={26} />
        </button>
      ) : (
        <span className="nav-spacer" />
      )}
      <div className="title h-nav">{title}</div>
      <span className="nav-spacer" />
    </div>
  );
}

export function DotCheck({ tone = 'green' }: { tone?: 'green' | 'indigo' }) {
  return (
    <span className={`dot-check ${tone === 'indigo' ? 'indigo' : ''}`}>
      <Check size={14} color="#fff" stroke={2.6} />
    </span>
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
      <Info size={18} color="#3f37d9" style={{ marginTop: 1 }} />
      <div>{children}</div>
    </div>
  );
}

export function Ring({ pct, color, children, caption }: { pct: number; color: string; children: ReactNode; caption: ReactNode }) {
  const r = 31;
  const c = 2 * Math.PI * r;
  const p = Math.max(0, Math.min(1, pct));
  return (
    <div className="ring">
      <div className="wrap">
        <svg width="70" height="70" viewBox="0 0 70 70" aria-hidden="true">
          <circle cx="35" cy="35" r={r} fill="none" stroke="#e6e7ee" strokeWidth="6" />
          <circle
            cx="35" cy="35" r={r} fill="none" stroke={color} strokeWidth="6" strokeLinecap="round"
            strokeDasharray={`${c * p} ${c}`} transform="rotate(-90 35 35)"
            style={{ transition: 'stroke-dasharray 0.8s cubic-bezier(0.2,0.8,0.2,1)' }}
          />
        </svg>
        <b>{children}</b>
      </div>
      <div className="cap">{caption}</div>
    </div>
  );
}
