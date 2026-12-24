# Bapo Torano · O boteco

Protótipo do boteco descrito em `../GAME_DESIGN.md`. São 26 moradores, todos com o corpo do Bapinho e cada um com seu temperamento.

## Assistir

Dê dois cliques em `../Boteco.html`. O arquivo funciona sem internet em Edge, Chrome ou outro navegador atual com WebGL. As versões anteriores continuam em `../Boteco-v1.html` e `../Boteco-v2.html` para comparar.

A rodada começa tranquila, vira confusão e termina quando ela se esgota. Aí aparece o resultado: entre os sobreviventes, vence quem fez mais bagunça.

| Controle | Tecla |
| --- | --- |
| Pausar / continuar | Espaço |
| Outra rodada | N |
| Repetir esta (mesma semente) | R |
| Velocidade ½×, 1×, 2× | 1, 2, 3 |
| Ver tudo | F |
| Mostrar / esconder o resultado, depois do fim | P |
| Som | M |
| Diagnóstico | D |
| Ajustes | A |
| Ajudas visuais e narração, desligadas por padrão | V e L |
| Fechar ficha e resumo | Esc |

Arraste para deslizar e use a roda do mouse para aproximar. Clique num morador para ver quem é; dois cliques fazem a câmera seguir. O número da rodada pode ser digitado na barra ou no endereço, como `Boteco.html#rodada=8`.

**Ajustes** muda agressividade, coragem, força, arremessos, agarrões, gravidade, tempo de desmaio e letalidade. Cada mudança repete a rodada do começo com a mesma semente e vai para o endereço, como `#rodada=8&agressividade=1.8`. No alto do painel, **Aparência** desliga o sangue e troca o Bapinho low poly pelo liso da versão 2. Isso vale na hora, não mexe na rodada nem na semente e fica guardado no navegador.

O mesmo painel abre o teste de carga, com até 1.000 moradores num pátio, e a medição de desempenho.

### Rodadas para ver

| Rodada | O que acontece |
| --- | --- |
| 1 | Nando Gaveta faz mais bagunça que todos (58), mas morre. Vence Dona Nenzinha (49). Cinco mortes |
| 8 | Biu Carreta lidera (42) e é eliminado. Vence Dona Nenzinha (32) |
| 212 | Empate completo entre Juca Grave e Gil Topete, com 54 pontos |
| 200 | Sete mortes, a rodada mais violenta entre as 240 primeiras |
| 27 | Ninguém pontua, então não há vencedor |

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
npm run build       # confere tipos e gera ../Boteco.html
npm test            # regras, ajustes, fronteiras do código; cerca de 1 minuto
npm run navegador   # testa o Boteco.html final no Edge; fotos em resultados/
npm run medir       # desempenho; grava medicoes/. Feche outros programas antes
npm run comparar    # modelo da v2 contra o low poly, na mesma cena; cerca de 30 segundos
npm run letalidade  # mortes, desmaios e sobreviventes; aceita quantidade, semente inicial e letalidade
npm run modelo      # fotografa a folha de modelo do Bapinho
npm run rodadas     # estatísticas de muitas rodadas; aceita quantidade, semente inicial e --detalhe
```

`npm run navegador` e `npm run medir` usam o `Boteco.html` já empacotado. Rode `npm run build` antes.

## Onde mudar cada coisa

| Quero mudar | Arquivo |
| --- | --- |
| Força, alcance, chances, gravidade, limites do painel | `src/sim/parametros.ts` |
| Quem são os moradores e o temperamento deles | `src/sim/elenco.ts` |
| Posição de móveis e pontos de circulação | `src/sim/planta.ts` |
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
| Balões e trajetórias opcionais | `src/cena/ajudas/` |
| Cenário, luz, móveis, câmera | `src/cena/` |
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

O resultado mais recente está em [`medicoes/RESULTADOS.md`](medicoes/RESULTADOS.md), com máquina, método e limites. [`medicoes/MODELOS.md`](medicoes/MODELOS.md) compara os dois modelos na mesma cena, e [`medicoes/v2/`](medicoes/v2/RESULTADOS.md) guarda os números da versão anterior.

- **Quadros exibidos** é o ritmo da tela. Num monitor de 75 Hz ele para em 75, mesmo com folga.
- **Custo** é o tempo gasto em cada quadro. Para comparar versões do jogo, olhe este.
- Moradores **simulados** pensam, andam e brigam. Bonecos **só desenhados** são cópias paradas; eles não dizem quantos moradores o jogo aguenta.
- Compare medições feitas na mesma máquina, com a mesma energia e sem outros programas pesados.

## Interações desta versão

- Empurrão que derruba o próximo da fila e pancada em mesa, balcão e parede.
- Tropeço em cadeira ou gente caída e escorregão em poça, para quem corre.
- Agarrar, erguer, girar e jogar outro morador, que pode derrubar gente e mesas.
- Cadeira erguida como escudo contra soco e objeto.
- Preparação mais longa antes do arremesso e giro próprio de cada objeto.

## Ficou para depois

- Bater com a cadeira na mão, sem soltar.
- Móveis mais leves. Com o Bapinho low poly, cadeiras e mesas passaram a ser a maior parte dos triângulos no pátio. É o próximo ganho de desempenho.
- Câmera que procura a ação sozinha.
- Resumo de fim de rodada no pátio de carga.

## Definições provisórias

- **Envolvido:** deu ou recebeu golpe ou impacto de objeto, ou foi arremessado. Quem só levou encontrão ou perdeu a mesa aparece como afetado.
- **Fim da rodada:** seis segundos sem ninguém brigando, fugindo ou desmaiado e sem nada voando. O placar congela nesse momento.
