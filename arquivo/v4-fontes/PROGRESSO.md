# Progresso da madrugada · versão 4

Checklist para retomar se a tarefa parar no meio. Limite: 12:15 de 22/12.

## Marcos

- [x] **0. Proteção.** `Boteco-v3.html` é cópia idêntica da v3 (SHA-256 f652582d…). `Boteco.html`, v1 e v2 intactos. Fontes, testes e medições da v3 em `arquivo/v3-fontes/`. O build novo só escreve `Quarteirao.html`.
- [x] **1. Quarteirão jogável.** Boteco, padaria, farmácia, mercado, praça, beco, duas calçadas e rua.
- [x] **1b. Retorno do Igor.** Golpe rápido como padrão, caos médio e caos intenso opcionais, comparáveis com a v3 na mesma rodada.
- [x] **1c. Perigos.** Vidraças, botijões e um carro por vez.
- [x] **2. Ferramentas para avaliar o feeling.** Voltar, avançar, acontecimentos, repetir lance, código de teste, favoritos, busca.
- [x] **2b. Pixel art.** Estilo opcional em Ajustes, Aparência, ou tecla O. O visual original continua padrão.
- [x] **3. Auditoria, relatório, rodadas escolhidas, roteiro de 10 minutos, desempenho e estabilidade.**
- [x] **4. Extras.** Câmera automática, lados A e B, participantes, soma das rodadas e tela limpa para gravar.

## Como retomar

1. `cd boteco`, depois `npm test`. `testes/ouro.test.ts` compara o boteco com o código arquivado da v3; `testes/bairro.test.ts` confere o quarteirão.
2. `npm run build` gera `../Quarteirao.html`.
3. `npm run navegador` confere o HTML final no Edge.
4. Se mudar uma regra da simulação, rode de novo `npm run auditar`, refaça as rodadas escolhidas com `npm run escolher` e gere `npm run relatorio` e `npm run roteiro`. `testes/favoritos.test.ts` acusa código vencido.

## Último teste válido

22/12, 07:00, sobre o `Quarteirao.html` entregue:

- 74 testes de regras, entre eles 47 rodadas do boteco e do pátio idênticas às da versão 3.
- Testes de navegador do boteco e do quarteirão, sem rede e sem erro no console.
- 392 rodadas auditadas, nenhum erro e ninguém preso. Voltar no tempo e seguir deu sempre o mesmo resultado nas rodadas longas o bastante para conferir.
- 25 trocas de rodada, lugar e estilo sem acumular memória.

## Fica para o Igor julgar

O `Roteiro-10-minutos.html` tem as perguntas. As maiores: tempo do golpe, qual caos é o normal e se o pixel art fica.

## Pendente

- O carro capotar numa rodada normal. O fenômeno existe e foi testado, mas não apareceu em mais de 700 rodadas.
- Animação em poucos quadros para o pixel art.
- Cadeira de rodas, escada, tiroteio e bombeiros continuam só como ideias em `GAME_DESIGN.md`.
