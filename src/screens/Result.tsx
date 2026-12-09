// Tela 6 — Resultado em formato de comanda (Claude Design, aprovado em 2026-12-09)
import { useState } from 'react';
import { assignedTotal, money, noteTotal, participants, Person, remainingTotal, Session } from '../logic';
import { Nav } from '../ui';

export function Result({ s, p, onNext, onEnd, onBack }: { s: Session; p: Person; onNext: () => void; onEnd: () => void; onBack: () => void }) {
  const [open, setOpen] = useState(false);
  const total = noteTotal(s);
  const assigned = assignedTotal(s);
  const before = assigned - p.assigned;
  const rest = remainingTotal(s);
  const equal = p.mode === 'igual';
  const units = p.picks.reduce((n, x) => n + x.qty, 0);
  const w = (v: number) => (total > 0 ? `${(v / total) * 100}%` : '0%');
  // Numeração das pessoas: uma divisão igual conta todas as pessoas dela.
  const last = participants(s);
  const first = last - p.people + 1;
  const who = !equal ? `Pessoa ${last}` : p.people === 2 ? `Pessoas ${first} e ${last}` : `Pessoas ${first} a ${last}`;
  // Com muitos itens, a comanda mostra os 5 primeiros para o total continuar à vista.
  const LIMIT = 5;
  const hidden = Math.max(0, p.picks.length - LIMIT);
  const shown = open ? p.picks : p.picks.slice(0, LIMIT);

  return (
    <div className="screen">
      <div className="screen-top" />
      <Nav title="Resultado" onBack={onBack} />
      <div className="scroll" style={{ paddingTop: 4 }}>
        <div className="stack">
          <div className="card comanda">
            <div className="comanda-head">
              <span className="who">{who}</span>
              <span className="caption">{equal ? 'Divisão igual' : `${units} ${units === 1 ? 'item' : 'itens'}`}</span>
            </div>
            <div className="cut" />
            {equal ? (
              <>
                <div className="line"><span>Valor dividido</span><span>{money(p.assigned)}</span></div>
                <div className="line"><span>÷ {p.people} pessoas</span><span>{money(p.subtotal)}</span></div>
              </>
            ) : (
              <>
                {shown.map((x) => (
                  <div className="line" key={x.itemId}><span>{x.qty}× {x.name}</span><span>{money(x.value)}</span></div>
                ))}
                {hidden > 0 && (
                  <button className="more" aria-expanded={open} onClick={() => setOpen(!open)}>
                    {open ? 'Ver menos' : `Ver mais ${hidden} ${hidden === 1 ? 'item' : 'itens'}`}
                  </button>
                )}
                <div className="cut" />
                <div className="line"><span>Subtotal</span><span>{money(p.subtotal)}</span></div>
              </>
            )}
            <div className="line">
              <span>{p.feePct ? `Taxa de serviço (${p.feePct}%)` : 'Taxa de serviço'}</span>
              <span>{p.feePct ? money(p.fee) : 'Sem taxa'}</span>
            </div>
            <div className="cut" />
            <div className="pay"><span>{equal ? 'Cada pessoa paga' : 'Total a pagar'}</span><b>{money(p.total)}</b></div>
            {equal && p.remainderCents > 0 && (
              <p className="caption">{p.remainderCents} pessoa{p.remainderCents > 1 ? 's pagam' : ' paga'} R$ 0,01 a mais para fechar a conta.</p>
            )}
          </div>

          <div className="card card-pad">
            <div className="h-card">Andamento da nota</div>
            <div className="kv"><span>Total da nota</span><span>{money(total)}</span></div>
            <div className="bar" role="img" aria-label={`${Math.round((assigned / (total || 1)) * 100)}% da nota atribuída`}>
              <i className="done" style={{ width: w(before) }} />
              {p.assigned > 0 && <i className="now" style={{ width: w(p.assigned) }} />}
            </div>
            <div className="legend">
              {before > 0 && <span><i style={{ background: 'var(--primary-300)' }} />Antes</span>}
              <span><i style={{ background: 'var(--primary-500)' }} />Esta conta</span>
            </div>
            <div className="kv"><span>Já atribuído</span><span>{money(assigned)}</span></div>
            <div className="kv"><span>Falta atribuir</span><span>{money(rest)}</span></div>
          </div>
        </div>
      </div>
      <div className="actions">
        {rest > 0 ? (
          <button className="btn btn-primary" onClick={onNext}>Calcular para outra pessoa</button>
        ) : (
          <button className="btn btn-primary" onClick={onEnd}>Ver resumo final</button>
        )}
        {rest > 0 && <button className="btn btn-outline" onClick={onEnd}>Encerrar</button>}
      </div>
    </div>
  );
}
