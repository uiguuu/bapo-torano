# Mapa para 1000 Bapinhos: de onde continuar

Escrito em 24/12/2026, às 6h22, para quem não viu nada deste trabalho. Os caminhos são a partir de `mapa-novo/`.
O mapa se chama **Vila São Jorge**, id `vila`. Como juntar ao jogo: `INTEGRAR.md`.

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
- **Compila, empacota e abre** no Edge sem erro no console. `Mapa-novo.html` tem 1223 KB.
- **O bairro:** duas avenidas, dois escadões, uma ladeira no fundo, feira, praça com coreto, campinho e 15 lugares abertos, vistos em foto um por um.
- **1000 moradores, 1000 nomes**, todos em ponto livre e alcançável (sementes 1, 2 e 3).
- **Trânsito e bombeiros nas duas avenidas**, com teste para cada uma.
- **Receitas:** 30 pedidos de cada uma passam no teste. O restaurante passou em 300 de 300; as outras, em 100 de 100.
- **Voltar no tempo** dá o mesmo estado, no Node (semente 3).
- **Fiscal passo a passo** por 60 segundos nas rodadas 2 e 5: nada impossível.
- **Trânsito da Ladeira e do quarteirão:** `volante.test.ts` e `transito.test.ts` passaram depois da mudança das avenidas.
- **Testes de ouro das versões 3, 4, 5 e 6:** todos passam com o código final. Os outros mapas não mudaram.
- **Arquitetura:** passa.
- **Ensaio na V10:** com `integrar-v10.diff`, as fontes da V10 passam no `tsc`. Um ensaio de minutos antes, igual fora a guia da feira, o lote mínimo do restaurante e os testes, também empacotou; vi a abertura e o começo da rodada no Edge.

## Pronto e não conferido
- **Câmera automática:** medida em só 2 sementes, 150 segundos cada, com contágio 1. Não foi vista em vídeo nem com o contágio atual.
- **Ritmo da rodada:** só 6 das 30 sementes. Todas dentro do alvo.
- **V10 com a vila no meio da briga e no fim:** nunca vi essas telas. O teste que pulava para 95 s passou do limite de 60 s, com o PC ocupado.
- **Fita, crônica, placar e resultado com 1000 pessoas:** nunca olhados.
- **Nomes do chat na vila:** o código é o mesmo dos outros mapas; não testei com lista grande.

## O que falta, em ordem
1. Aplicar `integrar-v10.diff` nas fontes da V10 (ver `INTEGRAR.md`), rodar `tsc` e os testes de ouro.
2. Rodar a suíte inteira. Dos testes que já existiam, só rodei os citados acima nesta versão do código.
3. Testar mais sementes no fiscal e na volta no tempo; hoje são só três.
4. Terminar as 30 sementes: `node testes/apoio/rodadas-vila.ts 4-15` e `19-30`. Cada semente leva de 1 a 2 minutos num PC livre.
5. Medir a câmera em mais sementes, com 1,25: `node testes/apoio/camera-vila.ts <semente> 150`.
6. Comparar a assinatura da mesma rodada no Node e no navegador. A nuvem consegue, se tiver um navegador.
7. Olhar as telas da V10 com 1000: meio da briga, fim, placar, nomes do chat.
8. **Só no PC do Igor:** quadros por segundo com 1000, antes da briga e no auge.
9. **Só no PC do Igor:** tempo do passo com o PC livre, com `node testes/apoio/medir-vila.ts 1 150`.
10. Fotos finais em 1920×1080: mapa inteiro, cada lugar e brigas no meio da rodada.

## Só dá para medir no PC do Igor
A nuvem não tem placa de vídeo. Lá não valem: quadros por segundo, tempo de desenho e a comparação com as metas de 4 e 8 ms, que são para o Ryzen 5 5600G. Mesmo no PC dele, feche o resto antes: com outro programa pesado, o passo foi de 3 para 17 ms.
Na nuvem valem: compilação, testes, ouro, rodadas (menos a coluna `ms/passo`), câmera (menos o tempo) e receitas. As fotos podem precisar de ajuste em `testes/navegador/abrir.mjs:4`, que pede o Edge com `d3d11`.

## Problemas conhecidos
- `src/sim/regras/incidentes.ts:122`: uma briga pode morrer cedo. Com menos de 300 envolvidos, nasce outra desavença no bar, até 3 vezes. O número está em `insiste`, em `src/sim/vila/vila.ts`.
- **Começo lento em algumas sementes:** o primeiro minuto às vezes tem só 60 a 90 envolvidos, e há trechos de 5 a 14 segundos sem golpe.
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
**Rodadas até o fim**, contágio 1,25, no bairro fixo de antes (`medicoes/vila/`):

| Semente | Duração | Envolvidos | Vivos | Lugares | Focos (mediana/máx.) | Maior pausa |
|---|---|---|---|---|---|---|
| 1 | 314 s | 823 | 731 | 100% | 7/46 | 12 s |
| 2 | 403 s | 875 | 633 | 95% | 6/45 | 5 s |
| 3 | 282 s | 828 | 708 | 91% | 11/40 | 10 s |
| 16 | 343 s | 844 | 702 | 96% | 11/42 | 10 s |
| 17 | 313 s | 859 | 719 | 93% | 11/46 | 9 s |
| 18 | 363 s | 847 | 722 | 96% | 8/41 | 14 s |

- **Rodadas até o fim com o bairro sorteado** (sementes 1 a 14, na nuvem): todas terminaram, entre 267 e 422 s. Envolvidos de 806 a 871, lugares de 91% a 96%, maior pausa de 19 s.
- **Câmera** (sementes 1 e 2, contágio 1): 5,3 e 4 trocas por minuto. Com a câmera de perto e alguma briga no bairro, havia briga no quadro em 94% e 92% do tempo.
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
