// Tela 3 — Revisão da leitura (não desenhada no Figma; segue o visual da tela "Itens")
import { useState } from 'react';
import { Pencil, Plus, Trash } from '../icons';
import { centsToInput, countProducts, Item, itemTotal, money, parseMoney, sumItems, uid } from '../logic';
import { DemoBanner, Modal, Nav } from '../ui';

type Draft = { id?: string; name: string; qty: string; unit: string };

export function Review(props: {
  items: Item[];
  printedTotal: number;
  corrections: number;
  simulated: boolean;
  onChange: (items: Item[], printedTotal: number, corrected: boolean) => void;
  onReprocess: () => void;
  onConfirm: () => void;
  onBack: () => void;
}) {
  const { items, printedTotal, corrections } = props;
  const [draft, setDraft] = useState<Draft | null>(null);
  const [editTotal, setEditTotal] = useState<string | null>(null);

  const openEdit = (i: Item) => setDraft({ id: i.id, name: i.name, qty: String(i.qty), unit: centsToInput(i.unitPrice) });
  const qty = draft ? Math.max(0, Math.floor(Number(draft.qty) || 0)) : 0;
  const unit = draft ? parseMoney(draft.unit) : null;
  const valid = !!draft && draft.name.trim() !== '' && qty >= 1 && unit !== null && unit > 0;

  const save = () => {
    if (!draft || !valid) return;
    const next: Item = { id: draft.id ?? uid(), name: draft.name.trim(), qty, unitPrice: unit! };
    const list = draft.id ? items.map((i) => (i.id === draft.id ? next : i)) : [...items, next];
    props.onChange(list, printedTotal, true);
    setDraft(null);
  };
  const remove = () => {
    if (!draft?.id) return;
    props.onChange(items.filter((i) => i.id !== draft.id), printedTotal, true);
    setDraft(null);
  };
  const saveTotal = () => {
    const v = parseMoney(editTotal ?? '');
    if (v === null) return;
    props.onChange(items, v, true);
    setEditTotal(null);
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
              <b>Leitura simulada.</b> A IA ainda não está conectada, então mostramos uma nota de exemplo. Edite, apague ou adicione itens para testar com a sua conta.
            </DemoBanner>
          )}
          {items.map((i) => (
            <button key={i.id} className="card review-item" onClick={() => openEdit(i)} aria-label={`Editar ${i.name}`}>
              <div className="info">
                <span className="name">{i.name}</span>
                <span className="small">{i.qty} × {money(i.unitPrice)}</span>
              </div>
              <span className="price">{money(itemTotal(i))}</span>
              <Pencil size={16} style={{ color: '#8a8ea0' }} />
            </button>
          ))}
          {items.length === 0 && <p className="empty">Nenhum item. Adicione os itens da nota abaixo.</p>}
          <button className="add-btn" onClick={() => setDraft({ name: '', qty: '1', unit: '' })}>
            <Plus size={20} /> Adicionar item
          </button>
          <div className="card card-pad" style={{ marginTop: 8 }}>
            <div className="kv"><span>Soma dos itens ({countProducts(items)} produtos)</span><span>{money(sumItems(items))}</span></div>
            <div className="kv" style={{ color: 'var(--ink)' }}>
              <span>Total impresso na nota</span>
              <button style={{ color: 'var(--primary)', fontWeight: 500, display: 'flex', gap: 6, alignItems: 'center' }} onClick={() => setEditTotal(centsToInput(printedTotal))}>
                {money(printedTotal)} <Pencil size={14} />
              </button>
            </div>
          </div>
        </div>
      </div>
      <div className="actions">
        <button className="btn btn-primary" disabled={items.length === 0} onClick={props.onConfirm}>Confirmar itens</button>
        <button className="btn btn-outline" onClick={props.onReprocess}>Reprocessar nota</button>
      </div>

      {draft && (
        <Modal label={draft.id ? 'Editar item' : 'Adicionar item'} onClose={() => setDraft(null)}>
          <div className="sum-title">{draft.id ? 'Editar item' : 'Adicionar item'}</div>
          <label className="field">Nome
            <input autoFocus={!draft.id} value={draft.name} onChange={(e) => setDraft({ ...draft, name: e.target.value })} placeholder="Ex.: Suco de laranja" />
          </label>
          <div className="field-row">
            <label className="field">Quantidade
              <input inputMode="numeric" value={draft.qty} onChange={(e) => setDraft({ ...draft, qty: e.target.value.replace(/\D/g, '') })} />
            </label>
            <label className="field">Valor unitário (R$)
              <input inputMode="decimal" value={draft.unit} onChange={(e) => setDraft({ ...draft, unit: e.target.value })} placeholder="0,00" />
            </label>
          </div>
          <div className="kv strong" style={{ color: 'var(--ink)' }}>
            <span>Total do item</span>
            <span style={{ color: 'var(--ink)' }}>{valid ? money(qty * unit!) : '—'}</span>
          </div>
          <button className="btn btn-primary" disabled={!valid} onClick={save}>Salvar</button>
          {draft.id && (
            <button className="btn btn-outline btn-danger" onClick={remove}><Trash size={20} /> Excluir item</button>
          )}
        </Modal>
      )}

      {editTotal !== null && (
        <Modal label="Total impresso na nota" onClose={() => setEditTotal(null)}>
          <div className="sum-title">Total impresso na nota</div>
          <p className="sub">Usado só para conferir se a soma dos itens bate com a nota.</p>
          <label className="field">Valor (R$)
            <input autoFocus inputMode="decimal" value={editTotal} onChange={(e) => setEditTotal(e.target.value)} />
          </label>
          <button className="btn btn-primary" disabled={parseMoney(editTotal) === null} onClick={saveTotal}>Salvar</button>
        </Modal>
      )}
    </div>
  );
}
