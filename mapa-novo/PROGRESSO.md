# Mapa para 1000 Bapinhos: de onde continuar

Escrito em 24/12/2026, às 6h22, para quem não viu nada deste trabalho. Os caminhos são a partir de `mapa-novo/`.
O mapa se chama **Vila São Jorge**, id `vila`. **Já está todo no jogo, em `boteco/`** (24/12/2026). Esta pasta ficou como registro; continue por lá. Como foi juntado: `INTEGRAR.md`.

**O bairro muda a cada rodada.** Os números marcados com "bairro fixo" são de antes disso; os outros já são do bairro sorteado.

## O pedido, em resumo
Bapo Torano é um jogo de navegador (TypeScript, Three.js, Vite, um HTML único sem internet). Um bairro brasileiro em miniatura, em pixel art, onde Bapinhos rosa brigam sozinhos enquanto o chat de uma live assiste.

- **Mapa novo para 1000 moradores**, no estilo da Ladeira, com folga desde o começo. Meta: 60 quadros por segundo, também em PC mais fraco que um Ryzen 5 5600G sem placa dedicada.
- **Tudo da briga atual funciona nele:** regiões, rotas, fugas, vidros, móveis, garrafas, botijões, motoristas, fogo, bombeiros, cadeira de rodas, queda de janela. Ninguém preso.
- **Rodada:** a maioria se envolve, a briga chega a pelo menos metade dos lugares, dura de 4 a 8 minutos e quase sempre há algo acontecendo. Medir com pelo menos 30 sementes, até o fim.
- **Simulação:** passo típico até 4 ms e 95% abaixo de 8 ms, no auge, no Node, no PC do Igor.
- **Câmera automática** que ache as brigas e não pule demais.
- **Mesma rodada sempre igual**, no Node e no navegador. Os outros mapas não mudam: os testes de ouro têm de passar.
- Abre por endereço, sem seletor de mapa. Nomes em português, até 220 linhas por arquivo, fronteiras de `testes/arquitetura.test.ts`.

### Avisos do Igor, que valem sempre
1. **Tudo por receita.** Cada lugar é feito por código, a partir de tipo, tamanho do lote, lado da rua e semente. Nada de `Modulos.json`; `biblioteca-v2` é só referência visual.
2. **Sem cringe.** Nada de meme, gíria forçada, trocadilho, referência à live ou texto tentando ser engraçado. Nomes que existiriam num bairro de verdade.
3. **Sem segundo andar.** Uma altura por ponto do chão, como na Ladeira.
4. **O bairro muda a cada rodada** (decisão de 24/12/2026, no lugar da antiga, de bairro fixo). Ruas, terreno, praça, feira e lotes ficam onde estão; o lugar que abre em cada lote e o interior dele saem da semente da rodada. Sem botão nem opção para isso.
5. Jogo simples, sem mecânica nova.

## Pronto e conferido
- **Compila, empacota e abre** no Edge sem erro no console. `Mapa-novo.html` tem 1229 KB.
- **O bairro:** duas avenidas, dois escadões, uma ladeira no fundo, feira, praça com coreto, campinho e 15 lugares abertos, vistos em foto um por um.
- **1000 moradores, 1000 nomes**, todos em ponto livre e alcançável (sementes 1, 2 e 3).
- **Trânsito e bombeiros nas duas avenidas**, com teste para cada uma.
- **Receitas:** 30 pedidos de cada uma passam no teste. O restaurante passou em 300 de 300; as outras, em 100 de 100.
- **Voltar no tempo** dá o mesmo estado, no Node: sementes 1, 3, 4 a 10, 14 e 16.
- **Fiscal na rodada inteira, com o bairro sorteado:** 30 sementes (1 a 30) até o fim, todas acabam, nada impossível, ninguém preso.
- **Suíte inteira:** 169 testes, todos passam no código final.
- **Mesma rodada no Node e no navegador:** assinaturas iguais aos 20 s, sementes 3 e 58, no Chromium.
- **Trânsito da Ladeira e do quarteirão:** `volante.test.ts` e `transito.test.ts` passaram depois da mudança das avenidas.
- **Testes de ouro das versões 3, 4, 5 e 6:** todos passam com o código final. Os outros mapas não mudaram.
- **Arquitetura:** passa.
- **Ensaio na V10:** com `integrar-v10.diff`, as fontes da V10 passam no `tsc`. Um ensaio de minutos antes, igual fora a guia da feira, o lote mínimo do restaurante e os testes, também empacotou; vi a abertura e o começo da rodada no Edge.

## Pronto e não conferido
- **Câmera automática:** medida e vista numa sequência de 16 fotos (semente 3, de 47 a 85 s): ficou na mesma praça enquanto a briga durou ali. Não foi vista em vídeo.
- **Ritmo da rodada:** 30 sementes no bairro sorteado. 28 dentro do alvo de duração; a 6 passa (513 s) e a 10 fica a 2 s do mínimo (238 s). Envolvidos e lugares, todas dentro. O ritmo não foi visto em vídeo.
- **V10 com a vila no meio da briga e no fim:** nunca vi essas telas. O teste que pulava para 95 s passou do limite de 60 s, com o PC ocupado.
- **Fita, crônica, placar e resultado com 1000 pessoas:** nunca olhados.
- **Nomes do chat na vila:** o código é o mesmo dos outros mapas; não testei com lista grande.

## O que falta, em ordem
1. Feito: bairro sorteado e consertos levados para `boteco/`.
2. Feito em `boteco/`: telas do jogo com 1000 no meio da briga, no fim, placar e 2000 nomes do chat.
3. **Só no PC do Igor:** quadros por segundo com 1000, antes da briga e no auge.
4. **Só no PC do Igor:** tempo do passo com o PC livre, com `node testes/apoio/medir-vila.ts 1 150`.
5. Fotos finais em 1920×1080: mapa inteiro, cada lugar e brigas no meio da rodada.

## Só dá para medir no PC do Igor
A nuvem não tem placa de vídeo. Lá não valem: quadros por segundo, tempo de desenho e a comparação com as metas de 4 e 8 ms, que são para o Ryzen 5 5600G. Mesmo no PC dele, feche o resto antes: com outro programa pesado, o passo foi de 3 para 17 ms.
Na nuvem valem: compilação, testes, ouro, rodadas (menos a coluna `ms/passo`), câmera (menos o tempo) e receitas. As fotos podem precisar de ajuste em `testes/navegador/abrir.mjs:4`, que pede o Edge com `d3d11`.

## Problemas conhecidos
- **Consertado: a rodada podia não acabar** (semente 5 do bairro fixo). Uma cadeira arremessada quica para sempre em cima dos móveis da barbearia, e `src/sim/regras/incidentes.ts:139` espera tudo pousar. O resgate em `src/sim/fisica/objetos.ts:150` empurra a cadeira contra a parede. Sem isso a rodada acabaria perto de 270 s. Conserto: `src/sim/fisica/resgate.ts`.
- **Consertado: cadeira abaixo do chão por um instante.** Outro móvel ou um carrinho a empurrava para cima de um degrau depois que a altura já estava acertada. `subirDegraus`, em `src/sim/fisica/objetos.ts`, acerta no fim do passo.
- **Consertado: a câmera trocava de lugar 9 a 12 vezes por minuto.** Comparei oito jeitos em 8 bairros sorteados; os números novos estão em `NA_MULTIDAO` e `PERTINHO`, em `src/jogo/camera-automatica.ts`. Veja a tabela da câmera.
- `src/sim/regras/incidentes.ts:122`: uma briga pode morrer cedo. Com menos de 300 envolvidos, nasce outra desavença no bar, até 3 vezes. O número está em `insiste`, em `src/sim/vila/vila.ts`.
- **Começo fraco, melhorado:** quando a primeira briga morre, a desavença seguinte nasce em menos de 1 s e quem se ofende não fica só na conversa. Em 40 bairros sorteados aconteceu em 5. O pior é o 25: a briga morre duas vezes, com 13 envolvidos em 1 minuto, mas chega a 218 aos 90 s (antes, 53).
- **Consertado: carro parado até o fim da rodada.** Um corpo no meio da rua fechava as duas faixas, e a fila crescia atrás (até 178 s na semente 2). Agora o carro passa rente à guia e, se não couber, depois de 6 s empurra o corpo devagar, como já fazia com móvel (`src/sim/ambiente/faixa.ts`). Esperas que sobram: até 86 s, com gente viva atravessando na frente.
- **Consertado: cadeira de rodas travada.** Depois de um empurrão fraco com o freio puxado, ela não andava mais (`src/sim/rodas/movimento.ts`). O mesmo defeito existe na Ladeira; lá não mexi, porque muda o ouro.
- **Consertado: perseguição sem fim.** Quem trocava de alvo correndo ganhava tempo novo (`outraCorrida`, em `src/sim/regras/briga.ts`).
- **Consertado: corpo dentro de um móvel encostado na vidraça.** `encostos`, em `src/sim/bairro/construir.ts`, não contava o vidro como parede.
- `testes/vila.test.ts:18`: baixei de 5 para 3 o mínimo de gente ao abrir cada lugar. A barbearia é a menor e abre com 4 a 12 pessoas.
- **Pular para um instante distante é demorado:** a rodada é refeita passo a passo, e com 1000 isso pesa.
- `src/sim/fogo/chama.ts:23`: o limite de fogo é o dos outros mapas (9 focos por vez, 16 por rodada), e só vem uma viatura por rodada. Num mapa deste tamanho pode ser pouco.
- `src/sim/fogo/bombeiros.ts:27`: "Cabo Esguicho" e "Soldado Brasa" já existiam. Podem bater no aviso do cringe; perguntar ao Igor.
- `src/jogo/jogo.ts:136` da V10: a aproximação do bar na abertura só existe na Ladeira. Na vila a placa fica na frente do bairro inteiro.
- `src/sim/rota.ts` tem 219 linhas; o limite é 220.
- `README.md`, `LEIA-ME.md`, `GAME_DESIGN.md` e `SHA256.txt` desta pasta são cópias da V9 e não falam da vila.

## Decisões e o porquê
- **Contágio 1,25** (`src/sim/perfis.ts:23`), contra 2,6 na Ladeira. Com 2,6 a briga tomaria o mapa quase de uma vez. Nas sementes 1 a 4, a mediana de envolvidos foi de 744 com 1 para 837 com 1,25, com duração parecida.
- **Um estopim só**, com recomeço se a briga morrer. Uma semente chegou a acabar em 46 segundos, com 3 envolvidos, em um teste com teimosia menor.
- **Câmera de multidão** só acima de 400 pessoas (`src/jogo/camera-automatica.ts:25`): fica mais em cada cena e prefere a briga vizinha.
- **Cada carro fica na sua avenida.** Com uma avenida só, a conta é a mesma de antes, para não mudar as rodadas da Ladeira.
- **O que muda comportamento só vale na vila** (`vias`, `insiste`, `assenta` em `src/sim/planta.ts`). Móvel assentar em rampa valendo para todos quebrou o ouro da versão 6.
- **Móvel preso no ar:** uma cadeira podia quicar para sempre num vão estreito, e a rodada não acabava. Depois de 3 segundos voando, ela pula até o chão livre mais próximo (`src/sim/fisica/resgate.ts`). Só na vila.
- **O elenco fixo do bar, de 26, mantém os nomes atuais.** Os outros 974 têm nome e sobrenome comuns.

## Números medidos
**Rodadas até o fim**, bairro fixo, contágio 1,25 (`medicoes/vila/`):

| Semente | Duração | Envolvidos | Vivos | Lugares | Focos (mediana/máx.) | Maior pausa |
|---|---|---|---|---|---|---|
| 1 | 314 s | 823 | 731 | 100% | 7/46 | 12 s |
| 2 | 403 s | 875 | 633 | 95% | 6/45 | 5 s |
| 3 | 282 s | 828 | 708 | 91% | 11/40 | 10 s |
| 4 | 371 s | 870 | 682 | 96% | 8/36 | 13 s |
| 5 | não acabou | 815 | 742 | 98% | 13/32 | 123 s |
| 6 | 404 s | 865 | 691 | 96% | 7/39 | 16 s |
| 7 | 301 s | 811 | 709 | 86% | 11/41 | 9 s |
| 8 | 325 s | 801 | 744 | 93% | 7/48 | 13 s |
| 9 | 262 s | 810 | 709 | 98% | 15/44 | 13 s |
| 10 | 245 s | 781 | 745 | 95% | 15/40 | 11 s |
| 11 | 440 s | 844 | 691 | 96% | 5/55 | 14 s |
| 12 | 332 s | 861 | 700 | 96% | 11/42 | 12 s |
| 13 | 303 s | 850 | 678 | 96% | 13/43 | 11 s |
| 14 | 318 s | 832 | 721 | 91% | 16/46 | 32 s |
| 15 | 306 s | 837 | 697 | 91% | 10/43 | 10 s |
| 16 | 343 s | 844 | 702 | 96% | 11/42 | 10 s |
| 17 | 313 s | 859 | 719 | 93% | 11/46 | 9 s |
| 18 | 363 s | 847 | 722 | 96% | 8/41 | 14 s |
| 19 | 369 s | 858 | 696 | 96% | 8/44 | 11 s |

Nas 18 que acabaram: duração de 245 a 440 s, mediana 322; envolvidos de 781 a 875, mediana 844; lugares de 86% a 100%, mediana 96%; maior pausa de 5 a 32 s, mediana 11,5.

**Câmera com o bairro sorteado**, da primeira briga até 180 s, 10 sementes (1, 3, 5, 9, 11, 12, 14, 20, 25 e 31):

| | Antes | Agora |
|---|---|---|
| Trocas por minuto | 9,5 (7,4 a 11,5) | 5,4 (4,0 a 6,1) |
| Briga no quadro | 93% | 91% |

**Câmera antiga no bairro fixo**, 150 s de cada rodada, contágio 1,25:

| Semente | Trocas por minuto | Briga no quadro |
|---|---|---|
| 1 | 9,3 | 89% |
| 2 | 9,3 | 99% |
| 3 | 9,9 | 94% |
| 4 | 10,6 | 98% |
| 5 | 11,3 | 95% |
| 6 | 11,6 | 92% |

Com contágio 1 eram 5,3 e 4 trocas nas sementes 1 e 2.

**Rodadas até o fim com o bairro sorteado**, sementes 1 a 30, com o fiscal em cada passo (lista em `medicoes/vila/bairro-sorteado-1-a-30.txt`; comando: `node testes/apoio/fiscal-vila.ts 1-30`):

| | Menor | Mediana | Maior |
|---|---|---|---|
| Duração | 238 s | 348 s | 513 s |
| Envolvidos | 782 | 851 | 883 |
| Lugares com briga | 91% | 96% | 100% |
| Envolvidos no primeiro minuto | 13 | 116 | 284 |
| Maior pausa sem golpe | 6 s | 12 s | 25 s |
| Trocas de câmera por minuto, rodada inteira | 3,8 | 5,2 | 6,2 |
| Briga no quadro, rodada inteira | 73% | 82% | 90% |

- **Simulação:** a única medida com o PC livre é antiga (semente 1, 80 s, contágio 2,6, antes do trânsito na segunda avenida): típico 3,1 ms, 95% abaixo de 5,8, 99% abaixo de 8,6. Refazer.
- **Quadros por segundo:** nunca medidos.

## As 12 receitas
Todas variam com o tamanho do lote, os lados abertos, a posição de portas e vidros, a cor e o nome. Cada obra se confere (portas livres, corredores, pontos alcançáveis, nada sobreposto) e tenta outra variação se falhar, até 60 vezes.

| Receita | O que mais varia |
|---|---|
| Bar | balcão à esquerda ou à direita, geladeira, jukebox, sinuca, mesas |
| Padaria | forno e estantes em ordens diferentes, com ou sem café, cesto de pão, mesas |
| Mercado | direção das gôndolas, açougue ou geladeiras no fundo, hortifrúti, freezer, caixas |
| Restaurante | a quilo, pizza, churrasco ou massa; cozinha, bufê e de 4 a 15 mesas |
| Farmácia | estantes no meio ou só nas paredes, balança, cadeiras de espera |
| Barbearia | barbearia ou salão, de 2 a 5 cadeiras, fliperama |
| Oficina | 2 ou 3 carros, no macaco ou desmontados, lado da bancada |
| Posto de saúde | de 2 a 6 leitos, sala de raio X ou não |
| Igreja | fileiras de bancos, órgão, confessionário, mesa de quermesse |
| Cinema | fileiras e blocos de poltronas, bomboniere, bilheteria, cartazes |
| Escola de samba | bateria, carro alegórico (tucano, coroa, sol ou onça), fantasias, troféus |
| Academia | ordem dos aparelhos, com ou sem ringue, sacos de pancada |

## O sorteio do bairro
`src/sim/vila/sorteio.ts` decide, com um sorteio só dele, separado do da briga:
- **O bar é sempre o primeiro lote.** O resto recebe só o que cabe no tamanho e funciona com as saídas e paredes dali. No lote pequeno ao lado do bar só cabe barbearia.
- **Variedade:** o tipo que ainda não apareceu tem 4 vezes mais chance. No máximo dois de cada, e um só de igreja, cinema e samba. Nenhum nome se repete.
- **Porta livre:** a receita é refeita com outra semente se uma porta abrir para poste, árvore ou mesa de rua. Depois de 8 sementes, tenta outro tipo; se nada servir, entra o lugar de `reserva` do lote, em `lotes.ts`.
- **O que é da rua é calculado uma vez só** (`fora.ts`). Cada bairro tira as rodinhas e refúgios que ficaram na frente das suas portas e acrescenta o que é dos lugares (`dentro.ts`), com cadeiras de rodas no posto e carrinhos no mercado.
- `vilaDe(semente)` guarda os dois últimos bairros. Ao trocar de rodada, a cena refaz só os lugares, os vidros e os botijões.

## Comandos
```
npm ci
npm run build                                   # compila e grava Mapa-novo.html
node --test testes/vila.test.ts                 # o mapa (alguns minutos)
node --test testes/bairros.test.ts              # o sorteio; BAIRROS=200 na frente confere 200 bairros
node --test testes/resgate.test.ts              # nenhum móvel fica no ar para sempre
node --test testes/degrau.test.ts testes/passagem.test.ts testes/freio.test.ts testes/trocas.test.ts  # os consertos
node testes/apoio/fiscal-vila.ts 1-30           # rodadas até o fim com o fiscal, a câmera e o trânsito
node --test testes/receitas.test.ts testes/arquitetura.test.ts
node --test testes/ouro.test.ts testes/ouro-v4.test.ts testes/ouro-v5.test.ts testes/ouro-v6.test.ts
npm test                                        # tudo; demora
node testes/apoio/rodadas-vila.ts 4-15          # rodadas até o fim; aceita contagio=1.4 teimosia=2 ate=600
node testes/apoio/camera-vila.ts 1 150          # câmera automática; acrescente "v" para ver as falhas
node testes/apoio/transito-vila.ts 1 120        # carros nas duas avenidas
node testes/apoio/medir-vila.ts 1 150           # tempo de cada passo
node testes/apoio/receitas-prova.ts 100         # prova das receitas
node testes/foto-vila.mjs fotos 1 70 bar:3,0,14 # pasta, semente, instante, nome:x,z,altura (altura 0 = mapa inteiro)
```
Para abrir: `ver-o-mapa.html`, ou `Mapa-novo.html#mapa=vila&rodada=1`.
