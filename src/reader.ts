// Leitura inteligente da nota com a Gemini API (Google).
//
// Privacidade: a foto vai direto do celular para a Gemini e não é guardada pelo app. A chave fica só
// na memória da aba (sessionStorage): fechou a aba, ela some. Atenção: no plano GRATUITO da Gemini,
// o Google pode usar o conteúdo enviado para melhorar os produtos dele.

import { grossOf, Item, uid, UNITS } from './logic';

export const DEFAULT_MODEL = 'gemini-3.5-flash';
const FALLBACK_MODEL = 'gemini-2.5-flash';
const ENDPOINT = 'https://generativelanguage.googleapis.com/v1beta/models';
const TIMEOUT_MS = 60_000;

export type ReadResult = {
  items: Item[];
  printedTotal: number;
  noteDiscount: number;
  printedService: number;
  simulated: boolean;
};

export type FailKind = 'chave' | 'limite' | 'rede' | 'tempo' | 'servico' | 'resposta';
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

/* ------------------------------ chave da API ------------------------------ */

const KEY_STORAGE = 'cj-gemini-key';
let memoryKey: string | null = null;

export function getApiKey(): string | null {
  if (memoryKey) return memoryKey;
  try {
    const k = sessionStorage.getItem(KEY_STORAGE);
    if (k) return (memoryKey = k);
  } catch { /* armazenamento indisponível */ }
  const fromBuild = (import.meta.env.VITE_GEMINI_API_KEY as string | undefined)?.trim();
  return fromBuild || null;
}

export function setApiKey(k: string | null) {
  memoryKey = k?.trim() || null;
  try {
    if (memoryKey) sessionStorage.setItem(KEY_STORAGE, memoryKey);
    else sessionStorage.removeItem(KEY_STORAGE);
  } catch { /* ignora */ }
}

/* ------------------------------ imagem ------------------------------ */

/** Reduz a foto (lado maior até 2000 px, JPEG) para enviar mais rápido e gastar menos cota. */
export async function prepareImage(dataUrl: string): Promise<{ base64: string; mime: string }> {
  const img = new Image();
  img.src = dataUrl;
  await img.decode();
  const max = 2000;
  const scale = Math.min(1, max / Math.max(img.naturalWidth, img.naturalHeight));
  const w = Math.round(img.naturalWidth * scale);
  const h = Math.round(img.naturalHeight * scale);
  if (Math.min(w, h) < 200) throw new IllegibleError('ilegivel', 'A imagem é pequena demais para ler os itens.');
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#fff';
  ctx.fillRect(0, 0, w, h);
  ctx.drawImage(img, 0, 0, w, h);
  const out = c.toDataURL('image/jpeg', 0.85);
  return { base64: out.split(',')[1], mime: 'image/jpeg' };
}

/* ------------------------------ pedido à IA ------------------------------ */

const PROMPT = `Você lê fotos de notas fiscais, cupons fiscais (NFC-e/SAT) e comandas de bares e restaurantes do Brasil.
Extraia SOMENTE os produtos consumidos/comprados.

Regras:
- "descricao": nome do produto como aparece, corrigindo só abreviações óbvias (ex.: "REFRIG LT COCA" -> "Refrigerante Coca-Cola Lata"). Não invente produtos.
- "quantidade": número (use ponto decimal). Em itens por peso/volume, a quantidade fracionada (ex.: 0.352).
- "unidade": UN, KG, G, L, ML, CX, PCT ou DZ. Se não aparecer, UN.
- "valor_unitario" e "valor_total": em reais, número com ponto decimal (R$ 12,50 -> 12.5). "valor_total" é o valor da linha ANTES do desconto.
- "desconto": desconto aplicado ao item (linhas como "DESC", "DESCONTO ITEM" logo abaixo do item), em reais positivos; 0 se não houver.
- Se uma linha de cancelamento anular um item, não inclua o item.
- NÃO inclua como item: taxa de serviço/10%/gorjeta, couvert artístico, troco, forma de pagamento, tributos aproximados (Lei 12.741), CPF/CNPJ, chave de acesso, subtotal, total.
- "taxa_servico_impressa": valor da taxa de serviço/gorjeta impressa na nota, se houver; 0 se não houver.
- "desconto_total_nota": desconto geral da nota que NÃO esteja ligado a um item específico; 0 se não houver.
- "valor_total_nota": valor total a pagar impresso na nota; 0 se não for possível ler.
- "status": "ok" se conseguiu ler os itens; "ilegivel" se a foto está borrada, escura, cortada ou ilegível demais para confiar nos valores; "nao_e_nota" se a imagem não é uma nota/cupom/comanda.
- "motivo": quando o status não for "ok", explique em uma frase curta, em português, o que impediu a leitura.
Responda apenas com o JSON.`;

const SCHEMA = {
  type: 'OBJECT',
  properties: {
    status: { type: 'STRING', enum: ['ok', 'ilegivel', 'nao_e_nota'] },
    motivo: { type: 'STRING' },
    itens: {
      type: 'ARRAY',
      items: {
        type: 'OBJECT',
        properties: {
          descricao: { type: 'STRING' },
          quantidade: { type: 'NUMBER' },
          unidade: { type: 'STRING', enum: [...UNITS] },
          valor_unitario: { type: 'NUMBER' },
          valor_total: { type: 'NUMBER' },
          desconto: { type: 'NUMBER' },
        },
        required: ['descricao', 'quantidade', 'unidade', 'valor_unitario', 'valor_total', 'desconto'],
      },
    },
    taxa_servico_impressa: { type: 'NUMBER' },
    desconto_total_nota: { type: 'NUMBER' },
    valor_total_nota: { type: 'NUMBER' },
  },
  required: ['status', 'itens', 'valor_total_nota', 'desconto_total_nota', 'taxa_servico_impressa'],
};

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

async function callGemini(model: string, key: string, image: { base64: string; mime: string }, signal: AbortSignal): Promise<Response> {
  return fetch(`${ENDPOINT}/${model}:generateContent`, {
    method: 'POST',
    signal,
    headers: { 'Content-Type': 'application/json', 'x-goog-api-key': key },
    body: JSON.stringify({
      contents: [{ role: 'user', parts: [{ inline_data: { mime_type: image.mime, data: image.base64 } }, { text: PROMPT }] }],
      generationConfig: { temperature: 0, responseMimeType: 'application/json', responseSchema: SCHEMA },
    }),
  });
}

async function errorFrom(res: Response): Promise<ReadError> {
  let msg = '';
  try {
    const j = await res.json();
    msg = `${j?.error?.status ?? ''} ${j?.error?.message ?? ''}`;
  } catch { /* corpo vazio */ }
  if (res.status === 429 || /RESOURCE_EXHAUSTED/.test(msg)) return new ReadError('limite', 'O limite gratuito de leituras da Gemini foi atingido. Tente de novo em alguns minutos.');
  if (res.status === 401 || res.status === 403 || /API_KEY|API key/i.test(msg)) return new ReadError('chave', 'A chave da Gemini foi recusada. Confira se ela foi copiada inteira.');
  if (res.status >= 500) return new ReadError('servico', 'O serviço da Gemini está instável agora. Tente de novo em instantes.');
  return new ReadError('resposta', 'A Gemini não conseguiu processar esta imagem.');
}

/**
 * Lê a nota. `onStage` informa a etapa: 'enviando' (preparando e enviando a foto) e 'processando' (IA lendo).
 */
export async function readReceipt(
  photo: string,
  onStage: (stage: 'enviando' | 'processando') => void,
  signal: AbortSignal,
): Promise<ReadResult> {
  const key = getApiKey();
  if (!key) throw new ReadError('chave', 'Falta a chave da Gemini.');

  onStage('enviando');
  const image = await prepareImage(photo);

  const timeout = new AbortController();
  const timer = setTimeout(() => timeout.abort(), TIMEOUT_MS);
  const onAbort = () => timeout.abort();
  signal.addEventListener('abort', onAbort);

  try {
    // A resposta só começa a chegar depois que a imagem foi recebida; avisamos a etapa de processamento logo após o envio.
    const stageTimer = setTimeout(() => onStage('processando'), 900);
    let res: Response;
    try {
      res = await callGemini(DEFAULT_MODEL, key, image, timeout.signal);
      if (res.status === 404) res = await callGemini(FALLBACK_MODEL, key, image, timeout.signal);
    } finally {
      clearTimeout(stageTimer);
    }
    onStage('processando');
    if (!res.ok) throw await errorFrom(res);

    const body = await res.json();
    const cand = body?.candidates?.[0];
    if (!cand) {
      if (body?.promptFeedback?.blockReason) throw new ReadError('resposta', 'A Gemini recusou esta imagem.');
      throw new ReadError('resposta', 'A Gemini não devolveu uma leitura.');
    }
    const text: string = (cand.content?.parts ?? []).map((p: { text?: string }) => p.text ?? '').join('');
    let raw: RawResult;
    try {
      raw = JSON.parse(text);
    } catch {
      throw new ReadError('resposta', 'A resposta da leitura veio incompleta.');
    }
    return toResult(raw);
  } catch (e) {
    if (e instanceof ReadError || e instanceof IllegibleError) throw e;
    if (signal.aborted) throw e; // cancelado pela pessoa
    if (timeout.signal.aborted) throw new ReadError('tempo', 'A leitura demorou demais. Verifique a internet e tente de novo.');
    let embedded = false;
    try { embedded = window.self !== window.top; } catch { embedded = true; }
    throw new ReadError(
      'rede',
      embedded
        ? 'Esta prévia não tem acesso à internet para falar com a Gemini. Abra o arquivo "Conta Justa.html" no navegador para usar a leitura real.'
        : 'Sem conexão com o serviço de leitura. Verifique a internet e tente de novo.',
    );
  } finally {
    clearTimeout(timer);
    signal.removeEventListener('abort', onAbort);
  }
}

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
