// Jornada de leitura: envio da imagem → processamento pela IA → concluída | falha | imagem ilegível.
// (Não desenhada no Figma; segue o visual escuro da tela de captura.)
import { useEffect, useState } from 'react';
import { AlertFilled, Check, ImageIcon, Pencil, Refresh, X } from '../icons';
import { money } from '../logic';
import type { FailKind } from '../reader';
import { Ambient, ReceiptPreview } from './Capture';

export type ReadPhase =
  | { kind: 'enviando' }
  | { kind: 'processando' }
  | { kind: 'concluido'; items: number; total: number; simulated: boolean }
  | { kind: 'falha'; fail: FailKind; message: string }
  | { kind: 'ilegivel'; reason: 'ilegivel' | 'nao_e_nota'; message: string };

type Props = {
  phase: ReadPhase;
  photo?: string;
  simulated: boolean;
  onCancel: () => void;
  onContinue: () => void;
  onRetry: () => void;
  onRetake: () => void;
  onManual: () => void;
};

const STEPS = ['Enviando imagem', 'Lendo itens e valores', 'Leitura concluída'];

function Steps({ active, error }: { active: number; error?: boolean }) {
  return (
    <ol className="steps" aria-label="Etapas da leitura">
      {STEPS.map((label, i) => {
        const state = i < active ? 'done' : i === active ? (error ? 'error' : 'now') : 'next';
        return (
          <li key={label} className={`step ${state}`} aria-current={state === 'now' ? 'step' : undefined}>
            <span className="bullet">
              {state === 'done' && <Check size={12} color="#fff" stroke={3} />}
              {state === 'error' && <X size={12} color="#fff" stroke={3} />}
              {state === 'now' && <span className="spin" />}
            </span>
            {label}
          </li>
        );
      })}
    </ol>
  );
}

export function Reading(p: Props) {
  const { phase } = p;
  // Progresso visual: o envio vai até ~35%; a leitura avança devagar até ~92% enquanto a IA responde.
  const [pct, setPct] = useState(0.06);
  useEffect(() => {
    if (phase.kind === 'enviando') {
      setPct(0.06);
      const t = setInterval(() => setPct((v) => Math.min(0.35, v + 0.03)), 120);
      return () => clearInterval(t);
    }
    if (phase.kind === 'processando') {
      setPct((v) => Math.max(v, 0.38));
      const t = setInterval(() => setPct((v) => v + (0.92 - v) * 0.035), 160);
      return () => clearInterval(t);
    }
    if (phase.kind === 'concluido') setPct(1);
  }, [phase.kind]);

  const busy = phase.kind === 'enviando' || phase.kind === 'processando';
  const activeStep = phase.kind === 'enviando' ? 0 : phase.kind === 'processando' ? 1 : phase.kind === 'concluido' ? 3 : 1;

  return (
    <div className="screen dark">
      <Ambient />
      <div className="screen-top" />
      <div className="capture-title">
        <span className="h-nav" style={{ color: '#fff' }}>Conta Justa</span>
      </div>
      <div className="processing" role="status" aria-live="polite">
        <div className={`proc-photo ${phase.kind === 'ilegivel' ? 'blurred' : ''}`}>
          {p.photo ? <img src={p.photo} alt="Foto da nota" /> : <ReceiptPreview hints={false} style={{ inset: 0, boxShadow: 'none' }} />}
          {busy && <div className="scanline" />}
          {phase.kind === 'concluido' && <div className="proc-badge ok"><Check size={34} color="#fff" stroke={3} /></div>}
          {phase.kind === 'falha' && <div className="proc-badge fail"><X size={30} color="#fff" stroke={3} /></div>}
          {phase.kind === 'ilegivel' && <div className="proc-badge warn"><AlertFilled size={34} /></div>}
        </div>

        {phase.kind === 'enviando' && <Copy title="Enviando imagem…" sub="Preparando a foto para a leitura." />}
        {phase.kind === 'processando' && <Copy title="Analisando sua nota…" sub="Identificando itens, quantidades, valores e descontos." />}
        {phase.kind === 'concluido' && (
          <Copy
            title="Leitura concluída"
            sub={`${phase.items} ${phase.items === 1 ? 'item encontrado' : 'itens encontrados'}${phase.total ? ` · total da nota ${money(phase.total)}` : ''}`}
          />
        )}
        {phase.kind === 'falha' && <Copy title="Não foi possível ler a nota" sub={phase.message} />}
        {phase.kind === 'ilegivel' && (
          <Copy
            title={phase.reason === 'nao_e_nota' ? 'Isso não parece uma nota' : 'Imagem ilegível'}
            sub={phase.message}
          />
        )}

        {(busy || phase.kind === 'concluido') && (
          <>
            <div className="progress" role="progressbar" aria-valuenow={Math.round(pct * 100)} aria-valuemin={0} aria-valuemax={100}>
              <i style={{ width: `${pct * 100}%` }} />
            </div>
            <Steps active={activeStep} />
          </>
        )}

        {phase.kind === 'ilegivel' && (
          <ul className="tips">
            <li>Apoie a nota numa superfície lisa e estique o papel.</li>
            <li>Use boa luz, sem sombra nem reflexo sobre o texto.</li>
            <li>Enquadre a nota inteira, do primeiro ao último item.</li>
          </ul>
        )}

        {p.simulated && busy && <span className="pill-demo">Nota de exemplo (sem IA)</span>}
      </div>

      <div className="actions dark-actions">
        {busy && <button className="btn btn-ghost" onClick={p.onCancel}>Cancelar</button>}
        {phase.kind === 'concluido' && <button className="btn btn-primary" onClick={p.onContinue}>Revisar itens</button>}
        {phase.kind === 'falha' && (
          <>
            {phase.fail === 'config' ? (
              <button className="btn btn-primary" onClick={p.onManual}><Pencil size={16} color="#fff" /> Digitar itens</button>
            ) : (
              <button className="btn btn-primary" onClick={p.onRetry}><Refresh size={20} color="#fff" /> Tentar novamente</button>
            )}
            <div className="row-actions">
              <button className="btn btn-ghost" onClick={p.onRetake}><ImageIcon size={18} color="#fff" /> Outra foto</button>
              {phase.fail !== 'config' && <button className="btn btn-ghost" onClick={p.onManual}><Pencil size={16} color="#fff" /> Digitar itens</button>}
            </div>
          </>
        )}
        {phase.kind === 'ilegivel' && (
          <>
            <button className="btn btn-primary" onClick={p.onRetake}>Tirar outra foto</button>
            <button className="btn btn-ghost" onClick={p.onManual}><Pencil size={16} color="#fff" /> Digitar os itens manualmente</button>
          </>
        )}
      </div>
    </div>
  );
}

function Copy({ title, sub }: { title: string; sub: string }) {
  return (
    <div style={{ textAlign: 'center', display: 'flex', flexDirection: 'column', gap: 8 }}>
      <h1 className="h1" style={{ color: '#fff' }}>{title}</h1>
      <p className="sub" style={{ color: 'rgba(255,255,255,0.82)' }}>{sub}</p>
    </div>
  );
}
