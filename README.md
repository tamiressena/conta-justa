# Conta Justa — app (primeira versão)

App para dividir a conta do restaurante a partir da foto da nota. Feito a partir das telas do Figma
"Conta Justa — Telas mobile" (página Oficial) e do documento "Projeto de Aplicativo.docx".

## Como abrir

- **Mais fácil:** abra o arquivo `Conta Justa.html` (nesta pasta) no navegador do celular ou do computador.
  É um arquivo único, funciona sem internet.
- No computador ele aparece dentro de uma moldura de celular; no celular ocupa a tela toda.

## O que já funciona

1. Captura: câmera ao vivo quando o navegador permite; senão, os botões abrem a câmera/galeria do sistema.
   "Testar com uma nota de exemplo" pula a foto.
2. Processamento ("Analisando sua nota…").
3. Revisão: editar, excluir e adicionar itens; editar o total impresso; reprocessar; contador de correções.
4. Resumo da nota: confere se a soma dos itens bate com o total impresso e mostra o controle da divisão.
5. Itens: cada pessoa marca o que consumiu e quantas unidades; taxa de serviço liga/desliga com percentual
   (10% sugerido) calculada só sobre o consumo dela; modo "Dividir igualmente".
6. Resultado: valor a pagar, composição, detalhamento, quanto da nota já foi atribuído e quanto falta.
   A seta de voltar desfaz o cálculo dessa pessoa.
7. Resumo final: conta concluída (ou com saldo pendente), indicadores e compartilhar resumo.

Itens pagos somem para a próxima pessoa. Nada é salvo: fechou a página ou tocou em "Nova nota", tudo é apagado.

## ⚠️ O que ainda é simulado

**A leitura por IA ainda não está ligada.** Qualquer foto devolve uma nota de exemplo (12 itens, R$ 248,90).
O código da leitura fica em `src/reader.ts`. Ligar uma IA de verdade precisa de uma chave de API de um serviço
(por exemplo, um modelo de visão) e tem custo por nota lida.

## Decisões que tomei (confirme ou ajuste)

- **Quantidade parcial:** como no Figma, a pessoa pode pegar só parte de um item (ex.: 2 de 4 Coca-Colas).
  O resto continua disponível para os próximos.
- **Dividir igualmente** divide o que **ainda falta pagar** (não a nota inteira) e encerra a nota.
  Se a divisão não for exata, alguns pagam R$ 0,01 a mais. A taxa de serviço, se ligada, vale para cada parte.
- **Total da nota** usado na divisão é a soma dos itens revisados; o total impresso serve só para conferência.
- A taxa de serviço não entra no "já atribuído" (ela é um extra de cada pessoa, não um item da nota).
- As telas 2, 3 e 4 do documento (processamento, revisão, resumo da nota) e os controles de taxa e de
  dividir igualmente não estavam no Figma; desenhei no mesmo estilo das telas existentes.
- Os ícones foram redesenhados no mesmo estilo (traço de 2px), pois não consegui baixar os arquivos do Figma.

## Para quem for programar

React + TypeScript + Vite, CSS puro (sem bibliotecas de interface). Valores em centavos (`src/logic.ts`).

```
npm install
npm run dev      # servidor local (abre também no celular na mesma rede)
npm run build    # gera dist/index.html, arquivo único
```

Telas em `src/screens/`, regras de cálculo em `src/logic.ts`, estilos em `src/styles.css`.
