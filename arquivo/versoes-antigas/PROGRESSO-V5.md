# Progresso da versão 5 · A LADEIRA

Início: 22/12/2026 11:49 BRT. O prazo de 12:15 do `PROGRESSO.md` era da v4 e não vale aqui.
Jogo novo: `Ladeira.html`, na raiz. Tudo da v4 e das anteriores fica como estava (`node boteco/testes/preservado.ts` confere).

## Decisões

- **Relevo em vez de andares empilhados.** Cada ponto (x, z) do mapa tem uma só altura de apoio. O bar fica no andar de cima, com janelão sobre a rua; embaixo dele há só fachada pintada, sem sala. Assim nada fica escondido na maquete, e golpe entre andares é impossível por construção.
- `y` é sempre absoluto. Nos mapas antigos o chão é 0, então nada muda neles. `testes/ouro-v4.test.ts` prova isso no quarteirão, e `ouro.test.ts` no boteco e no pátio.
- Rua de mão única, descendo, com a faixa perto da fachada do bar.
- **Demonstração não é rodada normal.** `demonstracao=janela|escada|cadeira|incendio` no endereço só decide quem, onde e quando; a física é a mesma. Fica escrito na tela e não entra na soma.
- **Tiroteio é experimento desligado.** Só liga em Ajustes (`tiroteio=1`).

## Marcos

- [x] 0. Fontes v4 em `arquivo/v4-fontes`, referência de 20 rodadas do quarteirão, saídas da v5 em caminhos próprios
- [x] 1. Mapa e verticalidade: relevo, bar no andar de cima, janelão, escadaria, feira (`sim/relevo.ts`, `sim/ladeira/`, `cena/ladeira/`)
- [x] 2. Acidentes e trânsito: queda no carro, colisão, capotagem, explosão com estados de risco (`sim/ambiente/`)
- [x] 3. Rodas: cadeira de rodas e carrinho de feira com a mesma física (`sim/rodas/`)
- [x] 4. Incêndio e bombeiros (`sim/fogo/`); tiroteio opcional (`sim/tiroteio/`)
- [x] 5. Espectador: painel Jogadas (K), repetição da cadeia, demonstrações em Momentos, câmera que segue arremesso
- [x] 6. Auditoria, galeria, capturas, medição, roteiro, relatório

Estados válidos guardados em `arquivo/marcos-v5/`.

## Resultado

- 488 rodadas normais auditadas, 0 erros. Três delas tiveram alguém preso por um tempo, e mesmo assim terminaram.
- A cadeia inteira (arremesso, queda, capotamento e explosão, do mesmo autor) saiu em 6 de 400 rodadas nos três modos principais, e em 7 das 488. Na v4 nenhum carro capotou.
- A ladeira espalha menos a briga que o quarteirão: no caos médio, 23% dos moradores entram, contra 61%. É pergunta do roteiro.
- Desempenho em 1080p, frequências e limites: `Relatorio-da-Ladeira.html` e `boteco/medicoes/v5/RESULTADOS.md`.

## Ficou de fora

- Sala por dentro embaixo do bar. O térreo do bar é fachada pintada; os térreos com interior são o mercadinho, a oficina e a feira.
- Rotação da câmera em passos. As paredes são recortadas para um ângulo só; girar exige refazer a oclusão.

## Próximo passo

Igor joga pelo `Roteiro-da-Ladeira.html` e responde. As respostas decidem: quanto a briga espalha, com que frequência os acidentes grandes acontecem e se o tiroteio continua.
Quem mexer em `boteco/src/sim` precisa refazer `npm run auditar`, `npm run escolher`, `npm run build`, `npm run capturas`, `npm run roteiro` e `npm run relatorio`.
