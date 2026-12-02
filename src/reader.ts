// Leitura da nota.
//
// ⚠️ VERSÃO DE DEMONSTRAÇÃO: ainda não há IA conectada. Qualquer foto devolve a nota de exemplo abaixo,
// depois de uma espera que imita o processamento. Para ligar uma IA de verdade, troque o corpo de
// `readReceipt` por uma chamada ao serviço escolhido (que recebe a imagem e devolve a lista de itens
// e o total impresso). Isso exige uma chave de API e tem custo por leitura.

import { Item, uid } from './logic';

export type ReadResult = { items: Item[]; printedTotal: number; simulated: boolean };

export const READER_IS_SIMULATED = true;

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

export async function readReceipt(_photo: string | undefined, onProgress: (p: number) => void): Promise<ReadResult> {
  const steps = 24;
  for (let i = 1; i <= steps; i++) {
    await new Promise((r) => setTimeout(r, 90));
    onProgress(i / steps);
  }
  const items = SAMPLE.map(([name, qty, unitPrice]) => ({ id: uid(), name, qty, unitPrice }));
  return { items, printedTotal: 24890, simulated: true };
}
