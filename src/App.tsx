import { useCallback, useRef, useState } from 'react';
import {
  applyPerson, EMPTY_SESSION, Item, personFromEqualSplit, personFromPicks, pickValue, remainingTotal, Session, shareText, startSplit, sumItems, undoLast,
} from './logic';
import { IllegibleError, readReceipt, ReadError, readSample } from './reader';
import { endCameraTrip, photoWasLost } from './cameraTrip';
import { Capture } from './screens/Capture';
import { Final } from './screens/Final';
import { Items, Selection } from './screens/Items';
import { NoteSummary } from './screens/NoteSummary';
import { Reading, ReadPhase } from './screens/Reading';
import { Result } from './screens/Result';
import { Review } from './screens/Review';
import { Splash } from './screens/Splash';

type Screen = 'captura' | 'leitura' | 'revisao' | 'resumo' | 'itens' | 'resultado' | 'final';

// Tudo vive só na memória desta aba: nada da nota é gravado. Fechou o app ou tocou em "Nova nota", tudo é apagado.
export default function App() {
  const [screen, setScreen] = useState<Screen>('captura');
  const [s, setS] = useState<Session>(EMPTY_SESSION);
  const [phase, setPhase] = useState<ReadPhase>({ kind: 'enviando' });
  const [simulated, setSimulated] = useState(false);
  const [sel, setSel] = useState<Selection>({});
  const [feeOn, setFeeOn] = useState(true);
  const [feePct, setFeePct] = useState(10);
  const [toast, setToast] = useState<string | null>(null);
  const [splash, setSplash] = useState<'on' | 'saindo' | 'off'>(photoWasLost ? 'off' : 'on');
  const [lost, setLost] = useState(photoWasLost); // mostra o aviso até a próxima foto chegar
  const history = useRef<Array<{ remaining: Record<string, number>; sel: Selection }>>([]);
  const reading = useRef<AbortController | null>(null);
  const openCamera = useRef<(() => void) | null>(null); // abre a câmera do celular (usado pelo toque na splash)

  /** Lê a foto com a IA (ou a nota de exemplo, sem foto). */
  const runRead = useCallback(async (photo?: string) => {
    reading.current?.abort();
    const ctrl = new AbortController();
    reading.current = ctrl;
    history.current = [];
    setSel({});
    setSimulated(!photo);
    setS({ ...EMPTY_SESSION, photo });
    setPhase({ kind: 'enviando' });
    setScreen('leitura');
    const onStage = (k: 'enviando' | 'processando') => !ctrl.signal.aborted && setPhase({ kind: k });
    try {
      const r = photo ? await readReceipt(photo, onStage, ctrl.signal) : await readSample(onStage);
      if (ctrl.signal.aborted) return;
      setS({ ...EMPTY_SESSION, photo, items: r.items, printedTotal: r.printedTotal, noteDiscount: r.noteDiscount, printedService: r.printedService });
      setPhase({ kind: 'concluido', items: r.items.length, total: r.printedTotal || sumItems(r.items), simulated: r.simulated });
    } catch (e) {
      if (ctrl.signal.aborted) return;
      if (e instanceof IllegibleError) setPhase({ kind: 'ilegivel', reason: e.reason, message: e.detail });
      else if (e instanceof ReadError) setPhase({ kind: 'falha', fail: e.kind, message: e.message });
      else setPhase({ kind: 'falha', fail: 'resposta', message: 'Algo deu errado ao ler a imagem. Tente outra foto.' });
    }
  }, []);

  // A foto chegou: a ida à câmera terminou bem.
  const onPhoto = (photo: string) => {
    endCameraTrip();
    setLost(false);
    runRead(photo);
  };

  const backToCamera = () => {
    reading.current?.abort();
    setS(EMPTY_SESSION);
    setScreen('captura');
  };

  const typeManually = () => {
    reading.current?.abort();
    setSimulated(false);
    setS(EMPTY_SESSION);
    setScreen('revisao');
  };

  const onReviewChange = (items: Item[], t: { printedTotal: number; noteDiscount: number }) =>
    setS((cur) => ({ ...cur, items, ...t, corrections: cur.corrections + 1 }));

  const record = (next: Session) => {
    history.current.push({ remaining: s.remaining, sel });
    setS(next);
    setSel({});
    setScreen('resultado');
  };

  const calculate = () => {
    const picks = s.items
      .filter((i) => (sel[i.id] ?? 0) > 0 && (s.remaining[i.id] ?? 0) > 0)
      .map((i) => {
        const qty = Math.min(sel[i.id], s.remaining[i.id]);
        return { itemId: i.id, name: i.name, qty, value: pickValue(s, i, qty) };
      });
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
    reading.current?.abort();
    history.current = [];
    setS(EMPTY_SESSION);
    setSel({});
    setScreen('captura');
  };

  const flash = (t: string) => {
    setToast(t);
    setTimeout(() => setToast(null), 2200);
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

  const last = s.people[s.people.length - 1];

  return (
    <div className={`device${splash === 'saindo' ? ' revealing' : ''}`}>
      {screen === 'captura' && <Capture onPhoto={onPhoto} openRef={openCamera} inApp={photoWasLost} lost={lost} />}
      {screen === 'leitura' && (
        <Reading
          phase={phase}
          photo={s.photo}
          simulated={simulated}
          onCancel={backToCamera}
          onContinue={() => setScreen('revisao')}
          onRetry={() => runRead(s.photo)}
          onRetake={backToCamera}
          onManual={typeManually}
        />
      )}
      {screen === 'revisao' && (
        <Review
          items={s.items}
          printedTotal={s.printedTotal}
          noteDiscount={s.noteDiscount}
          printedService={s.printedService}
          corrections={s.corrections}
          simulated={simulated}
          canReprocess={!!s.photo}
          onChange={onReviewChange}
          onReprocess={() => runRead(s.photo)}
          onConfirm={() => { setS((cur) => startSplit(cur)); setScreen('resumo'); }}
          onBack={reset}
        />
      )}
      {screen === 'resumo' && (
        <NoteSummary s={s} onStart={() => setScreen('itens')} onBack={s.people.length === 0 ? () => setScreen('revisao') : undefined} />
      )}
      {screen === 'itens' && (
        <Items
          s={s} sel={sel} setSel={setSel} feeOn={feeOn} setFeeOn={setFeeOn} feePct={feePct} setFeePct={setFeePct}
          onCalculate={calculate} onSplit={split} onBack={() => setScreen('resumo')}
        />
      )}
      {screen === 'resultado' && last && (
        <Result s={s} p={last} onNext={() => setScreen('itens')} onEnd={() => setScreen('final')} onBack={undo} />
      )}
      {screen === 'final' && <Final s={s} onNew={reset} onShare={share} onBack={() => setScreen(last ? 'resultado' : 'itens')} />}

      {toast && <div className="toast" role="status">{toast}</div>}
      {splash !== 'off' && <Splash onExit={() => setSplash('saindo')} onDone={() => setSplash('off')} onTap={() => openCamera.current?.()} />}
    </div>
  );
}
