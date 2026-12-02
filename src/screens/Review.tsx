// Tela 3 — Revisão da leitura (não desenhada no Figma; segue o visual da tela "Itens")
import { useState } from 'react';
import { Pencil, Plus, Trash } from '../icons';
import {
  centsToInput, countProducts, grossOf, Item, money, parseDecimal, parseMoney, qtyLine, qtyToInput, sumItems, uid, UNITS,
} from '../logic';
import { DemoBanner, Modal, Nav } from '../ui';

type Draft = { id?: string; name: string; qty: string; unit: string; unitPrice: string; discount: string };
type Totals = { printedTotal: number; noteDiscount: number };

export function Review(props: {
  items: Item[];
  printedTotal: number;
  noteDiscount: number;
  printedService: number;
  corrections: number;
  simulated: boolean;
  canReprocess: boolean;
  onChange: (items: Item[], totals: Totals) => void;
  onReprocess: () => void;
  onConfirm: () => void;
  onBack: () => void;
}) {
  const { items, printedTotal, noteDiscount, corrections } = props;
  const [draft, setDraft] = useState<Draft | null>(null);
  const [editField, setEditField] = useState<{ field: keyof Totals; text: string } | null>(null);

  const openEdit = (i: Item) =>
    setDraft({ id: i.id, name: i.name, qty: qtyToInput(i.qty), unit: i.unit, unitPrice: centsToInput(i.unitPrice), discount: i.discount ? centsToInput(i.discount) : '' });

  const qtyRaw = draft ? parseDecimal(draft.qty) : null;
  const qty = draft && qtyRaw !== null ? (draft.unit === 'UN' ? Math.round(qtyRaw) : qtyRaw) : 0;
  const unitPrice = draft ? parseMoney(draft.unitPrice) : null;
  const discount = draft ? parseMoney(draft.discount || '0') ?? 0 : 0;
  const gross = unitPrice !== null && qty > 0 ? grossOf(qty, unitPrice) : 0;
  const valid = !!draft && draft.name.trim() !== '' && qty > 0 && unitPrice !== null && unitPrice > 0 && discount <= gross;
  const totals = { printedTotal, noteDiscount };

  const save = () => {
    if (!draft || !valid) return;
    const next: Item = { id: draft.id ?? uid(), name: draft.name.trim(), qty, unit: draft.unit, unitPrice: unitPrice!, discount, total: gross - discount };
    props.onChange(draft.id ? items.map((i) => (i.id === draft.id ? next : i)) : [...items, next], totals);
    setDraft(null);
  };
  const remove = () => {
    if (!draft?.id) return;
    props.onChange(items.filter((i) => i.id !== draft.id), totals);
    setDraft(null);
  };
  const saveField = () => {
    if (!editField) return;
    const v = parseMoney(editField.text || '0');
    if (v === null) return;
    props.onChange(items, { ...totals, [editField.field]: v });
    setEditField(null);
  };

  return (
    <div className="screen white">
      <div className="screen-top" />
      <Nav title="Revisar leitura" onBack={props.onBack} />
      <div className="scroll">
        <div className="items-head" style={{ paddingTop: 12 }}>
          <h1 className="h1">Confira os itens</h1>
          <p className="sub">Corrija o que a leitura errou antes de dividir.</p>
          <div className="chips" style={{ marginTop: 4 }}>
            <span className="chip"><b>{items.length}</b> itens identificados</span>
            <span className="chip"><b>{corrections}</b> {corrections === 1 ? 'correção' : 'correções'}</span>
          </div>
        </div>
        <div className="stack">
          {props.simulated && (
            <DemoBanner>
              <b>Nota de exemplo.</b> Estes itens são de demonstração. Para ler uma nota de verdade, ative a leitura inteligente na tela da câmera.
            </DemoBanner>
          )}
          {items.map((i) => (
            <button key={i.id} className="card review-item" onClick={() => openEdit(i)} aria-label={`Editar ${i.name}`}>
              <div className="info">
                <span className="name">{i.name}</span>
                <span className="small">{qtyLine(i)}</span>
                {i.discount > 0 && <span className="small" style={{ color: 'var(--green-dark)' }}>Desconto −{money(i.discount)}</span>}
              </div>
              <span className="price">{money(i.total)}</span>
              <Pencil size={16} style={{ color: '#8a8ea0' }} />
            </button>
          ))}
          {items.length === 0 && <p className="empty">Nenhum item ainda. Adicione os itens da nota abaixo.</p>}
          <button className="add-btn" onClick={() => setDraft({ name: '', qty: '1', unit: 'UN', unitPrice: '', discount: '' })}>
            <Plus size={20} /> Adicionar item
          </button>
          <div className="card card-pad" style={{ marginTop: 8 }}>
            <div className="kv"><span>Soma dos itens ({countProducts(items)} produtos)</span><span>{money(sumItems(items))}</span></div>
            <div className="kv">
              <span>Desconto geral da nota</span>
              <button className="link-val" onClick={() => setEditField({ field: 'noteDiscount', text: noteDiscount ? centsToInput(noteDiscount) : '' })}>
                {noteDiscount ? `−${money(noteDiscount)}` : 'Nenhum'} <Pencil size={14} />
              </button>
            </div>
            <div className="kv" style={{ color: 'var(--ink)' }}>
              <span>Total impresso na nota</span>
              <button className="link-val" onClick={() => setEditField({ field: 'printedTotal', text: printedTotal ? centsToInput(printedTotal) : '' })}>
                {printedTotal ? money(printedTotal) : 'Não lido'} <Pencil size={14} />
              </button>
            </div>
            {props.printedService > 0 && (
              <p className="info-line">
                A nota traz taxa de serviço de {money(props.printedService)}. Ela não entra como item: no Conta Justa cada pessoa escolhe se paga a taxa sobre o próprio consumo.
              </p>
            )}
          </div>
        </div>
      </div>
      <div className="actions">
        <button className="btn btn-primary" disabled={items.length === 0} onClick={props.onConfirm}>Confirmar itens</button>
        {props.canReprocess && <button className="btn btn-outline" onClick={props.onReprocess}>Reprocessar nota</button>}
      </div>

      {draft && (
        <Modal label={draft.id ? 'Editar item' : 'Adicionar item'} onClose={() => setDraft(null)}>
          <div className="sum-title">{draft.id ? 'Editar item' : 'Adicionar item'}</div>
          <label className="field">Descrição
            <input autoFocus={!draft.id} value={draft.name} onChange={(e) => setDraft({ ...draft, name: e.target.value })} placeholder="Ex.: Suco de laranja" />
          </label>
          <div className="field-row">
            <label className="field">Quantidade
              <input inputMode="decimal" value={draft.qty} onChange={(e) => setDraft({ ...draft, qty: e.target.value })} />
            </label>
            <label className="field" style={{ flex: '0 0 96px' }}>Unidade
              <select value={draft.unit} onChange={(e) => setDraft({ ...draft, unit: e.target.value })}>
                {UNITS.map((u) => <option key={u} value={u}>{u.toLowerCase()}</option>)}
              </select>
            </label>
          </div>
          <div className="field-row">
            <label className="field">Valor unitário (R$)
              <input inputMode="decimal" value={draft.unitPrice} onChange={(e) => setDraft({ ...draft, unitPrice: e.target.value })} placeholder="0,00" />
            </label>
            <label className="field">Desconto (R$)
              <input inputMode="decimal" value={draft.discount} onChange={(e) => setDraft({ ...draft, discount: e.target.value })} placeholder="0,00" />
            </label>
          </div>
          <div className="kv strong" style={{ color: 'var(--ink)' }}>
            <span>Total do item</span>
            <span style={{ color: 'var(--ink)' }}>{valid ? money(gross - discount) : '—'}</span>
          </div>
          <button className="btn btn-primary" disabled={!valid} onClick={save}>Salvar</button>
          {draft.id && <button className="btn btn-outline btn-danger" onClick={remove}><Trash size={20} /> Excluir item</button>}
        </Modal>
      )}

      {editField && (
        <Modal label="Editar valor" onClose={() => setEditField(null)}>
          <div className="sum-title">{editField.field === 'printedTotal' ? 'Total impresso na nota' : 'Desconto geral da nota'}</div>
          <p className="sub">
            {editField.field === 'printedTotal'
              ? 'Usado só para conferir se a soma dos itens bate com a nota.'
              : 'Desconto que vale para a nota toda. Ele é dividido entre os itens, proporcional ao valor de cada um.'}
          </p>
          <label className="field">Valor (R$)
            <input autoFocus inputMode="decimal" value={editField.text} onChange={(e) => setEditField({ ...editField, text: e.target.value })} placeholder="0,00" />
          </label>
          <button className="btn btn-primary" disabled={parseMoney(editField.text || '0') === null} onClick={saveField}>Salvar</button>
        </Modal>
      )}
    </div>
  );
}
