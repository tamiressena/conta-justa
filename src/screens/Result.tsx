// Tela 6 — Resultado (Figma "03 Resultado")
import { useState } from 'react';
import { ChevronDown, User, Users } from '../icons';
import { assignedTotal, money, noteTotal, Person, remainingTotal, Session } from '../logic';
import { DotCheck, Nav } from '../ui';

export function Result({ s, p, onNext, onEnd, onBack }: { s: Session; p: Person; onNext: () => void; onEnd: () => void; onBack: () => void }) {
  const [open, setOpen] = useState(false);
  const total = noteTotal(s);
  const assigned = assignedTotal(s);
  const before = assigned - p.assigned;
  const rest = remainingTotal(s);
  const equal = p.mode === 'igual';
  const units = p.picks.reduce((n, x) => n + x.qty, 0);
  const w = (v: number) => (total > 0 ? `${(v / total) * 100}%` : '0%');

  return (
    <div className="screen soft">
      <div className="screen-top" />
      <Nav title="Resultado" onBack={onBack} />
      <div className="scroll" style={{ paddingTop: 8 }}>
        <div className="stack">
          <div className="hero">
            <div className="lbl">
              <span className="ico">{equal ? <Users size={16} color="#fff" /> : <User size={16} color="#fff" />}</span>
              {equal ? 'Valor por pessoa' : 'Valor a pagar'}
            </div>
            <div className="big">{money(p.total)}</div>
            <div className="mode">
              <span>{equal ? 'Dividido igualmente' : 'Individual'}</span>
              {equal && <span className="tag">{p.people} pessoas</span>}
            </div>
          </div>

          <div className="card rows">
            <div className="row">
              <DotCheck />
              <span className="label">{equal ? 'Parte da conta' : 'Subtotal dos itens'}</span>
              <span className="value">{money(p.subtotal)}</span>
            </div>
            <div className="row">
              <DotCheck />
              <span className="label">{p.feePct ? `Taxa de serviço (${p.feePct}%)` : 'Taxa de serviço'}</span>
              <span className="value">{p.feePct ? money(p.fee) : 'Sem taxa'}</span>
            </div>
            <div className="row">
              <DotCheck />
              <span className="label">{equal ? 'Número de pessoas' : 'Quantidade de itens selecionados'}</span>
              <span className="value">{equal ? p.people : `${units} ${units === 1 ? 'item' : 'itens'}`}</span>
            </div>
            <button className="expander" aria-expanded={open} onClick={() => setOpen(!open)}>
              <span>Ver detalhamento</span>
              <ChevronDown size={20} />
            </button>
            {open && (
              <div className="details">
                {equal ? (
                  <>
                    <div className="detail-row"><span>Valor dividido</span><span>{money(p.assigned)}</span></div>
                    <div className="detail-row"><span>÷ {p.people} pessoas</span><span>{money(p.subtotal)}</span></div>
                    {p.remainderCents > 0 && (
                      <div className="detail-row"><span>{p.remainderCents} pessoa{p.remainderCents > 1 ? 's pagam' : ' paga'} R$ 0,01 a mais para fechar a conta</span><span /></div>
                    )}
                  </>
                ) : (
                  p.picks.map((x) => (
                    <div className="detail-row" key={x.itemId}>
                      <span>{x.qty}× {x.name}</span>
                      <span>{money(x.value)}</span>
                    </div>
                  ))
                )}
                <div className="detail-row detail-sep"><span>Subtotal</span><span>{money(p.subtotal)}</span></div>
                <div className="detail-row">
                  <span>{p.feePct ? `Taxa de serviço (${p.feePct}%)` : 'Taxa de serviço'}</span>
                  <span>{p.feePct ? money(p.fee) : 'Sem taxa'}</span>
                </div>
                <div className="detail-row detail-total"><span>{equal ? 'Total por pessoa' : 'Total a pagar'}</span><span>{money(p.total)}</span></div>
              </div>
            )}
          </div>

          <div className="card card-pad">
            <div className="h-card">Resumo da nota</div>
            <div className="kv"><span>Valor total da nota:</span><span>{money(total)}</span></div>
            <div className="kv strong"><span>Já atribuído:</span><span>{money(assigned)}</span></div>
            <div className="bar" role="img" aria-label={`${Math.round((assigned / (total || 1)) * 100)}% da nota atribuída`}>
              <i className="done" style={{ width: w(before) }} />
              {p.assigned > 0 && <i className="now" style={{ width: w(p.assigned), marginLeft: before > 0 ? 5 : 0 }} />}
            </div>
            <div className="kv"><span>Restante:</span><span>{money(rest)}</span></div>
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
