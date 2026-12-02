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
2. Leitura pela IA, com as etapas de envio, processamento e resultado (veja abaixo).
3. Revisão: editar, excluir e adicionar itens; editar o total impresso; reprocessar; contador de correções.
4. Resumo da nota: confere se a soma dos itens bate com o total impresso e mostra o controle da divisão.
5. Itens: cada pessoa marca o que consumiu e quantas unidades; taxa de serviço liga/desliga com percentual
   (10% sugerido) calculada só sobre o consumo dela; modo "Dividir igualmente".
6. Resultado: valor a pagar, composição, detalhamento, quanto da nota já foi atribuído e quanto falta.
   A seta de voltar desfaz o cálculo dessa pessoa.
7. Resumo final: conta concluída (ou com saldo pendente), indicadores e compartilhar resumo.

Itens pagos somem para a próxima pessoa. Nada é salvo: fechou a página ou tocou em "Nova nota", tudo é apagado.

## Leitura inteligente (Gemini)

A foto da nota é lida pela **Gemini API** do Google (plano gratuito). A IA devolve, para cada item:
descrição, quantidade, unidade (un, kg, l…), valor unitário, valor total e desconto; e, da nota:
desconto geral, taxa de serviço impressa e valor total.

Estados da jornada: captura → envio da imagem → processamento pela IA → leitura concluída,
ou **falha na leitura** (sem internet, limite gratuito atingido, chave recusada, demora) ou **imagem ilegível**
(foto borrada/cortada ou que não é uma nota). Em toda falha dá para tentar de novo, tirar outra foto ou digitar os itens.

**Como ativar:** crie uma chave gratuita em https://aistudio.google.com/apikey e, no app, toque em "Ativar IA"
(na tela da câmera) e cole a chave.

**Dados temporários:** nada da nota é gravado. A foto e os itens ficam só na memória da aba e somem ao fechar o app
ou tocar em "Nova nota". A chave fica só na aba (sessionStorage) e também some ao fechar.
Atenção: no plano **gratuito** da Gemini o Google pode usar o conteúdo enviado para melhorar os produtos dele
(no plano pago, não). Evite fotografar notas com CPF.

**Onde funciona:** no arquivo `Conta Justa.html` aberto no navegador, ou com `npm run dev`. A prévia publicada
dentro do Claude não acessa a internet, então lá só funciona a nota de exemplo.

**Por que a chave não vai no código:** este é um app só de navegador. Qualquer chave embutida no build fica
visível para quem abrir o app. Para publicar o app para outras pessoas, o próximo passo é um pequeno servidor
(ex.: função na Vercel/Cloudflare) que guarde a chave e repasse a foto para a Gemini.

Modelo usado: `gemini-3.5-flash` (troca automática para `gemini-2.5-flash` se não estiver disponível),
em `src/reader.ts`.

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
- Itens vendidos por peso/volume (ex.: 0,352 kg) não se dividem em unidades: uma pessoa fica com o item inteiro.
- Desconto geral da nota é dividido entre os itens, proporcional ao valor de cada um.
- Taxa de serviço impressa na nota não vira item; cada pessoa decide a sua no app.

## Para quem for programar

React + TypeScript + Vite, CSS puro (sem bibliotecas de interface). Valores em centavos (`src/logic.ts`).

```
npm install
npm run dev      # servidor local (abre também no celular na mesma rede)
npm run build    # gera dist/index.html, arquivo único
```

Telas em `src/screens/`, regras de cálculo em `src/logic.ts`, estilos em `src/styles.css`.
