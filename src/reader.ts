// Leitura inteligente da nota: o app envia a foto para a função do servidor (api/ler-nota.ts),
// que chama a Gemini com a chave guardada na Vercel. A chave nunca fica no celular nem no código.
//
// Privacidade: nada da nota é gravado. Atenção: no plano GRATUITO da Gemini, o Google pode usar o
// conteúdo enviado para melhorar os produtos dele.

import { grossOf, Item, uid, UNITS } from './logic';

const API_URL = '/api/ler-nota';
const TIMEOUT_MS = 65_000;

export type ReadResult = {
  items: Item[];
  printedTotal: number;
  noteDiscount: number;
  printedService: number;
  simulated: boolean;
};

export type FailKind = 'config' | 'limite' | 'rede' | 'tempo' | 'servico' | 'resposta';
export class ReadError extends Error {
  constructor(public kind: FailKind, message: string) {
    super(message);
  }
}
export class IllegibleError extends Error {
  constructor(public reason: 'ilegivel' | 'nao_e_nota', public detail: string) {
    super(detail);
  }
}

/* ------------------------------ imagem ------------------------------ */
/**
 * Prepara a foto para envio: mantém resolução alta (lado maior até 3000 px) para as letras pequenas
 * da nota continuarem legíveis, e só comprime mais se passar do limite de tamanho do servidor.
 */
export async function prepareImage(dataUrl: string): Promise<{ base64: string; mime: string }> {
  const img = new Image();
  img.src = dataUrl;
  await img.decode();
  if (Math.min(img.naturalWidth, img.naturalHeight) < 200) {
    throw new IllegibleError('ilegivel', 'A imagem é pequena demais para ler os itens.');
  }
  const LIMIT = 3_800_000; // tamanho máximo aceito pela função do servidor (base64)
  const tries: Array<[number, number]> = [[3000, 0.92], [3000, 0.85], [2400, 0.85], [2000, 0.8]];
  let out = '';
  for (const [max, quality] of tries) {
    const scale = Math.min(1, max / Math.max(img.naturalWidth, img.naturalHeight));
    const w = Math.round(img.naturalWidth * scale);
    const h = Math.round(img.naturalHeight * scale);
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    const ctx = c.getContext('2d')!;
    ctx.fillStyle = '#fff';
    ctx.fillRect(0, 0, w, h);
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(img, 0, 0, w, h);
    out = c.toDataURL('image/jpeg', quality).split(',')[1];
    if (out.length <= LIMIT) break;
  }
  return { base64: out, mime: 'image/jpeg' };
}

/* ------------------------------ resposta da IA ------------------------------ */

type RawItem = { descricao?: string; quantidade?: number; unidade?: string; valor_unitario?: number; valor_total?: number; desconto?: number };
type RawResult = {
  status?: string;
  motivo?: string;
  itens?: RawItem[];
  taxa_servico_impressa?: number;
  desconto_total_nota?: number;
  valor_total_nota?: number;
};

const cents = (n: unknown) => (typeof n === 'number' && Number.isFinite(n) && n > 0 ? Math.round(n * 100) : 0);

/** Converte a resposta da IA em itens do app, com checagens de bom senso. Exportada para testes. */
export function toResult(raw: RawResult): ReadResult {
  if (raw.status === 'nao_e_nota') throw new IllegibleError('nao_e_nota', raw.motivo || 'A imagem não parece ser uma nota fiscal.');
  const items: Item[] = [];
  for (const r of raw.itens ?? []) {
    const name = (r.descricao ?? '').trim();
    let qty = typeof r.quantidade === 'number' && r.quantidade > 0 ? r.quantidade : 1;
    const unit = UNITS.includes((r.unidade ?? '').toUpperCase() as (typeof UNITS)[number]) ? r.unidade!.toUpperCase() : 'UN';
    let unitPrice = cents(r.valor_unitario);
    let gross = cents(r.valor_total);
    const discount = cents(r.desconto);
    if (!name || (gross === 0 && unitPrice === 0)) continue;
    if (unit === 'UN') qty = Math.max(1, Math.round(qty));
    if (gross === 0) gross = grossOf(qty, unitPrice);
    if (unitPrice === 0) unitPrice = Math.round(gross / qty);
    items.push({ id: uid(), name, qty, unit, unitPrice, discount: Math.min(discount, gross), total: Math.max(0, gross - discount) });
  }
  if (raw.status === 'ilegivel' || items.length === 0) {
    throw new IllegibleError('ilegivel', raw.motivo || 'Não foi possível identificar os itens nesta foto.');
  }
  return {
    items,
    printedTotal: cents(raw.valor_total_nota),
    noteDiscount: cents(raw.desconto_total_nota),
    printedService: cents(raw.taxa_servico_impressa),
    simulated: false,
  };
}

const MESSAGES: Record<string, [FailKind, string]> = {
  sem_chave: ['config', 'A leitura inteligente ainda não foi configurada no servidor. Cadastre a chave da Gemini na Vercel.'],
  chave: ['config', 'A chave da Gemini cadastrada na Vercel foi recusada. Confira se ela foi copiada inteira.'],
  limite: ['limite', 'O limite gratuito de leituras da Gemini foi atingido. Tente de novo em alguns minutos.'],
  servico: ['servico', 'O serviço da Gemini está instável agora. Tente de novo em instantes.'],
  tempo: ['tempo', 'A leitura demorou demais. Tente de novo.'],
  imagem: ['resposta', 'A imagem é grande demais ou está num formato que não dá para ler. Tente outra foto.'],
};

/** Lê a nota. `onStage` informa a etapa: 'enviando' (preparando e enviando a foto) e 'processando' (IA lendo). */
export async function readReceipt(
  photo: string,
  onStage: (stage: 'enviando' | 'processando') => void,
  signal: AbortSignal,
): Promise<ReadResult> {
  onStage('enviando');
  const image = await prepareImage(photo);

  const timeout = new AbortController();
  const timer = setTimeout(() => timeout.abort(), TIMEOUT_MS);
  const onAbort = () => timeout.abort();
  signal.addEventListener('abort', onAbort);
  const stageTimer = setTimeout(() => onStage('processando'), 900);

  try {
    const res = await fetch(API_URL, {
      method: 'POST',
      signal: timeout.signal,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ image: image.base64, mime: image.mime }),
    });
    clearTimeout(stageTimer);
    onStage('processando');
    let body: { raw?: RawResult; error?: string; detalhe?: string } = {};
    try {
      body = await res.json();
    } catch { /* resposta sem JSON: o app não está rodando no servidor */ }
    if (!res.ok || !body.raw) {
      const known = body.error ? MESSAGES[body.error] : undefined;
      const extra = body.detalhe ? ` (Detalhe: ${body.detalhe})` : '';
      if (known) throw new ReadError(known[0], known[1] + extra);
      if (res.status === 404 || !body.error) throw new ReadError('config', notOnServer());
      throw new ReadError('resposta', 'A Gemini não conseguiu processar esta imagem.' + extra);
    }
    return toResult(body.raw);
  } catch (e) {
    if (e instanceof ReadError || e instanceof IllegibleError) throw e;
    if (signal.aborted) throw e; // cancelado pela pessoa
    if (timeout.signal.aborted) throw new ReadError('tempo', 'A leitura demorou demais. Verifique a internet e tente de novo.');
    if (location.protocol === 'file:' || isEmbedded()) throw new ReadError('config', notOnServer());
    throw new ReadError('rede', 'Sem conexão com o serviço de leitura. Verifique a internet e tente de novo.');
  } finally {
    clearTimeout(stageTimer);
    clearTimeout(timer);
    signal.removeEventListener('abort', onAbort);
  }
}

function isEmbedded() {
  try {
    return window.self !== window.top;
  } catch {
    return true;
  }
}
const notOnServer = () => 'A leitura inteligente só funciona no site publicado na Vercel. Aqui, digite os itens.';

/* ------------------------------ nota de exemplo ------------------------------ */

const SAMPLE: Array<[string, number, number]> = [
  ['Coca-Cola Lata', 3, 700],
  ['Água com Gás', 2, 500],
  ['Suco de Laranja', 1, 990],
  ['Chope Pilsen 300ml', 3, 1200],
  ['Hambúrguer Artesanal', 2, 3490],
  ['Batata Frita Grande', 1, 2200],
  ['Salada Caesar', 1, 2490],
  ['Pão de Alho', 1, 990],
  ['Pudim', 1, 1290],
  ['Café Expresso', 1, 600],
  ['Água sem Gás', 1, 500],
  ['Petit Gâteau', 1, 2150],
];

export async function readSample(onStage: (stage: 'enviando' | 'processando') => void): Promise<ReadResult> {
  onStage('enviando');
  await new Promise((r) => setTimeout(r, 700));
  onStage('processando');
  await new Promise((r) => setTimeout(r, 1400));
  const items = SAMPLE.map(([name, qty, unitPrice]) => ({ id: uid(), name, qty, unit: 'UN', unitPrice, discount: 0, total: qty * unitPrice }));
  return { items, printedTotal: 24890, noteDiscount: 0, printedService: 0, simulated: true };
}
