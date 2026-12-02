// Regras de negócio do Conta Justa. Todos os valores em centavos (inteiros) para evitar erros de arredondamento.

export type Item = {
  id: string;
  name: string;
  qty: number; // quantidade total na nota
  unitPrice: number; // centavos
};

export type Pick = { itemId: string; name: string; qty: number; unitPrice: number };

export type Person = {
  id: string;
  mode: 'itens' | 'igual';
  picks: Pick[]; // modo itens
  people: number; // modo igual: quantas pessoas dividiram (1 no modo itens)
  subtotal: number; // valor de itens atribuído (por pessoa no modo igual)
  assigned: number; // total que sai do saldo da nota (subtotal × pessoas, no modo igual)
  feePct: number; // 0 quando sem taxa
  fee: number; // por pessoa
  total: number; // por pessoa
  remainderCents: number; // modo igual: centavos que sobram da divisão (alguns pagam 1 centavo a mais)
};

export type Session = {
  photo?: string;
  items: Item[];
  printedTotal: number; // total impresso na nota (lido pela IA ou digitado)
  corrections: number;
  remaining: Record<string, number>; // quantidade ainda não paga de cada item
  people: Person[];
};

export const uid = () => Math.random().toString(36).slice(2, 10);

const brl = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });
export const money = (cents: number) => brl.format(cents / 100).replace(/ /g, ' ');

export const itemTotal = (i: { qty: number; unitPrice: number }) => i.qty * i.unitPrice;
export const sumItems = (items: Item[]) => items.reduce((s, i) => s + itemTotal(i), 0);
export const countProducts = (items: Item[]) => items.reduce((s, i) => s + i.qty, 0);

export const noteTotal = (s: Session) => sumItems(s.items);
export const assignedTotal = (s: Session) => s.people.reduce((sum, p) => sum + p.assigned, 0);
export const remainingTotal = (s: Session) =>
  s.items.reduce((sum, i) => sum + (s.remaining[i.id] ?? 0) * i.unitPrice, 0);
export const remainingProducts = (s: Session) =>
  s.items.reduce((sum, i) => sum + (s.remaining[i.id] ?? 0), 0);
export const participants = (s: Session) => s.people.reduce((n, p) => n + p.people, 0);

export const feeFor = (subtotal: number, pct: number) => Math.round((subtotal * pct) / 100);

/** Calcula para uma pessoa a partir dos itens marcados. */
export function personFromPicks(picks: Pick[], feePct: number): Person {
  const subtotal = picks.reduce((s, p) => s + p.qty * p.unitPrice, 0);
  const fee = feeFor(subtotal, feePct);
  return {
    id: uid(),
    mode: 'itens',
    picks,
    people: 1,
    subtotal,
    assigned: subtotal,
    feePct,
    fee,
    total: subtotal + fee,
    remainderCents: 0,
  };
}

/** Divide igualmente o saldo restante da nota entre N pessoas. */
export function personFromEqualSplit(remaining: number, n: number, feePct: number): Person {
  const subtotal = Math.floor(remaining / n);
  const remainderCents = remaining - subtotal * n;
  const fee = feeFor(subtotal, feePct);
  return {
    id: uid(),
    mode: 'igual',
    picks: [],
    people: n,
    subtotal,
    assigned: remaining,
    feePct,
    fee,
    total: subtotal + fee,
    remainderCents,
  };
}

/** Aplica o pagamento de uma pessoa: tira do saldo os itens pagos. */
export function applyPerson(s: Session, p: Person): Session {
  const remaining = { ...s.remaining };
  if (p.mode === 'igual') {
    for (const id of Object.keys(remaining)) remaining[id] = 0;
  } else {
    for (const pick of p.picks) remaining[pick.itemId] = Math.max(0, (remaining[pick.itemId] ?? 0) - pick.qty);
  }
  return { ...s, remaining, people: [...s.people, p] };
}

/** Desfaz o último cálculo (usado pelo botão voltar na tela de resultado). */
export function undoLast(s: Session, snapshotRemaining: Record<string, number>): Session {
  return { ...s, remaining: snapshotRemaining, people: s.people.slice(0, -1) };
}

export function freshRemaining(items: Item[]): Record<string, number> {
  return Object.fromEntries(items.map((i) => [i.id, i.qty]));
}

/** Converte texto digitado ("12,50", "R$ 12.50") em centavos. */
export function parseMoney(text: string): number | null {
  const clean = text.replace(/[^\d,.-]/g, '');
  if (!clean) return null;
  let normalized = clean;
  if (clean.includes(',')) normalized = clean.replace(/\./g, '').replace(',', '.');
  const n = Number(normalized);
  if (!Number.isFinite(n) || n < 0) return null;
  return Math.round(n * 100);
}

export const centsToInput = (c: number) => (c / 100).toFixed(2).replace('.', ',');

export function shareText(s: Session): string {
  const lines = [
    'Conta Justa — resumo da conta',
    `Total da nota: ${money(noteTotal(s))}`,
    `Distribuído: ${money(assignedTotal(s))}`,
  ];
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
