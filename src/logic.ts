// Regras de negócio do Conta Justa. Todos os valores em centavos (inteiros) para evitar erros de arredondamento.

export const UNITS = ['UN', 'KG', 'G', 'L', 'ML', 'CX', 'PCT', 'DZ'] as const;

export type Item = {
  id: string;
  name: string;
  qty: number; // quantidade lida na nota (pode ser fracionada, ex.: 0,352 kg)
  unit: string; // UN, KG, L...
  unitPrice: number; // centavos
  discount: number; // desconto do item, centavos (positivo)
  total: number; // valor líquido do item (já com desconto), centavos
};

/** Partes em que um item pode ser dividido entre pessoas: unidades inteiras; peso/volume fracionado vira 1 parte. */
export const sharesOf = (i: Item) => (Number.isInteger(i.qty) && i.qty >= 1 && i.qty <= 999 ? i.qty : 1);

export type Pick = { itemId: string; name: string; qty: number; value: number };

export type Person = {
  id: string;
  mode: 'itens' | 'igual';
  picks: Pick[];
  people: number;
  subtotal: number;
  assigned: number;
  feePct: number;
  fee: number;
  total: number;
  remainderCents: number;
};

export type Session = {
  photo?: string;
  items: Item[];
  noteDiscount: number; // desconto geral da nota (não ligado a um item)
  printedTotal: number; // total impresso na nota (0 = não identificado)
  printedService: number; // taxa de serviço impressa na nota, se houver (só informativa)
  corrections: number;
  remaining: Record<string, number>; // partes ainda não pagas de cada item
  pay: Record<string, number>; // valor a dividir de cada item (com o desconto geral rateado)
  people: Person[];
};

export const EMPTY_SESSION: Session = {
  items: [], noteDiscount: 0, printedTotal: 0, printedService: 0, corrections: 0, remaining: {}, pay: {}, people: [],
};

export const uid = () => Math.random().toString(36).slice(2, 10);

const brl = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });
export const money = (cents: number) => brl.format(cents / 100).replace(/ /g, ' ');
const qtyFmt = new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 3 });
export const fmtQty = (q: number) => qtyFmt.format(q);
export const isUnitary = (i: Item) => i.unit === 'UN' || i.unit === '';

/** "2 × R$ 7,00" ou "0,352 kg × R$ 59,90/kg" */
export const qtyLine = (i: Item) =>
  isUnitary(i) ? `${fmtQty(i.qty)} × ${money(i.unitPrice)}` : `${fmtQty(i.qty)} ${i.unit.toLowerCase()} × ${money(i.unitPrice)}/${i.unit.toLowerCase()}`;

export const grossOf = (qty: number, unitPrice: number) => Math.round(qty * unitPrice);
export const sumItems = (items: Item[]) => items.reduce((s, i) => s + i.total, 0);
export const countProducts = (items: Item[]) => items.reduce((s, i) => s + sharesOf(i), 0);

/** Rateia o desconto geral da nota entre os itens, proporcional ao valor de cada um. */
export function computePay(items: Item[], noteDiscount: number): Record<string, number> {
  const sum = sumItems(items);
  const pay: Record<string, number> = {};
  if (sum <= 0 || noteDiscount <= 0) {
    items.forEach((i) => (pay[i.id] = i.total));
    return pay;
  }
  const d = Math.min(noteDiscount, sum);
  let given = 0;
  items.forEach((i, idx) => {
    const cut = idx === items.length - 1 ? d - given : Math.round((d * i.total) / sum);
    given += cut;
    pay[i.id] = i.total - cut;
  });
  return pay;
}

/** Valor das `r` partes restantes de um item. A diferença entre dois restos dá o valor exato de uma escolha. */
const valueOfRemaining = (s: Session, i: Item, r: number) => Math.round(((s.pay[i.id] ?? i.total) * r) / sharesOf(i));
export const pickValue = (s: Session, i: Item, k: number) => {
  const r = s.remaining[i.id] ?? 0;
  return valueOfRemaining(s, i, r) - valueOfRemaining(s, i, Math.max(0, r - k));
};

export const noteTotal = (s: Session) => s.items.reduce((sum, i) => sum + (s.pay[i.id] ?? i.total), 0);
export const assignedTotal = (s: Session) => s.people.reduce((sum, p) => sum + p.assigned, 0);
export const remainingTotal = (s: Session) => s.items.reduce((sum, i) => sum + valueOfRemaining(s, i, s.remaining[i.id] ?? 0), 0);
export const remainingProducts = (s: Session) => s.items.reduce((sum, i) => sum + (s.remaining[i.id] ?? 0), 0);
export const participants = (s: Session) => s.people.reduce((n, p) => n + p.people, 0);

export const feeFor = (subtotal: number, pct: number) => Math.round((subtotal * pct) / 100);

/** Prepara a sessão para a divisão: saldo cheio e desconto geral rateado. */
export function startSplit(s: Session): Session {
  return { ...s, remaining: Object.fromEntries(s.items.map((i) => [i.id, sharesOf(i)])), pay: computePay(s.items, s.noteDiscount), people: [] };
}

export function personFromPicks(picks: Pick[], feePct: number): Person {
  const subtotal = picks.reduce((s, p) => s + p.value, 0);
  const fee = feeFor(subtotal, feePct);
  return { id: uid(), mode: 'itens', picks, people: 1, subtotal, assigned: subtotal, feePct, fee, total: subtotal + fee, remainderCents: 0 };
}

export function personFromEqualSplit(remaining: number, n: number, feePct: number): Person {
  const subtotal = Math.floor(remaining / n);
  const remainderCents = remaining - subtotal * n;
  const fee = feeFor(subtotal, feePct);
  return { id: uid(), mode: 'igual', picks: [], people: n, subtotal, assigned: remaining, feePct, fee, total: subtotal + fee, remainderCents };
}

export function applyPerson(s: Session, p: Person): Session {
  const remaining = { ...s.remaining };
  if (p.mode === 'igual') {
    for (const id of Object.keys(remaining)) remaining[id] = 0;
  } else {
    for (const pick of p.picks) remaining[pick.itemId] = Math.max(0, (remaining[pick.itemId] ?? 0) - pick.qty);
  }
  return { ...s, remaining, people: [...s.people, p] };
}

export function undoLast(s: Session, snapshotRemaining: Record<string, number>): Session {
  return { ...s, remaining: snapshotRemaining, people: s.people.slice(0, -1) };
}

/** Converte texto digitado ("12,50", "R$ 12.50", "1.234,56") em centavos. */
export function parseMoney(text: string): number | null {
  const n = parseDecimal(text);
  return n === null ? null : Math.round(n * 100);
}

export function parseDecimal(text: string): number | null {
  const clean = text.replace(/[^\d,.-]/g, '');
  if (!clean) return null;
  let normalized = clean;
  if (clean.includes(',')) normalized = clean.replace(/\./g, '').replace(',', '.');
  const n = Number(normalized);
  if (!Number.isFinite(n) || n < 0) return null;
  return n;
}

export const centsToInput = (c: number) => (c / 100).toFixed(2).replace('.', ',');
export const qtyToInput = (q: number) => fmtQty(q).replace(/\./g, '');

export function shareText(s: Session): string {
  const lines = ['Conta Justa — resumo da conta', `Total da nota: ${money(noteTotal(s))}`, `Distribuído: ${money(assignedTotal(s))}`];
  const pending = remainingTotal(s);
  if (pending > 0) lines.push(`Pendente: ${money(pending)}`);
  lines.push('');
  let n = 1;
  for (const p of s.people) {
    if (p.mode === 'igual') {
      lines.push(`${p.people} pessoas (divisão igual): ${money(p.total)} cada`);
      n += p.people;
    } else {
      lines.push(`Pessoa ${n}: ${money(p.total)}${p.fee ? ` (inclui ${p.feePct}% de serviço)` : ''}`);
      n += 1;
    }
  }
  return lines.join('\n');
}
