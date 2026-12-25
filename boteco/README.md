# Bapo Torano · A ladeira

Protótipo descrito em `../GAME_DESIGN.md`. Um pedaço de bairro em descida, com 120 moradores, todos com o corpo do Bapinho e cada um com seu temperamento. A Vila São Jorge, com 1000 moradores, abre só por endereço. Os mapas antigos (boteco, quarteirão e pátio) e as regras das versões passadas saíram do código; estão em `../arquivo/`.

## Assistir

Dê dois cliques em `../Ladeira-v11.html`. Funciona sem internet em Edge, Chrome ou outro navegador atual com WebGL.

**Começar** começa. Colar os nomes do chat na lousa é opcional; sem lista, os nomes são inventados. Durante a rodada há quatro botões: Pausar, Outra rodada, Achar e Opções. A câmera se mostra sozinha; quem arrasta assume, e aparece **Câmera automática** para devolver. A rodada seguinte também devolve. Parado, o mouse e os botões somem.

| Controle | Como |
| --- | --- |
| Pausar / continuar | Espaço |
| Outra rodada | N |
| Som | M |
| Fechar ficha e janelas | Esc |
| Mover a câmera / aproximar | Arrastar / roda do mouse |
| Ver quem é / seguir | Um clique / dois cliques no morador |

No fim aparece o cartaz de quem venceu. **Outra rodada** segue o jogo, **Ver o bairro** tira o cartaz da frente (**Resultado**, na barra, traz de volta) e **Lista completa** mostra todo mundo. Clicar num nome do cartaz leva até a pessoa.

**Opções** tem os nomes do chat, som, sangue e placar geral. Mais nada.

A lista aceita até 2.000 nomes, um por linha ou separados por vírgula. O bairro cresce até 152 moradores para caber mais gente; se ainda sobrarem nomes, cada rodada sorteia quem entra. Na vila cabem 1000.

A rodada começa tranquila. Uma única desavença acontece no bar, e daí em diante só valem as decisões dos moradores. Às vezes ninguém briga, às vezes fica no bar, às vezes desce a escada ou sai pela janela. No fim, entre os sobreviventes, vence quem fez mais bagunça.

## O visual da versão 10

As telas são as duas imagens aprovadas em `../propostas/visual-1/`: placa de boteco, cartaz de preço, lousa e lambe-lambe no muro. A barra, Achar, a ficha e Opções usam os mesmos materiais. Nenhuma função nova, e as rodadas são as mesmas da versão 9.

- Tudo é pintado por código, numa grade de pixels igual à da cena, em `src/ui/tinta/` (pincel, letras e materiais) e `src/ui/telas/` (cada tela). `telas/grade.ts` decide quantos pixels da tela vale um pixel do desenho.
- Cada peça é um elemento de verdade, com o texto dentro para leitor de tela. A pintura fica num canvas por baixo.
- As caras dos cartazes são fotos do Bapinho do jogo, tiradas por `src/cena/retrato.ts`. A pose sai do que a pessoa mais fez na rodada.
- As duas letras da lousa e dos botões são nossas: `npm run letras` as desenha a partir de `src/ui/tinta/tracos.ts`. As dos cartazes são Lilita One e Barlow Semi Condensed, com licença OFL. Vão todas dentro do HTML.
- A conta de vizinhos da simulação ficou cerca de duas vezes mais rápida com 1.000 no pátio de testes da época, sem mudar nenhuma rodada. Números em [`medicoes/v10/simulacao.txt`](medicoes/v10/simulacao.txt).

## O corte da versão 9

A oficina de testes saiu: Ajustes, comparação A e B, Rever, Jogadas, Momentos, Diagnóstico, os atalhos dela e o modo `?oficina`. As regras não mudaram com ela. Quem precisar daquelas telas abre `../arquivo/versoes-antigas/Ladeira-v8.html?oficina`; o código está em `../arquivo/v8-fontes/`.

**Antes de pôr uma tela, um botão ou uma tecla:** faz falta a quem só quer assistir? Se não, não entra. O que os testes precisam fica em `window.boteco`, sem tela.

As versões anteriores, com roteiros, relatórios, fotos e registros, estão em `../arquivo/versoes-antigas/`. O editor de mapas, o gerador, o laboratório de física e a primeira biblioteca estão em `../arquivo/ferramentas/`.

## O que a ladeira tem

- **Altura.** O bar fica no andar de cima, com janelão sobre a rua. A rua desce, a escadaria tem patamar e embaixo há feira, oficina, mercadinho e largo com fonte. Quem cai de um andar se machuca conforme a queda. Quem perde o pé na escada rola até o patamar ou até embaixo. Ninguém bate em quem está em outro andar.
- **Moradores ao volante.** Os carros são dirigidos por moradores de verdade, com nome, ficha e nível. Eles passeiam, estacionam, descem e voltam a andar por aí. Quem está a pé pode pegar um carro vazio, com carona de alguém da turma, e quem foge de uma briga também. Dá para clicar em quem está sentado. Motorista desmaiado solta o volante, capotamento joga gente para fora, e um carro pegando fogo é abandonado.
- **Trânsito.** Vários carros descem a rua. Eles freiam, desviam e dão passagem. Um corpo no teto ou na frente, um objeto no para-brisa ou outra batida podem tirar o carro da pista. Batida fraca só amassa. Pancada forte de lado pode capotar. Só muito dano acumulado faz o motor fumegar e explodir.
- **Explosões.** Botijão estoura seco e curto; carro explode maior, mais grave e com mais fumaça. As duas têm miolo quente, onda no chão, fagulhas, pedaços que caem e marca queimada.
- **Rodas.** Cadeiras de rodas com dono e carrinhos de feira usam a mesma física: embalam na descida, derrubam quem está na frente e tombam. Quem está sentado continua com vontade própria.
- **Fogo.** Uma explosão ou uma batida feia pode começar um incêndio pequeno, com combustível que acaba. Os bombeiros descem a rua, apagam e às vezes molham quem ainda briga. O jato empurra, derruba e deixa poça. A mangueira pode escapar.
- **Tiroteio.** Seis moradores têm uma arma de brinquedo com quatro balas lentas, com um risco curto e claro enquanto voam. Parede, móvel e carro param a bala, vidro quebra.

Nada disso tem hora marcada. A frequência medida em rodadas normais está no relatório.

## A Vila São Jorge

Um bairro para 1000 moradores: duas avenidas, dois escadões, uma ladeirinha, feira, praça com coreto, campinho e 15 lugares abertos. Abra com `../Ladeira-v11.html#mapa=vila&rodada=1`. A ladeira continua sendo o mapa que abre sozinho.

- Cada lugar é feito por uma receita, a partir de tipo, tamanho do lote e semente. O bairro muda a cada rodada: ruas, praça, feira e lotes ficam onde estão, e o lugar que abre em cada lote e o interior dele saem do número da rodada (`src/sim/vila/sorteio.ts`). O bar é sempre o primeiro lote. O mesmo número dá sempre o mesmo bairro.
- As regras são as da ladeira, com contágio menor. Se a briga morrer com menos de 300 envolvidos, nasce outra desavença no bar, até 3 vezes.
- Com tanta gente, a câmera automática fica mais tempo em cada cena, prefere a briga vizinha e sai logo quando a cena acaba.
- Pular para um instante distante demora: a rodada é refeita passo a passo.

## Câmera e balanço

Numa briga comum a câmera não treme, por mais gente que tenha. Só explosão, capotamento e batida forte dentro do quadro dão um empurrão breve, de no máximo 6 pixels em qualquer zoom, e nunca dois seguidos em menos de 2,6 s.

Quem pede menos movimento no sistema operacional tem a câmera sempre parada. Quem já tinha mexido no balanço numa versão anterior continua com a sua escolha.

## Rodadas por endereço

O endereço da página leva a rodada: `#mapa=ladeira&rodada=5&moradores=120&…`. Quem abrir o mesmo endereço vê a mesma coisa. `node testes/apoio/endereco.ts 5 intenso` escreve um pronto.

- `mapa`: `ladeira` ou `vila`. **Outra rodada** continua no mesmo lugar. Um mapa que saiu do jogo abre a ladeira.
- `t=52.5` abre naquele segundo. `olhar=x,z,altura` põe a câmera num ponto e `olhar=auto` liga a automática.
- `demonstracao=janela`, `escada`, `cadeira` ou `incendio` arma uma cena na ladeira. Ela não entra no placar geral.
- Uma lista com mais nomes do que moradores faz o bairro crescer, e a rodada passa a ser outra.

As regras também cabem no endereço, para os testes. Num endereço da ladeira que traz alguma delas, as que faltam valem 1; na vila, valem o que está em `DA_VILA`.

- `preparo`: a espera antes de acertar. `contagio`: até onde uma briga puxa gente. `teimosia`: quanto demora para cansar e fugir. `fragilidade`: quanto cada pancada machuca. `letalidade`: quanto do estrago vira morte em vez de desmaio.
- `perigos`, `transito` e `tiroteio`: 1 liga. `motoristas`, `briga`, `espalha` e `rotas`, dos endereços antigos, são ignorados.

As regras de cada mapa estão em `src/sim/perfis.ts`.

## Pixel art

O jogo é sempre em pixel art, com cada pixel ocupando 3 × 3 em 1080p. Os outros desenhos (original, mais detalhe e pixels grandes) continuam no código para as medições: `window.boteco.palco.grossura` aceita `null`, `'fino'`, `'medio'` e `'grosso'`.

É a mesma cena 3D, com a mesma câmera e o mesmo Bapinho. O mundo é desenhado pequeno, as cores se juntam em poucos tons e cada pessoa, móvel e carro ganha um contorno da própria cor. A ampliação usa sempre um número inteiro, sem borrar, e o cenário anda junto com a câmera sem tremer. Desde a versão 10 os botões e textos seguem a mesma ideia. Tudo está em `src/cena/pixel/`; a quantidade de tons é `uTons`.

Limites:

- Na vista geral, cada olho tem um ou dois pixels, e placas pequenas não dá para ler.
- Quem anda ou gira muda de contorno a cada quadro, porque a animação continua a do 3D. Não há quadros de sprite desenhados à mão.
- Durante o zoom os contornos se refazem. Parado ou arrastando, não.
- Em janelas de altura fora do comum, o número de linhas muda um pouco para a escala continuar inteira.

## Perigos

- **Vidraças** trincam e quebram com impacto. Gente e objeto atravessam com a força que sobrar e podem acertar quem está do outro lado. Quem empurrou leva a conta. Quebrada, a vitrine vira passagem e dá para ver e bater através dela.
- **Botijões** aguentam pancada fraca. Com pancada forte, chiam por um instante e explodem: empurram, machucam conforme a distância, quebram vidro e disparam outros botijões. Parede protege.

Nada disso tem hora marcada: só acontece se a briga chegar lá. A rodada só termina quando não há mais perigo ativo. Os valores estão em `VIDRO`, `EXPLOSAO` e `TRANSITO`, em `src/sim/parametros.ts`.

## Como se morre

Cada pancada tira **vida** e soma **trauma**. A vida volta em parte quando a pessoa acorda; o trauma não volta até o fim da rodada. Quando a vida chega a zero, a pessoa desmaia. Ela morre, em vez de desmaiar, em dois casos:

1. **Acumulou demais:** o trauma chegou a 88.
2. **Pancada pesada demais:** o último impacto foi de cadeira, garrafa, mesa, parede ou queda após ser jogado (ou qualquer outro objeto), e passou em 14 ou mais do que restava de vida.

O trauma é o dano multiplicado por um peso: soco 0,6; empurrão e encontrão 0,4; tropeço e escorregão 0,7; cadeira 0,9; mesa e garrafa 1,2; halter 1,3; ser jogado 1,4; parede 1,5. Não há sorteio de morte. A `letalidade` multiplica trauma e sobra; no zero ninguém morre. Tudo está em `LETALIDADE`, em `src/sim/parametros.ts`.

Quem morre solta o que segurava, deixa de ser alvo e não age mais até a próxima rodada. No visual, o desmaiado continua rosa, de olhos fechados. O morto fica lilás, com X nos olhos, mesmo com o sangue desligado.

## Níveis e quem vence

Todo mundo começa a rodada no nível 1. Só sobe quem derruba gente, com desmaio ou morte. O máximo é o 5, e tudo zera na rodada seguinte.

| Nível | Experiência | Derrubar alguém deste nível vale |
| --- | --- | --- |
| 1 | 0 | 1 |
| 2 | 1 | 2 |
| 3 | 2 | 2 |
| 4 | 3 | 3 |
| 5 | 4 | 3 |

- **O nível melhora a habilidade, não a força.** Quem sobe desvia mais, emenda mais golpes, perde menos o próprio golpe quando apanha, contra-ataca mais e cansa menos. Do 4 em diante, percebe o golpe mesmo distraído. O dano é o mesmo.
- **Tem limite.** Sozinho contra comuns, o nível 5 ganha de um quase sempre, de dois mais ou menos uma vez em três, e de três ou quatro quase nunca. `node testes/apoio/duelo.ts` mede.
- **No nível 5, acidente bobo só desmaia:** tropeçar, escorregar ou rolar a escada sem outra pessoa ter provocado. O trauma fica, e carro, fogo, explosão e pancada continuam matando.
- **Vence o sobrevivente de maior nível.** No mesmo nível, quem derrubou mais gente e, depois, quem atingiu mais pessoas diferentes. Se continuar igual, a posição é dividida: 1º, 1º, 3º.
- O crédito é de quem causou, não de quem a vítima culpa. Acidente sem responsável e estrago em si mesmo não contam para ninguém.
- Bagunça, como virar mesa ou quebrar garrafa, aparece no resultado, mas não dá nível.
- Um efeito que termina depois da morte do autor ainda conta para ele, mas morto não entra na disputa.
- Sem sobreviventes, ou se nenhum deles derrubou alguém, a rodada não tem vencedor.
- **Na tela:** faixa branca na testa é nível 4; faixa amarela, com as pontas soltas atrás, é nível 5. O nível de cada um está na ficha.
- **Placar geral:** guarda vitórias, o maior nível a que cada nome já chegou, quantos derrubou e quantas vezes foi eliminado. A ordem é essa mesma: vitórias, nível, derrubadas. Ele recomeçou quando os níveis entraram.

A tabela está em `src/sim/porrada/nivel.ts`; os créditos, em `src/sim/regras/bagunca.ts`; a classificação, em `src/sim/placar.ts`. `node testes/apoio/niveis.ts` conta quantos chegam a cada nível e como morrem os melhores.

## Desenvolver

Precisa de Node 24 ou mais novo. Os testes de navegador usam o Edge com a placa de vídeo. Em Linux, como na nuvem, usam o Chromium do Playwright desenhando pelo processador: serve para ver se funciona e para fotos, não para medir desempenho.

```
npm install
npm run dev         # servidor local; /modelo.html mostra o Bapinho em todas as poses
npm run build       # confere tipos e gera ../Ladeira-v11.html. Nunca escreve nos HTML das versões anteriores
npm test            # regras, as rodadas gravadas, o equilíbrio da ladeira, revisão, fronteiras do código
node testes/ouro/gravar.ts # regrava as rodadas de conferência. Só quando uma regra mudar de propósito, num commit que diga por quê
node testes/apoio/equilibrio.ts 24 1 # duração, envolvidos, mortes e golpes da ladeira; quantas rodadas e a primeira
npm run navegador   # testa o Ladeira-v11.html no Edge e o roteiro da v7; fotos em resultados/
node testes/fotos-telas.mjs    # fotografa cada tela em resultados/v11/; aceita medidas, como 390x844
node testes/fotos-extremos.mjs # o cartaz com nome comprido, figurinha, empate, ninguém vivo e ninguém brigando
node testes/navegador-vila.mjs # só a vila no navegador; também vai no npm run navegador
node testes/navegador-bairros.mjs [pasta] # trocar de bairro e de mapa dá a mesma imagem que abrir direto; também vai no npm run navegador
node testes/apoio/fiscal-vila.ts 1-6 # rodadas da vila até o fim, conferindo se nada impossível acontece
npm run comparar-versoes # mede a V10, a primeira V11 e a atual, e diz quantas vezes melhorou; só vale no PC, com o resto fechado. O pátio só existe nas antigas
node testes/contar-desenho.mjs nome=arquivo.html # triângulos e chamadas por quadro; vale sem placa de vídeo
node testes/foto-vila.mjs pasta 1 70 bar:3,0,14 # pasta, semente, instante e nome:x,z,altura; altura 0 é o mapa inteiro
node testes/mostruario.mjs pasta # fotografa várias saídas de cada receita
node testes/apoio/rodadas-vila.ts 1-3 # rodadas da vila até o fim
npm run preservado  # confere que os arquivos das versões anteriores não mudaram
npm run provocadas  # repete uma demonstração com muitas sementes; aceita qual, quantas e perfil
npm run endereco    # escreve o endereço de uma rodada da ladeira
npm run estabilidade # troca de rodada, de lugar e de janela muitas vezes e confere a memória; a prova longa é com 30 3
npm run letras      # refaz as duas letras da interface em src/ui/letras/
npm run auditar     # muitas rodadas normais da ladeira conferidas passo a passo; aceita quantas, primeira semente, perfis e moradores
npm run volante     # carros e ocupantes conferidos passo a passo; aceita primeira e última semente
npm run tremor      # quanto a câmera se mexe numa briga lotada, versão 6 contra a atual
npm run escolher    # refaz testes/apoio/escolhidas.ts, depois de mudar uma regra
npm run procurar    # sementes para as demonstrações e para os testes de cadeia; aceita quantas, primeira e quais
npm run capturas    # tira as fotos do HTML final em resultados/capturas/
npm run economia    # desenho antes e depois da economia, na mesma cena
npm run medir       # desempenho; grava medicoes/v7/. Feche outros programas antes
npm run comparar    # modelo da v2 contra o low poly, na mesma cena; cerca de 30 segundos
npm run modelo      # fotografa a folha de modelo do Bapinho
```

`npm run navegador` e `npm run medir` usam o `Ladeira-v11.html` já empacotado. Rode `npm run build` antes.

## Endereço na internet, mais para a frente

Nada foi publicado. O jogo já está no formato que o GitHub Pages serve:

- É um arquivo só, `Ladeira-v11.html`, com código, estilo, fontes e sons dentro. Não tem servidor, banco nem conta.
- Não usa caminho que comece na raiz do site, então pode ficar numa subpasta como `usuario.github.io/bapo/`.
- A rodada vai depois do `#`, que o servidor nem recebe. Não precisa de regra para página não encontrada.
- Nomes, placar geral e preferências ficam no navegador e pertencem ao endereço: o que foi guardado abrindo o arquivo direto não aparece no site.

`node testes/navegador-v7.mjs subcaminho` serve o arquivo numa subpasta local e confere que o único pedido é o próprio HTML. O arquivo aberto direto é o caso de todos os outros testes de navegador. Para publicar bastará pôr uma cópia com o nome `index.html` na pasta servida.

## Onde mudar cada coisa

| Quero mudar | Arquivo |
| --- | --- |
| Força, alcance, chances, gravidade, limites do endereço | `src/sim/parametros.ts` |
| O que cada objeto faz, como é desenhado e como a tela fala dele | `src/sim/objetos/fichas.ts`, `src/cena/objetos.ts`, `src/ui/objetos.ts` |
| Quem são os moradores e o temperamento deles | `src/sim/elenco.ts` |
| As regras de cada mapa | `src/sim/perfis.ts` |
| Salão do bar da ladeira | `src/sim/planta.ts` |
| Mapa da ladeira: alturas, lojas, móveis, paradas | `src/sim/ladeira/`; a regra de altura é `src/sim/relevo.ts` |
| Mapa da vila: terreno, lotes, ruas, moradores | `src/sim/vila/`; desenho em `src/cena/vila/` |
| Receitas dos lugares: bar, padaria, mercado e outros | `src/sim/receitas/`; desenho em `src/cena/receitas/` |
| Quem dirige, embarca, desce e foge de carro | `src/sim/volante/`: `embarque.ts`, `conducao.ts`, `saida.ts`, `inicio.ts`; vagas e bancos em `lugares.ts` |
| Carro aberto e gente sentada nele | `src/cena/quarteirao/conversivel.ts`, `src/cena/quarteirao/assento.ts` |
| Tamanho, cor e duração das explosões | `src/cena/explosao/receitas.ts`; som em `src/jogo/sons/explosao.ts` |
| Limite e descanso do balanço da câmera | `src/cena/impulso.ts` |
| Cadeira de rodas e carrinho | `src/sim/rodas/` |
| Incêndio, jato de água e bombeiros | `src/sim/fogo/` |
| Golpes, esquiva, cadeirada e espalhamento | `src/sim/porrada/`; números em `tabela.ts` |
| Poses e tranco da briga | `src/cena/poses-briga.ts`, `tranco.ts` |
| Pombos, cachorro, bandeirinhas e varal | `src/cena/ladeira/vida.ts` |
| Tiroteio | `src/sim/tiroteio/`; desenho em `src/cena/ladeira/balas.ts` |
| Demonstrações provocadas | `src/sim/ensaio.ts` e `testes/apoio/demonstracoes.ts` |
| Desenho da ladeira, fogo e água | `src/cena/ladeira/` |
| Como um mapa é montado: paredes, portas, regiões, povoamento | `src/sim/bairro/` |
| Vidro, botijão, explosão e carro | `src/sim/ambiente/` |
| Contágio e testemunhas | `contagio.ts`, `testemunhas.ts`, em `src/sim/regras/` |
| Quem revida, foge, assiste ou separa | `src/sim/regras/motivos.ts`, `fuga.ts`, `plateia.ts` |
| Como uma briga anda e termina | `src/sim/regras/briga.ts` |
| Socos e arremessos | `src/sim/regras/combate.ts` |
| Agarrar e jogar, escudo, quedas em cadeia, tropeços | `agarrao.ts`, `defesa.ts`, `cadeia.ts`, `acidentes.ts`, em `src/sim/regras/` |
| O que começa a confusão e quando ela acaba | `src/sim/regras/incidentes.ts` |
| Movimento, colisão e voo | `src/sim/fisica/` |
| Quanto machuca, quem morre | `LETALIDADE` em `parametros.ts` e `src/sim/regras/ferimentos.ts` |
| O que cada nível melhora, quanto custa subir e quanto vale derrubar | `src/sim/porrada/nivel.ts` |
| O que vai para a conta de cada um | `src/sim/regras/bagunca.ts` |
| Faixa dos níveis 4 e 5 | `src/cena/modelos/faixa.ts` |
| Ordem do ranking e desempate | `src/sim/placar.ts` |
| Corpo e cores do Bapinho | `src/cena/modelos/`; `simples.ts` é o de longe, e muda junto |
| Sombra: o que ela cobre e o que fica guardado | `src/cena/luzes.ts`, `sombra.ts` |
| Tela inicial e ordem da abertura | `src/main.ts`, `src/jogo/entrada.ts` |
| Ajuste automático para computador fraco | `src/jogo/folego.ts`; níveis em `ALIVIOS`, em `src/cena/palco.ts` |
| Gestos e poses | `src/cena/poses.ts` |
| Impactos, poeira e sangue | `src/cena/efeitos/` |
| Pixel art: tons, contorno, tamanho do pixel | `src/cena/pixel/` |
| Paredes, móveis de rua, copas e carro | `src/cena/quarteirao/` |
| Cenário, luz, móveis, câmera | `src/cena/` |
| Câmera automática, volta no tempo, nomes do chat, preferências | `src/jogo/` |
| Rodadas para testar | `testes/apoio/escolhidas.ts` |
| Teclado e mouse | `src/controles/` |
| Textos, Achar, ficha, Opções, lista completa | `src/ui/` |
| Início, cartaz do resultado, tamanho do pixel da interface | `src/ui/telas/` |
| Pincel, papel, lousa, muro, selo | `src/ui/tinta/` |
| Poses e enquadramento das fotos dos cartazes | `src/cena/retrato.ts` |
| Pausa, reinício, endereço, som | `src/jogo/` |
| O que a medição mede | `src/medicao/plano.ts` |

## Como criar um objeto novo

1. **O que ele faz:** acrescente o nome em `TipoObjeto` e uma ficha em `src/sim/objetos/fichas.ts`. Cada campo está explicado ali, e `null` quer dizer "não dá". Quanto machuca, quem consegue pegar, se quebra, se serve de escudo: tudo se decide na ficha.
2. **O desenho:** uma forma em `src/cena/objetos.ts`, com a versão de longe.
3. **O nome na tela:** as falas em `src/ui/objetos.ts`.
4. **Onde aparece:** a receita do lugar, com `o.soltos.push({ tipo, x, z })`. Exemplo: `espalharHalteres`, em `src/sim/receitas/lazer.ts`.

São esses quatro arquivos, mais o nome dele em `testes/apoio/anotacoes.ts`, que as ferramentas de medição usam. O TypeScript acusa o que faltar, e `testes/fichas.test.ts` confere se a ficha faz sentido. As rodadas dos bairros onde ele aparece mudam: regrave o ouro num commit só dele e suba o número em `src/sim/versao.ts`.

Isto vale para o que os objetos já sabem fazer. Rolar, soltar outra coisa ou espirrar é regra nova: um campo a mais na ficha e o código dela, uma vez só.

## Trocar o modelo pela arte final

1. Crie um arquivo em `src/cena/modelos/` que devolva as oito peças descritas em `modelo.ts`: cabeça, três pares de olhos, tronco, dois braços e perna. Cada peça tem a origem na própria junta.
2. Use as medidas de `medidas.ts` para as juntas baterem com as poses.
3. Registre o modelo em `catalogo.ts`. `criarSimples`, a versão com menos lados para ver de longe, é opcional. Se for o novo padrão, mude `MODELO_PADRAO`.

Simulação, poses, sangue e níveis não mudam. `npm run modelo` fotografa todas as poses para conferir. O esqueleto é de peças rígidas: um modelo com deformação de malha ou animação própria pediria mudar também `personagens.ts`.

## Como as partes se encaixam

```
sim ──► cena ──► jogo ◄── ui, controles
 └──────► medicao ◄── cena
```

- `src/sim/` decide tudo. Anda em passos fixos de 1/60 s, com sorteio por semente, e não conhece a tela. Desenho, câmera e som só leem o que ela produz.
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
- Tropeço em cadeira derrubada, em halter ou em gente caída, e escorregão em poça, para quem corre.
- Agarrar, erguer, girar e jogar outro morador, que pode derrubar gente e mesas.
- Cadeira erguida como escudo contra soco e objeto.
- Preparação mais longa antes do arremesso e giro próprio de cada objeto.

## Ficou para depois

- Sala por dentro embaixo do bar. O mapa tem uma altura só em cada ponto, e o térreo do bar é fachada pintada.
- Girar a câmera em passos.
- Carros em mão dupla.
- Conexão com a Twitch. A lista de participantes é só local.

## Definições provisórias

- **Foco:** grupo de duas ou mais pessoas em que alguém ataca alguém. Grupos a menos de 3 m, sem parede no meio, contam como um só.
- **Envolvido:** deu ou recebeu golpe ou impacto de objeto, ou foi arremessado. Quem só levou encontrão ou perdeu a mesa conta como afetado.
- **Fim da rodada:** seis segundos sem ninguém brigando, fugindo ou desmaiado e sem nada voando. O placar congela nesse momento.
