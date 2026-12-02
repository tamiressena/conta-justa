// Tela 5 — Itens identificados (Figma "02 Itens")
import { useState } from 'react';
import { ArrowLeft, Check, Minus, Plus, Scale } from '../icons';
import { feeFor, fmtQty, isUnitary, Item, money, participants, pickValue, remainingTotal, Session, sharesOf } from '../logic';
import { Modal, Switch } from '../ui';

export type Selection = Record<string, number>; // itemId -> quantidade escolhida (0 = desmarcado)

export function Items(props: {
  s: Session;
  sel: Selection;
  setSel: (s: Selection) => void;
  feeOn: boolean;
  setFeeOn: (v: boolean) => void;
  feePct: number;
  setFeePct: (v: number) => void;
  onCalculate: () => void;
  onSplit: (n: number) => void;
  onBack: () => void;
}) {
  const { s, sel, setSel, feeOn, feePct } = props;
  const [splitOpen, setSplitOpen] = useState(false);
  const [people, setPeople] = useState(2);
  const [pctText, setPctText] = useState(String(feePct));

  const available = s.items.filter((i) => (s.remaining[i.id] ?? 0) > 0);
  const chosen = available.filter((i) => (sel[i.id] ?? 0) > 0);
  const subtotal = chosen.reduce((sum, i) => sum + pickValue(s, i, sel[i.id]), 0);
  const pct = feeOn ? feePct : 0;
  const fee = feeFor(subtotal, pct);
  const units = chosen.reduce((n, i) => n + sel[i.id], 0);

  const toggle = (i: Item) => setSel({ ...sel, [i.id]: (sel[i.id] ?? 0) > 0 ? 0 : 1 });
  const step = (i: Item, d: number) => {
    const max = s.remaining[i.id] ?? 0;
    const cur = sel[i.id] ?? 0;
    setSel({ ...sel, [i.id]: Math.max(0, Math.min(max, cur + d)) });
  };

  const rest = remainingTotal(s);
  const perHead = Math.floor(rest / people);
  const extra = rest - perHead * people;
  const isFirst = participants(s) === 0;

  return (
    <div className="screen white">
      <div className="screen-top" />
      <div className="nav" style={{ padding: '4px 20px' }}>
        <button className="icon-btn" onClick={props.onBack} aria-label="Voltar">
          <ArrowLeft size={26} />
        </button>
      </div>
      <div className="items-head">
        <h1 className="h1">Itens identificados</h1>
        <p className="sub">{isFirst ? 'Selecione os itens consumidos por você.' : `Pessoa ${participants(s) + 1}: selecione os itens que você consumiu.`}</p>
      </div>
      <div className="scroll">
        <div className="item-list">
          {available.map((i) => {
            const left = s.remaining[i.id];
            const shares = sharesOf(i);
            const q = sel[i.id] ?? 0;
            const on = q > 0;
            const unitary = isUnitary(i);
            return (
              <div key={i.id} className={`item-card ${on ? 'on' : ''}`}>
                <button className="check-hit" role="checkbox" aria-checked={on} aria-label={i.name} onClick={() => toggle(i)}>
                  <span className={`checkbox ${on ? 'on' : ''}`}>{on && <Check size={16} color="#fff" stroke={2.6} />}</span>
                </button>
                <button className="info" onClick={() => toggle(i)} tabIndex={-1}>
                  <span className="name">{i.name}</span>
                  <span className="small">
                    {unitary || shares > 1
                      ? left === shares ? `Quantidade total: ${fmtQty(i.qty)}${unitary ? '' : ` ${i.unit.toLowerCase()}`}` : `Restam ${left} de ${shares}`
                      : `${fmtQty(i.qty)} ${i.unit.toLowerCase()} × ${money(i.unitPrice)}/${i.unit.toLowerCase()}`}
                  </span>
                  {(unitary || shares > 1) && <span className="small">Valor unitário: {money(i.unitPrice)}</span>}
                  {i.discount > 0 && <span className="small" style={{ color: 'var(--green-dark)' }}>Com desconto de {money(i.discount)}</span>}
                </button>
                <div className="right">
                  <span className="price">{money(pickValue(s, i, on ? q : 1))}</span>
                  {shares > 1 && (
                    <div className={`stepper ${on ? '' : 'off'}`}>
                      <button aria-label={`Menos ${i.name}`} disabled={!on} onClick={() => step(i, -1)}><Minus size={14} /></button>
                      <span className="n" aria-live="polite">{on ? q : 1}</span>
                      <button aria-label={`Mais ${i.name}`} disabled={on && q >= left} onClick={() => step(i, +1)}><Plus size={14} /></button>
                    </div>
                  )}
                </div>
              </div>
            );
          })}
          {available.length === 0 && <p className="empty">Todos os itens já foram atribuídos.</p>}
        </div>
      </div>

      <div className="sheet">
        <div className="handle" />
        <div className="sum-lines">
          <div className="sum-title">{units === 0 ? 'Nenhum item selecionado' : `${units} ${units === 1 ? 'item selecionado' : 'itens selecionados'}`}</div>
          <div className="sum-row"><span className="l">Subtotal</span><span className="v">{money(subtotal)}</span></div>
          <div className="sum-row">
            <span className="l">
              <Switch on={feeOn} onChange={props.setFeeOn} label="Adicionar taxa de serviço" />
              Taxa de serviço
              {feeOn && (
                <label className="pct">
                  <input
                    inputMode="numeric" aria-label="Percentual da taxa" value={pctText}
                    onChange={(e) => {
                      const t = e.target.value.replace(/\D/g, '').slice(0, 2);
                      setPctText(t);
                      props.setFeePct(Number(t) || 0);
                    }}
                    onBlur={() => setPctText(String(feePct))}
                  />%
                </label>
              )}
            </span>
            <span className="v">{money(fee)}</span>
          </div>
          <div className="divider" />
          <div className="sum-total"><span>Total parcial</span><span>{money(subtotal + fee)}</span></div>
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          <button className="btn btn-primary" disabled={units === 0} onClick={props.onCalculate}>Calcular</button>
          <button className="btn btn-outline purple" disabled={rest === 0} onClick={() => setSplitOpen(true)}>
            <Scale size={22} /> Dividir igualmente
          </button>
        </div>
      </div>

      {splitOpen && (
        <Modal label="Dividir igualmente" onClose={() => setSplitOpen(false)}>
          <div className="sum-title">Dividir igualmente</div>
          <p className="sub">
            {isFirst ? 'O valor total da nota' : 'O valor que ainda falta pagar'} ({money(rest)}) será dividido em partes iguais. A seleção de itens é ignorada.
          </p>
          <div className="field" style={{ alignItems: 'center' }}>
            Número de pessoas
            <div className="big-stepper">
              <button aria-label="Menos pessoas" disabled={people <= 2} onClick={() => setPeople(people - 1)}><Minus size={20} /></button>
              <span className="n" aria-live="polite">{people}</span>
              <button aria-label="Mais pessoas" disabled={people >= 30} onClick={() => setPeople(people + 1)}><Plus size={20} /></button>
            </div>
          </div>
          <div className="sum-row">
            <span className="l" style={{ color: 'var(--ink)' }}>
              <Switch on={feeOn} onChange={props.setFeeOn} label="Adicionar taxa de serviço" />Taxa de serviço ({feePct}%)
            </span>
          </div>
          <div className="preview-box">
            <div className="kv"><span>Parte de cada um</span><span>{money(perHead)}</span></div>
            {feeOn && <div className="kv"><span>Taxa de serviço por pessoa</span><span>{money(feeFor(perHead, feePct))}</span></div>}
            <div className="sum-total" style={{ fontSize: 18 }}><span>Cada pessoa paga</span><span>{money(perHead + (feeOn ? feeFor(perHead, feePct) : 0))}</span></div>
            {extra > 0 && <div className="small">Sobram {extra} centavo{extra > 1 ? 's' : ''}: {extra} pessoa{extra > 1 ? 's pagam' : ' paga'} R$ 0,01 a mais.</div>}
          </div>
          <button className="btn btn-primary" onClick={() => { setSplitOpen(false); props.onSplit(people); }}>Calcular valor</button>
        </Modal>
      )}
    </div>
  );
}
