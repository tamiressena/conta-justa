// Função no servidor da Vercel: recebe a foto da nota, chama a Gemini com a chave guardada
// na variável de ambiente GEMINI_API_KEY e devolve a leitura. Nada é gravado: a foto só passa por aqui.
// Tudo num arquivo só: a Vercel roda este arquivo sozinho, sem importar outros arquivos do app.

export const config = { maxDuration: 60 };

const MAX_BASE64 = 4_000_000; // ~3 MB de imagem (limite da Vercel para o pedido é 4,5 MB)

const json = (status: number, body: unknown) =>
  new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' } });

export async function POST(request: Request): Promise<Response> {
  const key = process.env.GEMINI_API_KEY?.trim();
  if (!key) return json(503, { error: 'sem_chave' });

  // Só aceita pedidos vindos do próprio site (evita que outros sites usem a sua cota da Gemini).
  const origin = request.headers.get('origin');
  const host = request.headers.get('x-forwarded-host') ?? request.headers.get('host');
  if (origin && host && new URL(origin).host !== host) return json(403, { error: 'origem' });

  let body: { image?: string; mime?: string };
  try {
    body = await request.json();
  } catch {
    return json(400, { error: 'pedido' });
  }
  const image = body.image ?? '';
  const mime = body.mime === 'image/png' ? 'image/png' : 'image/jpeg';
  if (!image || image.length > MAX_BASE64 || !/^[A-Za-z0-9+/=]+$/.test(image.slice(0, 200))) return json(400, { error: 'imagem' });

  try {
    const out = await askGemini(key, { base64: image, mime }, AbortSignal.timeout(55_000));
    if (!out.ok) return json(out.status, { error: out.error, detalhe: out.detalhe });
    return json(200, { raw: out.raw });
  } catch (e) {
    console.error('Falha ao chamar a Gemini', e);
    if ((e as Error)?.name !== 'TimeoutError') return json(502, { error: 'servico', detalhe: String((e as Error)?.message ?? e).slice(0, 200) });
    return json(504, { error: 'tempo' });
  }
}

export function GET(): Response {
  return json(process.env.GEMINI_API_KEY ? 200 : 503, { configurada: !!process.env.GEMINI_API_KEY });
}

/* ------------------------------ Gemini ------------------------------ */

const MODELS = ['gemini-3.5-flash', 'gemini-2.5-flash']; // o segundo é reserva, se o primeiro não existir
const ENDPOINT = 'https://generativelanguage.googleapis.com/v1beta/models';
const UNITS = ['UN', 'KG', 'G', 'L', 'ML', 'CX', 'PCT', 'DZ'];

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
          unidade: { type: 'STRING', enum: UNITS },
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


type GeminiOutcome =
  | { ok: true; raw: unknown }
  | { ok: false; error: 'chave' | 'limite' | 'servico' | 'resposta'; status: number; detalhe?: string };

async function askGemini(key: string, image: { base64: string; mime: string }, signal?: AbortSignal): Promise<GeminiOutcome> {
  let res: Response | null = null;
  const ask = (model: string, sharp: boolean) =>
    fetch(`${ENDPOINT}/${model}:generateContent`, {
      method: 'POST',
      signal,
      headers: { 'Content-Type': 'application/json', 'x-goog-api-key': key },
      body: JSON.stringify({
        contents: [{ role: 'user', parts: [{ inline_data: { mime_type: image.mime, data: image.base64 } }, { text: PROMPT }] }],
        generationConfig: {
          temperature: 0,
          responseMimeType: 'application/json',
          responseSchema: SCHEMA,
          // Lê a imagem na resolução mais alta: letras pequenas da nota ficam legíveis.
          ...(sharp ? { mediaResolution: 'MEDIA_RESOLUTION_HIGH' } : {}),
        },
      }),
    });
  for (const model of MODELS) {
    res = await ask(model, true);
    // Se o modelo não aceitar a resolução alta, tenta de novo do jeito padrão.
    if (res.status === 400) {
      const again = await ask(model, false);
      if (again.ok) res = again;
    }
    // Funcionou, ou a chave foi recusada (outro modelo não resolve): para aqui.
    if (res.ok || res.status === 401 || res.status === 403) break;
    // Qualquer outra falha (modelo inexistente, sem cota gratuita para ele, instável): tenta o próximo modelo.
    console.error('Modelo falhou, tentando o próximo', model, res.status);
  }
  if (!res!.ok) {
    let msg = '';
    try {
      const j = await res!.json();
      msg = `${j?.error?.status ?? ''} ${j?.error?.message ?? ''}`;
    } catch { /* corpo vazio */ }
    console.error('Gemini recusou o pedido', res!.status, msg); // aparece nos logs da Vercel
    if (res!.status === 429 || /RESOURCE_EXHAUSTED/.test(msg)) return { ok: false, error: 'limite', status: 429 };
    if (res!.status === 401 || res!.status === 403 || /API_KEY|API key/i.test(msg)) return { ok: false, error: 'chave', status: 500 };
    if (res!.status >= 500) return { ok: false, error: 'servico', status: 502 };
    return { ok: false, error: 'resposta', status: 422, detalhe: `Gemini ${res!.status}: ${msg.trim()}`.slice(0, 240) };
  }
  const body = await res!.json();
  const cand = body?.candidates?.[0];
  const text: string = (cand?.content?.parts ?? []).map((p: { text?: string }) => p.text ?? '').join('');
  try {
    return { ok: true, raw: JSON.parse(text) };
  } catch {
    const why = cand?.finishReason ?? body?.promptFeedback?.blockReason ?? 'sem texto';
    console.error('Resposta da Gemini sem JSON', why, text.slice(0, 200));
    return { ok: false, error: 'resposta', status: 422, detalhe: `Gemini sem resposta válida (${why})` };
  }
}
