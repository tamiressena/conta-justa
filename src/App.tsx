import { useCallback, useRef, useState } from 'react';
import { applyPerson, freshRemaining, Item, personFromEqualSplit, personFromPicks, remainingTotal, Session, shareText, undoLast } from './logic';
import { readReceipt, READER_IS_SIMULATED } from './reader';
import { Capture } from './screens/Capture';
import { Final } from './screens/Final';
import { Items, Selection } from './screens/Items';
import { NoteSummary } from './screens/NoteSummary';
import { Processing } from './screens/Processing';
import { Result } from './screens/Result';
import { Review } from './screens/Review';

type Screen = 'captura' | 'processando' | 'revisao' | 'resumo' | 'itens' | 'resultado' | 'final';

const EMPTY: Session = { items: [], printedTotal: 0, corrections: 0, remaining: {}, people: [] };

export default function App() {
  const [screen, setScreen] = useState<Screen>('captura');
  const [s, setS] = useState<Session>(EMPTY);
  const [progress, setProgress] = useState(0);
  const [sel, setSel] = useState<Selection>({});
  const [feeOn, setFeeOn] = useState(true);
  const [feePct, setFeePct] = useState(10);
  const [toast, setToast] = useState<string | null>(null);
  // Pilha para desfazer: estado do saldo e seleção antes de cada cálculo.
  const history = useRef<Array<{ remaining: Record<string, number>; sel: Selection }>>([]);
  const [finalFrom, setFinalFrom] = useState<Screen>('resultado');

  const process = useCallback(async (photo?: string) => {
    setS({ ...EMPTY, photo });
    setProgress(0);
    setScreen('processando');
    const r = await readReceipt(photo, setProgress);
    setS({ ...EMPTY, photo, items: r.items, printedTotal: r.printedTotal, remaining: freshRemaining(r.items) });
    setScreen('revisao');
  }, []);

  const onReviewChange = (items: Item[], printedTotal: number, corrected: boolean) =>
    setS((cur) => ({ ...cur, items, printedTotal, remaining: freshRemaining(items), corrections: cur.corrections + (corrected ? 1 : 0) }));

  const record = (next: Session) => {
    history.current.push({ remaining: s.remaining, sel });
    setS(next);
    setSel({});
    setScreen('resultado');
  };

  const calculate = () => {
    const picks = s.items
      .filter((i) => (sel[i.id] ?? 0) > 0 && (s.remaining[i.id] ?? 0) > 0)
      .map((i) => ({ itemId: i.id, name: i.name, qty: Math.min(sel[i.id], s.remaining[i.id]), unitPrice: i.unitPrice }));
    record(applyPerson(s, personFromPicks(picks, feeOn ? feePct : 0)));
  };

  const split = (n: number) => record(applyPerson(s, personFromEqualSplit(remainingTotal(s), n, feeOn ? feePct : 0)));

  const undo = () => {
    const h = history.current.pop();
    if (!h) return setScreen('itens');
    setS((cur) => undoLast(cur, h.remaining));
    setSel(h.sel);
    setScreen('itens');
  };

  const reset = () => {
    history.current = [];
    setS(EMPTY);
    setSel({});
    setScreen('captura');
  };

  const share = async () => {
    const text = shareText(s);
    try {
      if (navigator.share) {
        await navigator.share({ title: 'Conta Justa', text });
        return;
      }
      await navigator.clipboard.writeText(text);
      flash('Resumo copiado');
    } catch (e) {
      if ((e as Error)?.name === 'AbortError') return;
      try {
        await navigator.clipboard.writeText(text);
        flash('Resumo copiado');
      } catch {
        flash('Não foi possível compartilhar');
      }
    }
  };

  const flash = (t: string) => {
    setToast(t);
    setTimeout(() => setToast(null), 2200);
  };

  const last = s.people[s.people.length - 1];

  return (
    <div className="device">
      {screen === 'captura' && <Capture onPhoto={process} onDemo={() => process(undefined)} />}
      {screen === 'processando' && <Processing photo={s.photo} progress={progress} />}
      {screen === 'revisao' && (
        <Review
          items={s.items}
          printedTotal={s.printedTotal}
          corrections={s.corrections}
          simulated={READER_IS_SIMULATED}
          onChange={onReviewChange}
          onReprocess={() => process(s.photo)}
          onConfirm={() => setScreen('resumo')}
          onBack={reset}
        />
      )}
      {screen === 'resumo' && (
        <NoteSummary
          s={s}
          onStart={() => setScreen('itens')}
          onBack={s.people.length === 0 ? () => setScreen('revisao') : undefined}
        />
      )}
      {screen === 'itens' && (
        <Items
          s={s}
          sel={sel}
          setSel={setSel}
          feeOn={feeOn}
          setFeeOn={setFeeOn}
          feePct={feePct}
          setFeePct={setFeePct}
          onCalculate={calculate}
          onSplit={split}
          onBack={() => setScreen('resumo')}
        />
      )}
      {screen === 'resultado' && last && (
        <Result
          s={s}
          p={last}
          onNext={() => setScreen('itens')}
          onEnd={() => { setFinalFrom('resultado'); setScreen('final'); }}
          onBack={undo}
        />
      )}
      {screen === 'final' && <Final s={s} onNew={reset} onShare={share} onBack={() => setScreen(last ? finalFrom : 'itens')} />}
      {toast && <div className="toast" role="status">{toast}</div>}
    </div>
  );
}
