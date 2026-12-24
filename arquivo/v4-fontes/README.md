# Bapo Torano · Quarteirão e boteco

Protótipo descrito em `../GAME_DESIGN.md`. Um quarteirão com 120 moradores, todos com o corpo do Bapinho e cada um com seu temperamento. O boteco de 26 lugares da versão 3 continua lá dentro, com as mesmas regras.

## Assistir

Dê dois cliques em `../Quarteirao.html`. Funciona sem internet em Edge, Chrome ou outro navegador atual com WebGL. As versões anteriores continuam em `../Boteco-v1.html`, `../Boteco-v2.html` e `../Boteco-v3.html`.

Para testar em pouco tempo, siga `../Roteiro-10-minutos.html`. Os números de centenas de rodadas estão em `../Relatorio-das-rodadas.html`.

A rodada começa tranquila. Uma única desavença acontece no bar, e daí em diante só valem as decisões dos moradores. Às vezes ninguém briga, às vezes fica no bar, às vezes toma a rua. No fim, entre os sobreviventes, vence quem fez mais bagunça.

| Controle | Tecla |
| --- | --- |
| Pausar / continuar | Espaço |
| Outra rodada / repetir esta | N / R |
| Velocidade ½×, 1×, 2× | 1, 2, 3 |
| Ver tudo | F |
| Câmera automática | C |
| Ir até a briga | J |
| Trocar entre os lados A e B na mesma rodada | X |
| Rever: abre a linha do tempo | E |
| Voltar 10 s / avançar 10 s | ← / → |
| Um passo para trás / para a frente | , / . |
| Acontecimento anterior / próximo | Page Up / Page Down |
| Repetir o último lance em câmera lenta | T |
| Achar um Bapinho pelo nome | B |
| Momentos: favoritos, códigos e rodadas para testar | G |
| Resultado, depois do fim | P |
| Ajustes / Diagnóstico | A / D |
| Trocar entre visual original e pixel art | O |
| Esconder os controles, para gravar | H |
| Som | M |
| Ajudas visuais e narração, desligadas por padrão | V e L |
| Fechar ficha e resumo | Esc |

Arraste para deslizar e use a roda do mouse para aproximar. Clique num morador para ver quem é; dois cliques fazem a câmera seguir. Mexer na câmera desliga a automática na hora.

## Modos e comparação

**Ajustes → Perfil** repete a mesma rodada com outras regras:

| Perfil | O que muda |
| --- | --- |
| Golpe rápido (abre assim) | A espera antes do golpe cai para um quarto. Botijões e trânsito ligados |
| Caos médio | Golpe rápido, e a briga puxa mais gente |
| Caos intenso | Golpe rápido, a briga toma o quarteirão. Elimina perto da metade dos moradores, às vezes bem mais |
| Golpe carregado | Igual ao rápido, com a espera da versão 3 |
| Regras da versão 3 | Tudo em 1×, sem botijões nem trânsito |

**Ajuste fino** mostra cada controle. Em 1× tudo é igual à versão 3. Os novos são separados de propósito, para dar para mexer num de cada vez:

- **Preparo do golpe:** a espera antes de acertar. Mirar com cadeira ou garrafa encolhe menos que o soco, para o objeto pesado continuar pesado.
- **Contágio:** até onde uma briga puxa gente e com que facilidade.
- **Teimosia:** quanto demora para cansar e fugir.
- **Fragilidade:** quanto cada pancada machuca.
- **Letalidade:** quanto do estrago vira morte em vez de desmaio.
- **Botijões** e **Trânsito:** ligam e desligam cada perigo.

**Comparar A e B** guarda dois conjuntos de ajustes com nome. A tecla X troca de um para o outro na mesma rodada e já para 3 s antes do primeiro golpe.

**Fugas para áreas novas** vem desligada. Entre rotas de fuga parecidas, prefere onde ainda não teve briga.

## Rever, guardar e mostrar

A revisão volta até o começo da rodada, sem duplicar pontos nem sons. **Copiar código** leva versão, lugar, rodada, ajustes e instante, como `BAPO-4.0#mapa=quarteirao&rodada=5&…&t=52.1&conf=…`. Quem abrir vai direto ao momento, e o jogo avisa se o estado não bater. O código não leva nomes nem caminhos do computador.

**Momentos** guarda favoritos com uma anotação, neste navegador, e salva ou traz de um arquivo.

**Participantes**, em Ajustes, aceita até 146 nomes colados, um por linha. Eles entram no lugar de moradores sorteados pela rodada e não mudam nada do que acontece. **Soma das rodadas** acumula vitórias e pontos até você zerar.

## Pixel art

**Ajustes → Aparência → Estilo** troca o desenho na hora, até com a rodada pausada. A tecla O vai e volta entre o original e o último pixel art usado. A rodada, a câmera, quem está selecionado e o placar não mudam. O jogo abre no original e lembra a sua escolha neste navegador.

| Estilo | Linhas do mundo em 1080p | Cada pixel ocupa |
| --- | --- | --- |
| Original | 1080 | 1 × 1 |
| Pixel art, mais detalhe | 540 | 2 × 2 |
| Pixel art | 360, como em 640×360 | 3 × 3 |
| Pixel art, pixels grandes | 270 | 4 × 4 |

É a mesma cena 3D, com a mesma câmera e o mesmo Bapinho. O mundo é desenhado pequeno, as cores se juntam em poucos tons e cada pessoa, móvel e carro ganha um contorno da própria cor. A ampliação usa sempre um número inteiro, sem borrar, e o cenário anda junto com a câmera sem tremer. Botões, textos e ajudas visuais continuam na resolução da tela. Tudo está em `src/cena/pixel/`; a quantidade de tons é `uTons`.

Limites:

- Na vista geral, cada olho tem um ou dois pixels, e placas pequenas não dá para ler. O estilo com mais detalhe ajuda.
- Quem anda ou gira muda de contorno a cada quadro, porque a animação continua a do 3D. Não há quadros de sprite desenhados à mão.
- Durante o zoom os contornos se refazem. Parado ou arrastando, não.
- Em janelas de altura fora do comum, o número de linhas muda um pouco para a escala continuar inteira.

## Perigos do quarteirão

- **Vidraças** trincam e quebram com impacto. Gente e objeto atravessam com a força que sobrar e podem acertar quem está do outro lado. Quem empurrou leva a conta. Quebrada, a vitrine vira passagem e dá para ver e bater através dela.
- **Botijões** aguentam pancada fraca. Com pancada forte, chiam por um instante e explodem: empurram, machucam conforme a distância, quebram vidro e disparam outros botijões. Parede protege.
- **Um carro por vez** passa na rua. Ele freia, buzina e dá a vez a quem atravessa. Se alguém é jogado na frente, atropela ou desvia. Uma explosão ao lado, um corpo ou um objeto no para-brisa podem fazer o carro perder a linha, bater, capotar, pegar fogo e explodir. Capotar é raro: só aconteceu em teste provocado, nenhuma vez em mais de 700 rodadas normais.

Nada disso tem hora marcada: só acontece se a briga chegar lá. A rodada só termina quando não há mais perigo ativo. Os valores estão em `VIDRO`, `EXPLOSAO` e `TRANSITO`, em `src/sim/parametros.ts`.

## Como se morre

Cada pancada tira **vida** e soma **trauma**. A vida volta em parte quando a pessoa acorda; o trauma não volta até o fim da rodada. Quando a vida chega a zero, a pessoa desmaia. Ela morre, em vez de desmaiar, em dois casos:

1. **Acumulou demais:** o trauma chegou a 88.
2. **Pancada pesada demais:** o último impacto foi de cadeira, garrafa, mesa, parede ou queda após ser jogado, e passou em 14 ou mais do que restava de vida.

O trauma é o dano multiplicado por um peso: soco 0,6; empurrão e encontrão 0,4; tropeço e escorregão 0,7; cadeira 0,9; mesa e garrafa 1,2; ser jogado 1,4; parede 1,5. Não há sorteio de morte. O ajuste **Letalidade** multiplica trauma e sobra; no zero ninguém morre. Tudo está em `LETALIDADE`, em `src/sim/parametros.ts`.

Quem morre solta o que segurava, deixa de ser alvo e não age mais até a próxima rodada. No visual, o desmaiado continua rosa, de olhos fechados. O morto fica lilás, com X nos olhos, mesmo com o sangue desligado.

## Como se pontua

| Feito | Pontos |
| --- | --- |
| Eliminar alguém | 8 |
| Nocautear alguém | 6 |
| Virar uma mesa | 4 |
| Jogar uma pessoa | 4 |
| Queda em cadeia que você causou | 3 |
| Tombo em cadeira largada ou bebida derramada por você | 3 |
| Acertar cadeira ou garrafa em alguém | 2 |
| Derrubar alguém | 2 |
| Quebrar uma garrafa | 1 |
| Cada 10 de dano causado | 1 |

- Errar, apanhar, ameaçar e machucar a si mesmo não valem nada.
- Cada queda conta em uma linha só. Se ela virar nocaute ou eliminação, vale apenas o feito maior.
- O crédito é de quem causou, não de quem a vítima culpa. Acidente sem responsável não dá ponto.
- Um efeito que termina depois da morte do autor ainda conta para ele, mas morto não entra na disputa.
- **Desempate:** quem atingiu mais pessoas diferentes. Se continuar igual, a posição é dividida: 1º, 1º, 3º.
- Sem sobreviventes ou sem sobrevivente com pontos, a rodada não tem vencedor.

Valores em `BAGUNCA`, em `parametros.ts`; regras em `src/sim/regras/bagunca.ts`; classificação em `src/sim/placar.ts`.

## Desenvolver

Precisa de Node 24 ou mais novo e do Edge instalado para os testes de navegador.

```
npm install
npm run dev         # servidor local; /modelo.html mostra o Bapinho em todas as poses
npm run build       # confere tipos e gera ../Quarteirao.html. Nunca escreve nos Boteco*.html
npm test            # regras, boteco igual à versão 3, quarteirão, revisão, fronteiras do código
npm run navegador   # testa o Quarteirao.html final no Edge; fotos em resultados/
npm run estabilidade # troca de rodada e de lugar muitas vezes e confere a memória
npm run auditar     # muitas rodadas conferidas passo a passo; aceita quantas, primeira semente, perfis e moradores
npm run relatorio   # gera ../Relatorio-das-rodadas.html com o que a auditoria guardou
npm run escolher    # refaz os códigos das rodadas para testar, depois de mudar uma regra
npm run capturas    # tira as fotos de ../Capturas do HTML final
npm run roteiro     # gera ../Roteiro-10-minutos.html com as rodadas de src/jogo/escolhidas.ts
npm run economia    # desenho antes e depois da economia, na mesma cena
npm run medir       # desempenho; grava medicoes/. Feche outros programas antes
npm run comparar    # modelo da v2 contra o low poly, na mesma cena; cerca de 30 segundos
npm run letalidade  # mortes, desmaios e sobreviventes; aceita quantidade, semente inicial e letalidade
npm run modelo      # fotografa a folha de modelo do Bapinho
npm run rodadas     # estatísticas de muitas rodadas; aceita quantidade, semente inicial e --detalhe
```

`npm run navegador` e `npm run medir` usam o `Quarteirao.html` já empacotado. Rode `npm run build` antes.

## Onde mudar cada coisa

| Quero mudar | Arquivo |
| --- | --- |
| Força, alcance, chances, gravidade, limites do painel | `src/sim/parametros.ts` |
| Quem são os moradores e o temperamento deles | `src/sim/elenco.ts` |
| Os perfis prontos | `src/sim/perfis.ts` |
| Posição de móveis do boteco | `src/sim/planta.ts` |
| Mapa do quarteirão: lojas, portas, vitrines, paradas, refúgios | `src/sim/bairro/regioes.ts`, `paradas.ts` |
| Vidro, botijão, explosão e carro | `src/sim/ambiente/` |
| Contágio e testemunhas | `contagio.ts`, `testemunhas.ts`, em `src/sim/regras/` |
| Quem revida, foge, assiste ou separa | `src/sim/regras/motivos.ts`, `fuga.ts`, `plateia.ts` |
| Como uma briga anda e termina | `src/sim/regras/briga.ts` |
| Socos e arremessos | `src/sim/regras/combate.ts` |
| Agarrar e jogar, escudo, quedas em cadeia, tropeços | `agarrao.ts`, `defesa.ts`, `cadeia.ts`, `acidentes.ts`, em `src/sim/regras/` |
| O que começa a confusão e quando ela acaba | `src/sim/regras/incidentes.ts` |
| Movimento, colisão e voo | `src/sim/fisica/` |
| Quanto machuca, quem morre | `LETALIDADE` em `parametros.ts` e `src/sim/regras/ferimentos.ts` |
| Quanto vale cada bagunça | `BAGUNCA` em `parametros.ts` e `src/sim/regras/bagunca.ts` |
| Ordem do ranking e desempate | `src/sim/placar.ts` |
| Corpo e cores do Bapinho | `src/cena/modelos/` |
| Gestos e poses | `src/cena/poses.ts` |
| Impactos, poeira, sangue e tremor | `src/cena/efeitos/` |
| Pixel art: tons, contorno, tamanho do pixel | `src/cena/pixel/` |
| Balões e trajetórias opcionais | `src/cena/ajudas/` |
| Fachadas, placas, copas e carro | `src/cena/quarteirao/` |
| Cenário, luz, móveis, câmera | `src/cena/` |
| Câmera automática, revisão, códigos, A e B, participantes | `src/jogo/` |
| Rodadas para testar | `src/jogo/escolhidas.ts` |
| Teclado e mouse | `src/controles/` |
| Textos, ficha, resumo, diagnóstico, painel | `src/ui/` |
| Pausa, velocidade, reinício, endereço, som | `src/jogo/` |
| O que a medição mede | `src/medicao/plano.ts` |

## Trocar o modelo pela arte final

1. Crie um arquivo em `src/cena/modelos/` que devolva as oito peças descritas em `modelo.ts`: cabeça, três pares de olhos, tronco, dois braços e perna. Cada peça tem a origem na própria junta.
2. Use as medidas de `medidas.ts` para as juntas baterem com as poses.
3. Registre o modelo em `catalogo.ts` e, se for o novo padrão, mude `MODELO_PADRAO`.

Simulação, poses, sangue e pontuação não mudam. `npm run modelo` fotografa todas as poses para conferir. O esqueleto é de peças rígidas: um modelo com deformação de malha ou animação própria pediria mudar também `personagens.ts`.

## Como as partes se encaixam

```
sim ──► cena ──► jogo ◄── ui, controles
 └──────► medicao ◄── cena
```

- `src/sim/` decide tudo. Anda em passos fixos de 1/60 s, com sorteio por semente, e não conhece a tela. Desenho, câmera, som e ajudas só leem o que ela produz.
- `sim/mundo.ts` guarda o estado e a ordem do passo. As regras recebem o mundo e ficam uma por arquivo.
- `src/jogo/jogo.ts` liga as partes e não tem regra de jogo.
- Jogo, testes e medição usam o mesmo `Mundo` e o mesmo `Palco`. Não há versão paralela para teste.

`testes/arquitetura.test.ts` falha se uma pasta importar o que não deve, se surgir importação circular ou se um arquivo passar de 220 linhas.

**Contas na simulação:** use `sim/contas.ts` no lugar de `Math.sin`, `Math.cos`, `Math.atan2` e `Math.exp`. Essas funções mudam no último dígito entre navegadores, o que fazia a mesma semente dar outra rodada. O teste acusa se alguém esquecer.

## Ler as medições

O resultado mais recente está em [`medicoes/v4/RESULTADOS.md`](medicoes/v4/RESULTADOS.md), com máquina, método e limites, e [`medicoes/v4/ECONOMIA.md`](medicoes/v4/ECONOMIA.md) compara o desenho antes e depois. Os números da versão 3 ficaram em [`medicoes/RESULTADOS.md`](medicoes/RESULTADOS.md) e [`medicoes/MODELOS.md`](medicoes/MODELOS.md), e os da 2 em [`medicoes/v2/`](medicoes/v2/RESULTADOS.md).

- **Quadros exibidos** é o ritmo da tela. Num monitor de 75 Hz ele para em 75, mesmo com folga.
- **Custo** é o tempo gasto em cada quadro. Para comparar versões do jogo, olhe este.
- Moradores **simulados** pensam, andam e brigam. Bonecos **só desenhados** são cópias paradas; eles não dizem quantos moradores o jogo aguenta.
- Compare medições feitas na mesma máquina, com a mesma energia e sem outros programas pesados.

## Interações que vêm da versão 3

- Empurrão que derruba o próximo da fila e pancada em mesa, balcão e parede.
- Tropeço em cadeira ou gente caída e escorregão em poça, para quem corre.
- Agarrar, erguer, girar e jogar outro morador, que pode derrubar gente e mesas.
- Cadeira erguida como escudo contra soco e objeto.
- Preparação mais longa antes do arremesso e giro próprio de cada objeto.

## Ficou para depois

- Bater com a cadeira na mão, sem soltar.
- Animação em poucos quadros para o pixel art.
- Mais de um carro, sirene e trânsito de verdade.
- Conexão com a Twitch. A lista de participantes é só local.
- Resumo de fim de rodada no pátio de carga.

## Definições provisórias

- **Foco:** grupo de duas ou mais pessoas em que alguém ataca alguém. Grupos a menos de 3 m, sem parede no meio, contam como um só.
- **Envolvido:** deu ou recebeu golpe ou impacto de objeto, ou foi arremessado. Quem só levou encontrão ou perdeu a mesa aparece como afetado.
- **Fim da rodada:** seis segundos sem ninguém brigando, fugindo ou desmaiado e sem nada voando. O placar congela nesse momento.
