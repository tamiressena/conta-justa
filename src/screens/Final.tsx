// Tela 7 — Resumo final (Figma "04 Concluído")
import { AlertFilled, Check, Plus, Share } from '../icons';
import { assignedTotal, countProducts, money, noteTotal, participants, remainingProducts, remainingTotal, Session } from '../logic';
import { Nav } from '../ui';

export function Final({ s, onNew, onShare, onBack }: { s: Session; onNew: () => void; onShare: () => void; onBack: () => void }) {
  const total = noteTotal(s);
  const assigned = assignedTotal(s);
  const pending = remainingTotal(s);
  const products = countProducts(s.items);
  const productsDone = products - remainingProducts(s);
  const done = pending === 0;
  const n = participants(s);

  // Uma linha por cálculo: quem escolheu itens aparece sozinho; uma divisão igual agrupa as pessoas.
  let next = 1;
  const rows = s.people.map((p) => {
    const first = next;
    next += p.people;
    const units = p.picks.reduce((k, x) => k + x.qty, 0);
    const fee = p.feePct ? ` · taxa ${p.feePct}%` : '';
    return p.mode === 'igual'
      ? { key: p.id, label: p.people === 2 ? `Pessoas ${first} e ${first + 1}` : `Pessoas ${first} a ${next - 1}`, detail: `Divisão igual${fee}`, value: `${money(p.total)} cada` }
      : { key: p.id, label: `Pessoa ${first}`, detail: `${units} ${units === 1 ? 'item' : 'itens'}${fee}`, value: money(p.total) };
  });

  return (
    <div className="screen white">
      <div className="screen-top" />
      <Nav title="Resumo" onBack={onBack} />
      <div className="scroll" style={{ paddingTop: 4 }}>
        <div className="confirm">
          <div className={`seal ${done ? '' : 'amber'}`}>
            {done ? <Check size={32} color="var(--icon-success)" stroke={2.4} /> : <AlertFilled size={34} />}
          </div>
          <h1 className="h1">{done ? 'Conta concluída' : 'Conta encerrada'}</h1>
          <p className="sub">{done ? 'Todos os itens da nota foram atribuídos.' : `Ainda faltam ${money(pending)} para fechar a nota.`}</p>
        </div>
        <div className="stack">
          <div className="card rows">
            <div className="row"><span className="label">Total da nota</span><span className="value">{money(total)}</span></div>
            <div className="row"><span className="label">Distribuído</span><span className="value">{money(assigned)}</span></div>
            {!done && (
              <div className="row"><span className="label">Falta atribuir</span><span className="value" style={{ color: 'var(--warning-500)' }}>{money(pending)}</span></div>
            )}
            <div className="row"><span className="label">Itens atribuídos</span><span className="value">{productsDone} de {products}</span></div>
          </div>

          {s.people.length > 0 && (
            <>
              <div className="section-label">Quem paga quanto · {n} {n === 1 ? 'pessoa' : 'pessoas'}</div>
              <div className="card rows">
                {rows.map((r) => (
                  <div className="row person-row" key={r.key}>
                    <span className="who">
                      <b>{r.label}</b>
                      <span className="caption">{r.detail}</span>
                    </span>
                    <span className="value">{r.value}</span>
                  </div>
                ))}
              </div>
            </>
          )}
        </div>
      </div>
      <div className="actions">
        <button className="btn btn-primary" onClick={onNew}><Plus size={20} /> Nova nota</button>
        <button className="btn btn-outline" onClick={onShare}><Share size={20} /> Compartilhar resumo</button>
      </div>
    </div>
  );
}
