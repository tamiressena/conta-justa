// Tela 4 — Resumo da nota processada (não desenhada no Figma; segue o visual da tela "Resultado")
import { AlertFilled, Check, Clipboard } from '../icons';
import { assignedTotal, countProducts, money, noteTotal, participants, remainingTotal, Session } from '../logic';
import { Nav } from '../ui';

export function NoteSummary({ s, onStart, onBack }: { s: Session; onStart: () => void; onBack?: () => void }) {
  const total = noteTotal(s);
  const diff = s.printedTotal - total;
  const started = s.people.length > 0;
  return (
    <div className="screen soft">
      <div className="screen-top" />
      <Nav title="Resumo da nota" onBack={onBack} />
      <div className="scroll" style={{ paddingTop: 8 }}>
        <div className="stack">
          <div className="hero">
            <div className="lbl"><span className="ico"><Clipboard size={16} color="#fff" /></span>Total da nota</div>
            <div className="big">{money(total)}</div>
            <div className="mode"><span>{s.items.length} itens · {countProducts(s.items)} produtos</span></div>
          </div>

          {s.printedTotal === 0 ? (
            <div className="alert warn">
              <AlertFilled size={18} />
              <span>Não foi possível ler o total impresso na nota. Confira a soma dos itens ({money(total)}) com a nota em mãos.</span>
            </div>
          ) : diff === 0 ? (
            <div className="alert ok"><Check size={18} color="#22a045" stroke={2.6} />Soma dos itens confere com o valor total da nota.</div>
          ) : diff === s.printedService ? (
            <div className="alert ok">
              <Check size={18} color="#22a045" stroke={2.6} />
              <span>Soma dos itens confere. O total impresso inclui {money(s.printedService)} de taxa de serviço, que aqui cada pessoa decide se paga.</span>
            </div>
          ) : (
            <div className="alert warn">
              <AlertFilled size={18} />
              <span>
                Diferença de <b>{money(Math.abs(diff))}</b> entre a soma dos itens ({money(total)}) e o total impresso ({money(s.printedTotal)}). Confira na revisão.
              </span>
            </div>
          )}
          {s.noteDiscount > 0 && (
            <p className="note">Desconto geral de {money(s.noteDiscount)} já descontado e dividido entre os itens, proporcional ao valor de cada um.</p>
          )}

          <div className="card card-pad">
            <div className="h-card">Controle da divisão</div>
            <div className="kv"><span>Valor atribuído</span><span>{money(assignedTotal(s))}</span></div>
            <div className="kv"><span>Valor restante</span><span>{money(remainingTotal(s))}</span></div>
            <div className="kv"><span>Pessoas calculadas</span><span>{participants(s)}</span></div>
          </div>

          <p className="note">
            Os itens poderão ser distribuídos entre os participantes durante os próximos cálculos. Os itens já atribuídos não serão exibidos nos cálculos seguintes.
          </p>
        </div>
      </div>
      <div className="actions">
        <button className="btn btn-primary" onClick={onStart}>{started ? 'Continuar divisão' : 'Iniciar divisão'}</button>
        {!started && onBack && <button className="btn btn-outline" onClick={onBack}>Voltar para revisão</button>}
      </div>
    </div>
  );
}
