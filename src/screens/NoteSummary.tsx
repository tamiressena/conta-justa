// Tela 4 — Resumo da nota processada (não desenhada no Figma; segue o visual da tela "Resultado")
import { AlertFilled, Check } from '../icons';
import { assignedTotal, countProducts, money, noteTotal, participants, remainingTotal, Session } from '../logic';
import { Nav } from '../ui';

export function NoteSummary({ s, onStart, onBack }: { s: Session; onStart: () => void; onBack?: () => void }) {
  const total = noteTotal(s);
  const diff = s.printedTotal - total;
  const started = s.people.length > 0;
  return (
    <div className="screen">
      <div className="screen-top" />
      <Nav title="Resumo da nota" onBack={onBack} />
      <div className="scroll" style={{ paddingTop: 4 }}>
        <div className="stack">
          <div className="hero">
            <div className="lbl">Total da nota</div>
            <div className="big">{money(total)}</div>
            <div className="mode">{s.items.length} itens · {countProducts(s.items)} produtos</div>
            {s.printedTotal > 0 && diff === 0 && (
              <div className="check"><Check size={18} color="var(--icon-success)" stroke={2.6} /><span>A soma dos itens bate com o total impresso.</span></div>
            )}
            {s.printedTotal > 0 && diff !== 0 && diff === s.printedService && (
              <div className="check">
                <Check size={18} color="var(--icon-success)" stroke={2.6} />
                <span>A soma bate. O total impresso inclui {money(s.printedService)} de taxa de serviço, que aqui cada pessoa decide se paga.</span>
              </div>
            )}
          </div>

          {s.printedTotal === 0 && (
            <div className="alert warn">
              <AlertFilled size={18} />
              <span>Não foi possível ler o total impresso na nota. Confira a soma dos itens ({money(total)}) com a nota em mãos.</span>
            </div>
          )}
          {s.printedTotal > 0 && diff !== 0 && diff !== s.printedService && (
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

          <p className="note">Cada pessoa escolhe o que consumiu. Itens já atribuídos saem da lista da próxima pessoa.</p>
        </div>
      </div>
      <div className="actions">
        <button className="btn btn-primary" onClick={onStart}>{started ? 'Continuar divisão' : 'Iniciar divisão'}</button>
        {!started && onBack && <button className="btn btn-outline" onClick={onBack}>Voltar para revisão</button>}
      </div>
    </div>
  );
}
