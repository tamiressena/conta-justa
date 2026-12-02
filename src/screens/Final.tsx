// Tela 7 — Resumo final (Figma "04 Concluído")
import { AlertFilled, Check, Clipboard, Plus, Share, Users } from '../icons';
import { assignedTotal, countProducts, money, noteTotal, participants, remainingProducts, remainingTotal, Session } from '../logic';
import { DotCheck, Nav, Ring } from '../ui';

export function Final({ s, onNew, onShare, onBack }: { s: Session; onNew: () => void; onShare: () => void; onBack: () => void }) {
  const total = noteTotal(s);
  const assigned = assignedTotal(s);
  const pending = remainingTotal(s);
  const products = countProducts(s.items);
  const productsDone = products - remainingProducts(s);
  const done = pending === 0;
  const n = participants(s);
  const pctValue = total ? assigned / total : 0;
  const pctItems = products ? productsDone / products : 0;

  return (
    <div className="screen white">
      <div className="screen-top" />
      <Nav title="Resumo" onBack={onBack} />
      <div className="scroll" style={{ paddingTop: 8 }}>
        <div className="confirm">
          <div className={`seal ${done ? '' : 'amber'}`}>
            {done ? <Check size={36} color="#22a045" stroke={2.4} /> : <AlertFilled size={34} />}
          </div>
          <h1 className={`h1 ${done ? 'ok' : ''}`}>{done ? 'Conta concluída' : 'Conta encerrada'}</h1>
          <p className="sub">{done ? 'Todos os itens da nota foram atribuídos.' : `Ainda faltam ${money(pending)} para fechar a nota.`}</p>
        </div>
        <div className="stack">
          <div className="card rows" style={{ padding: '4px 16px' }}>
            <div className="row" style={{ padding: '12px 0' }}>
              <DotCheck />
              <span className="label">Valor total da nota</span>
              <span className="value" style={{ fontSize: 16 }}>{money(total)}</span>
            </div>
            <div className="row" style={{ padding: '12px 0' }}>
              <DotCheck tone="indigo" />
              <span className="label">Valor total distribuído</span>
              <span className="value" style={{ fontSize: 16 }}>{money(assigned)}</span>
            </div>
            {!done && (
              <div className="row" style={{ padding: '12px 0' }}>
                <span className="dot-check amber"><span style={{ color: '#fff', fontWeight: 700, fontSize: 14 }}>!</span></span>
                <span className="label">Valor pendente</span>
                <span className="value" style={{ fontSize: 16, color: 'var(--amber)' }}>{money(pending)}</span>
              </div>
            )}
          </div>
          <div className="card card-pad">
            <div className="row" style={{ padding: 0, border: 0 }}>
              <Users size={22} color="#22a045" />
              <span className="label">Quantidade de participantes</span>
              <span className="value" style={{ fontSize: 16 }}>{n}</span>
            </div>
            <div className="row" style={{ padding: 0, border: 0 }}>
              <Clipboard size={22} color="#4f46e5" />
              <span className="label">Quantidade de itens</span>
              <span className="value" style={{ fontSize: 16 }}>{s.items.length}</span>
            </div>
          </div>
          <div className="card rings">
            <Ring pct={pctValue} color="#22a045" caption={<>Valor<br />distribuído</>}>{Math.round(pctValue * 100)}%</Ring>
            <Ring pct={pctItems} color="#4f46e5" caption={<>Itens<br />atribuídos</>}>{Math.round(pctItems * 100)}%</Ring>
            <Ring pct={n > 0 ? 1 : 0} color="#22a045" caption="Participantes">
              <span style={{ color: '#22a045', fontSize: 22 }}>{n}</span>
            </Ring>
          </div>
        </div>
      </div>
      <div className="actions">
        <button className="btn btn-primary" onClick={onNew}><Plus size={22} /> Nova nota</button>
        <button className="btn btn-outline" onClick={onShare}><Share size={22} /> Compartilhar resumo</button>
      </div>
    </div>
  );
}
