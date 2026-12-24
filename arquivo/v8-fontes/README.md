# Bapo Torano · A ladeira

Protótipo descrito em `../GAME_DESIGN.md`. Um pedaço de bairro em descida, com 120 moradores, todos com o corpo do Bapinho e cada um com seu temperamento. O quarteirão da versão 4 e o boteco da versão 3 continuam lá dentro, com as mesmas regras e as mesmas rodadas.

## Jogo simples e oficina

Desde a versão 8, `../Ladeira-v8.html` abre simples: um botão para começar, um campo opcional para colar os nomes do chat, e quatro botões durante a rodada (Pausar, Outra rodada, Achar, Opções). A câmera automática já vem ligada; quem arrasta assume, e a rodada seguinte devolve. Parado, o mouse e os botões somem. Teclas: espaço, N, M e Esc.

Tudo o que está descrito daqui para baixo, atalhos incluídos, continua na **oficina**: `Ladeira-v8.html?oficina`, ou o link no fim de Opções. As regras são as da versão 7: mesma rodada, mesmo resultado.

A lista aceita até 2.000 nomes, um por linha ou separados por vírgula. No jogo simples o bairro cresce até 152 moradores para caber mais gente; se ainda sobrarem nomes, cada rodada sorteia quem entra.

Ferramenta nova entra na oficina. Para entrar no jogo simples, ela precisa fazer falta a quem só quer assistir. O código da tela simples está em `src/ui/simples.ts`; o que é só da oficina leva a classe `so-oficina`.

## Assistir

Dê dois cliques em `../Ladeira-v8.html`. Funciona sem internet em Edge, Chrome ou outro navegador atual com WebGL. As versões anteriores, com seus roteiros, relatórios, fotos e registros, estão juntas em `../arquivo/versoes-antigas/`, sem mudança. Precisam ficar na mesma pasta: os links de um abrem o outro.

Para testar em pouco tempo, siga `../arquivo/versoes-antigas/Roteiro-v7.html`: quatro paradas, cada link já abre no instante e no enquadramento certos. O que mudou e o que foi medido está em `../arquivo/versoes-antigas/PROGRESSO-V7.md`. A comparação entre a briga da versão 5 e a da 6 continua em `../arquivo/versoes-antigas/Relatorio-da-briga-v6.html`. Os roteiros e relatórios antigos continuam valendo para os seus HTML.

A rodada começa tranquila. Uma única desavença acontece no bar, e daí em diante só valem as decisões dos moradores. Às vezes ninguém briga, às vezes fica no bar, às vezes desce a escada ou sai pela janela. No fim, entre os sobreviventes, vence quem fez mais bagunça.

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
| Jogadas: as melhores cadeias da rodada, com repetição | K |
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

## O que a ladeira tem

- **Altura.** O bar fica no andar de cima, com janelão sobre a rua. A rua desce, a escadaria tem patamar e embaixo há feira, oficina, mercadinho e largo com fonte. Quem cai de um andar se machuca conforme a queda. Quem perde o pé na escada rola até o patamar ou até embaixo. Ninguém bate em quem está em outro andar.
- **Moradores ao volante.** Os carros são dirigidos por moradores de verdade, com nome, ficha e pontuação. Eles passeiam, estacionam, descem e voltam a andar por aí. Quem está a pé pode pegar um carro vazio, com carona de alguém da turma, e quem foge de uma briga também. Dá para clicar em quem está sentado. Motorista desmaiado solta o volante, capotamento joga gente para fora, e um carro pegando fogo é abandonado.
- **Trânsito.** Vários carros descem a rua. Eles freiam, desviam e dão passagem. Um corpo no teto ou na frente, um objeto no para-brisa ou outra batida podem tirar o carro da pista. Batida fraca só amassa. Pancada forte de lado pode capotar. Só muito dano acumulado faz o motor fumegar e explodir.
- **Explosões.** Botijão estoura seco e curto; carro explode maior, mais grave e com mais fumaça. As duas têm miolo quente, onda no chão, fagulhas, pedaços que caem e marca queimada. A força e o alcance na simulação são os mesmos da versão 6.
- **Rodas.** Cadeiras de rodas com dono e carrinhos de feira usam a mesma física: embalam na descida, derrubam quem está na frente e tombam. Quem está sentado continua com vontade própria.
- **Fogo.** Uma explosão ou uma batida feia pode começar um incêndio pequeno, com combustível que acaba. Os bombeiros descem a rua, apagam e às vezes molham quem ainda briga. O jato empurra, derruba e deixa poça. A mangueira pode escapar.
- **Tiroteio.** Vem ligado desde a versão 6 e desliga em Ajustes. Seis moradores têm uma arma de brinquedo com quatro balas lentas, com um risco curto e claro enquanto voam. Parede, móvel e carro param a bala, vidro quebra.

Nada disso tem hora marcada. A frequência medida em rodadas normais está no relatório.

## Câmera e balanço

Numa briga comum a câmera não treme, por mais gente que tenha. Só explosão, capotamento e batida forte dentro do quadro dão um empurrão breve, de no máximo 6 pixels em qualquer zoom, e nunca dois seguidos em menos de 2,6 s.

**Ajustes → Aparência → Balanço da câmera** controla isso, e no zero a câmera nunca se mexe sozinha. A escolha fica guardada neste navegador e vale nos dois estilos, na câmera livre, na automática e na repetição. Quem pede menos movimento no sistema operacional começa em zero.

## Jogadas e demonstrações

**Jogadas** (K) junta os acontecimentos ligados ao mesmo responsável: como começou, o que veio atrás, o que liga cada passo ao anterior, quantos se machucaram e o que foi creditado. Clicar repete a cena com três segundos antes e devolve você aonde estava. O jogo não adivinha culpa: só liga o que a simulação já creditou à mesma pessoa, perto no tempo e no lugar.

**Momentos → Demonstrações provocadas** abre quatro cenas armadas: janela, escada, cadeira de rodas e incêndio. O jogo escolhe quem, onde e quando; a física é a mesma e pode dar errado com outro número de rodada. Fica escrito na tela e não entra na soma das rodadas.

## Modos e comparação

**Ajustes → Perfil** repete a mesma rodada com outras regras:

| Perfil | O que muda |
| --- | --- |
| Golpe rápido (abre assim no quarteirão) | A espera antes do golpe cai para um quarto. Botijões e trânsito ligados |
| Caos médio | Golpe rápido, e a briga puxa mais gente |
| Caos intenso (abre assim na ladeira) | Golpe rápido, a briga toma o quarteirão. Elimina perto da metade dos moradores, às vezes bem mais |
| Golpe carregado | Igual ao rápido, com a espera da versão 3 |
| Regras da versão 3 | Tudo em 1×, sem botijões nem trânsito |

Quatro chaves ficam fora do perfil, e trocar de perfil não mexe nelas. Na ladeira, as quatro vêm ligadas:

- **Moradores ao volante:** versão 7. Desligada, volta o trânsito da versão 6, com carros sem ninguém dentro e as mesmas rodadas.
- **Briga da versão 6:** sequências, esquiva, contra-ataque, voadora e cadeirada. Desligada, volta a briga da versão 5, com as mesmas rodadas.
- **Briga que anda pelo bairro:** quem foge vai para outra área, e conhecidos se metem no caminho.
- **Tiroteio:** seis moradores com trabuco de brinquedo e quatro balas.

**Ajuste fino** mostra cada controle. Em 1× tudo é igual à versão 3. Os novos são separados de propósito, para dar para mexer num de cada vez:

- **Preparo do golpe:** a espera antes de acertar. Mirar com cadeira ou garrafa encolhe menos que o soco, para o objeto pesado continuar pesado.
- **Contágio:** até onde uma briga puxa gente e com que facilidade.
- **Teimosia:** quanto demora para cansar e fugir.
- **Fragilidade:** quanto cada pancada machuca.
- **Letalidade:** quanto do estrago vira morte em vez de desmaio.
- **Botijões** e **Trânsito:** ligam e desligam cada perigo.

**Comparar A e B** guarda dois conjuntos de ajustes com nome. A tecla X troca de um para o outro na mesma rodada e já para 3 s antes do primeiro golpe. De fábrica, A é a ladeira com motoristas e B o trânsito da versão 6, com a mesma briga. Se você tinha lados guardados numa versão anterior, um botão traz de volta.

**Fugas para áreas novas** vem desligada. Entre rotas de fuga parecidas, prefere onde ainda não teve briga.

## Rever, guardar e mostrar

A revisão volta até o começo da rodada, sem duplicar pontos nem sons. **Copiar código** leva versão, lugar, rodada, ajustes e instante, como `BAPO-7.0#mapa=ladeira&rodada=5&…&t=52.1&conf=…`. Quem abrir vai direto ao momento, e o jogo avisa se o estado não bater. Códigos da versão 4 abrem no quarteirão e no boteco com um aviso de versão, e a rodada é a mesma. O código não leva nomes nem caminhos do computador.

Um endereço também aceita `&olhar=x,z,altura`, que abre com a câmera naquele ponto, ou `&olhar=auto`, que abre com a câmera automática. Isso não faz parte da rodada nem da conferência.

**Momentos** guarda favoritos com uma anotação, neste navegador, e salva ou traz de um arquivo.

**Participantes**, em Ajustes, aceita nomes colados, um por linha. Eles entram no lugar de moradores sorteados pela rodada e não mudam nada do que acontece. **Soma das rodadas** acumula vitórias e pontos até você zerar.

## Pixel art

**Ajustes → Aparência → Estilo** troca o desenho na hora, até com a rodada pausada. A tecla O vai e volta entre o original e o último pixel art usado. A rodada, a câmera, quem está selecionado e o placar não mudam. O jogo abre no original e lembra a sua escolha neste navegador.

**Movimento em poucos quadros**, na mesma aba, vem desligado. Com ele, o pixel art redesenha a cena 12 vezes por segundo, como animação de fliperama. A simulação continua a 60 passos por segundo e a rodada não muda.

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

Valem para o mapa da versão 4, que não mudou.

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
npm run build       # confere tipos e gera ../Ladeira-v8.html. Nunca escreve nos HTML das versões anteriores
npm test            # regras, boteco igual à versão 3, quarteirão, revisão, fronteiras do código
npm run navegador   # testa o Ladeira-v8.html no Edge, simples e oficina, e o roteiro da v7; fotos em resultados/
npm run preservado  # confere que os arquivos das versões anteriores não mudaram
npm run provocadas  # repete uma demonstração com muitas sementes; aceita qual, quantas e perfil
npm run endereco    # escreve o endereço de uma rodada da ladeira
npm run estabilidade # troca de rodada e de lugar muitas vezes e confere a memória
npm run auditar     # muitas rodadas normais da ladeira conferidas passo a passo; aceita quantas, primeira semente, perfis e moradores
npm run relatorio   # da versão 6. Reescreve ../arquivo/versoes-antigas/Relatorio-da-briga-v6.html: não rode sem querer trocar esse arquivo
npm run pares       # as mesmas 40 sementes com e sem motoristas
npm run volante     # carros e ocupantes conferidos passo a passo; aceita primeira e última semente
npm run tremor      # quanto a câmera se mexe numa briga lotada, versão 6 contra 7
npm run desempenho  # quadros por segundo no auge de uma briga
npm run escolher    # refaz os códigos das rodadas para testar, depois de mudar uma regra
npm run capturas    # tira as fotos do HTML final em resultados/capturas/
npm run roteiro     # gera ../arquivo/versoes-antigas/Roteiro-v7.html com as rodadas de src/jogo/escolhidas.ts
npm run economia    # desenho antes e depois da economia, na mesma cena
npm run medir       # desempenho; grava medicoes/v7/. Feche outros programas antes
npm run comparar    # modelo da v2 contra o low poly, na mesma cena; cerca de 30 segundos
npm run letalidade  # mortes, desmaios e sobreviventes; aceita quantidade, semente inicial e letalidade
npm run modelo      # fotografa a folha de modelo do Bapinho
npm run rodadas     # estatísticas de muitas rodadas; aceita quantidade, semente inicial e --detalhe
```

`npm run navegador` e `npm run medir` usam o `Ladeira-v8.html` já empacotado. Rode `npm run build` antes.

## Endereço na internet, mais para a frente

Nada foi publicado. O jogo já está no formato que o GitHub Pages serve:

- É um arquivo só, `Ladeira-v8.html`, com código, estilo, fontes e sons dentro. Não tem servidor, banco nem conta.
- Não usa caminho que comece na raiz do site, então pode ficar numa subpasta como `usuario.github.io/bapo/`.
- A rodada vai depois do `#`, que o servidor nem recebe. Não precisa de regra para página não encontrada.
- Favoritos e preferências ficam no navegador e pertencem ao endereço: o que foi guardado abrindo o arquivo direto não aparece no site.

`node testes/navegador-v7.mjs subcaminho` serve o arquivo numa subpasta local e confere que o único pedido é o próprio HTML. O arquivo aberto direto é o caso de todos os outros testes de navegador. Para publicar bastará pôr uma cópia com o nome `index.html` na pasta servida.

## Onde mudar cada coisa

| Quero mudar | Arquivo |
| --- | --- |
| Força, alcance, chances, gravidade, limites do painel | `src/sim/parametros.ts` |
| Quem são os moradores e o temperamento deles | `src/sim/elenco.ts` |
| Os perfis prontos | `src/sim/perfis.ts` |
| Posição de móveis do boteco | `src/sim/planta.ts` |
| Mapa da ladeira: alturas, lojas, móveis, paradas | `src/sim/ladeira/`; a regra de altura é `src/sim/relevo.ts` |
| Quem dirige, embarca, desce e foge de carro | `src/sim/volante/`: `embarque.ts`, `conducao.ts`, `saida.ts`, `inicio.ts`; vagas e bancos em `lugares.ts` |
| Carro aberto e gente sentada nele | `src/cena/quarteirao/conversivel.ts`, `src/cena/quarteirao/assento.ts` |
| Tamanho, cor e duração das explosões | `src/cena/explosao/receitas.ts`; som em `src/jogo/sons/explosao.ts` |
| Limite e descanso do balanço da câmera | `src/cena/impulso.ts` |
| Cadeira de rodas e carrinho | `src/sim/rodas/` |
| Incêndio, jato de água e bombeiros | `src/sim/fogo/` |
| Golpes, esquiva, cadeirada e espalhamento da versão 6 | `src/sim/porrada/`; números em `tabela.ts` |
| Poses e tranco da briga nova | `src/cena/poses-briga.ts`, `tranco.ts` |
| Pombos, cachorro, bandeirinhas e varal | `src/cena/ladeira/vida.ts` |
| Tiroteio | `src/sim/tiroteio/`; desenho em `src/cena/ladeira/balas.ts` |
| Demonstrações provocadas | `src/sim/ensaio.ts` e `src/jogo/demonstracoes.ts` |
| Como as jogadas são ligadas | `src/jogo/cadeia.ts` |
| Desenho da ladeira, fogo e água | `src/cena/ladeira/` |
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
| Impactos, poeira e sangue | `src/cena/efeitos/` |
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

O auge de uma briga da versão 7, em quadros por segundo, está em [`medicoes/v7/desempenho.txt`](medicoes/v7/desempenho.txt), e o tremor da câmera em [`medicoes/v7/camera.json`](medicoes/v7/camera.json). Os da versão 6 ficaram em [`medicoes/v6/desempenho-briga.txt`](medicoes/v6/desempenho-briga.txt). A medição completa mais recente é a da versão 5, em [`medicoes/v5/RESULTADOS.md`](medicoes/v5/RESULTADOS.md), com máquina, método e limites. Os da versão 4 estão em [`medicoes/v4/RESULTADOS.md`](medicoes/v4/RESULTADOS.md), e [`medicoes/v4/ECONOMIA.md`](medicoes/v4/ECONOMIA.md) compara o desenho antes e depois. Os números da versão 3 ficaram em [`medicoes/RESULTADOS.md`](medicoes/RESULTADOS.md) e [`medicoes/MODELOS.md`](medicoes/MODELOS.md), e os da 2 em [`medicoes/v2/`](medicoes/v2/RESULTADOS.md).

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

- Sala por dentro embaixo do bar. O mapa tem uma altura só em cada ponto, e o térreo do bar é fachada pintada.
- Girar a câmera em passos.
- Carros em mão dupla.
- Conexão com a Twitch. A lista de participantes é só local.
- Resumo de fim de rodada no pátio de carga.

## Definições provisórias

- **Foco:** grupo de duas ou mais pessoas em que alguém ataca alguém. Grupos a menos de 3 m, sem parede no meio, contam como um só.
- **Envolvido:** deu ou recebeu golpe ou impacto de objeto, ou foi arremessado. Quem só levou encontrão ou perdeu a mesa aparece como afetado.
- **Fim da rodada:** seis segundos sem ninguém brigando, fugindo ou desmaiado e sem nada voando. O placar congela nesse momento.
