# Revisão da arquitetura antes de apagar regras, criar níveis e criar fichas de objetos

Caminhos a partir de `boteco/`. **Li** = conclusão de leitura. **Rodei** = testado no Node, na nuvem (vale para regra, não para FPS).

| Etapa | Estado |
| --- | --- |
| 1. Um ouro só | Feita |
| 2. Apagar as chaves e os mapas antigos | Feita |
| 3. Acabar com as versões disfarçadas | Feita |
| 4. Níveis | Feita |
| 5. Ficha dos objetos | Feita, com o halter de prova |

O texto das etapas 1 a 3 é o plano original, com as linhas do commit `d66b3e5`. O que saiu diferente está em "Como ficou", logo depois do resumo.

## Resumo

A base está boa: camadas, sorteio, foto e vizinhança não precisam mudar. O que atrapalha são três coisas:

1. A rede de proteção olha para o lugar errado. Os quatro conjuntos de ouro cobrem boteco, pátio, quarteirão e a ladeira antiga. **Nenhum cobre o que abre hoje: a ladeira V7 e a vila.**
2. As versões antigas não estão só nas três chaves. Também se escondem em `planta.relevo`, `planta.bairro`, `assenta`, `insiste`, `vias` e `rotas`.
3. Cada tipo de objeto é reconhecido pelo nome: 71 comparações em 35 arquivos de `src`.

Ordem original: rede nova → apagar chaves → apagar versões disfarçadas → níveis → fichas. Uma etapa por vez, um commit ou mais por etapa.

## Como ficou, depois das etapas 1 a 3

- **Ouro:** `testes/ouro/` tem 12 casos: 3 da vila com 1000 e 9 da ladeira. `npm test` compara; `node testes/ouro/gravar.ts` regrava, só num commit que diga por quê. As médias da ladeira ficam em `testes/equilibrio.test.ts`.
- **Mapas:** só ladeira e vila. O padrão de `new Mundo` não existe mais: todo mundo recebe uma planta.
- **Avenidas:** `via` e `vias` viraram uma lista só, `planta.vias`. `bairro.rua` é a primeira de `bairro.ruas`.
- **Ladeira na 3b:** as rodadas mudaram uma vez e a versão da simulação passou a 8.0. Entrou junto o conserto da cadeira de rodas que travava depois de um empurrão fraco.

Onde o plano estava errado:
- Com `transito=0`, que nenhuma tela oferece, seis de cem rodadas da ladeira mudaram na 2c. Duas regras (um acréscimo de tempo no golpe e o resgate de móvel preso) estavam atrás de `motoristas` sem ter relação com carro. Nos endereços normais nada mudou.
- A ladeira tinha um defeito que o plano não cita: carros presos por até dois minutos atrás de outro estacionado. A 3b resolveu.

Ficou por fazer:
- **Vidro quebrado não vira passagem no cálculo de caminhada.** `bairro/passagens.ts:10` procura a abertura por identidade, e `recontarVidros`, em `mundo.ts`, cria um objeto para cada lado. O conserto muda também a vila.
- Na rotina, dois carros às vezes se encostam na ultrapassagem e a confusão começa por ali. Sem desavença nenhuma, em 150 s, acontecia em 5 de 24 rodadas e agora em 6.
- Linhas compridas: nenhuma acima de 160 colunas nos arquivos tocados. Ainda há em arquivos de `sim/regras` e `sim/porrada` que não foram tocados (`defesa`, `cadeia`, `contagio`, `cadeirada`, `roda`, `reacao`, `vizinhanca`), então o limite ainda não está em `arquitetura.test.ts`.

## Como ficou a etapa 4

- **Tabela:** `sim/porrada/nivel.ts`. Os degraus pedem 1, 2, 3 e 4 de experiência. Vítima de nível 1 vale 1; de 2 ou 3, vale 2; de 4 ou 5, vale 3.
- **Além do plano:** a partir do nível 4 a pessoa também desvia quando está distraída (`atento`), e desviar vale contra voadora e agarrão. Era assim, de surpresa, que muitos dos melhores morriam.
- **Medidas na ladeira, 168 rodadas:** alguém chega ao 5 em 105. Em 100 delas são de 1 a 3 pessoas. Em 63 ninguém chega. Morrem 13% dos que chegam ao 5 e 16% dos que param no 4; sem as habilidades eram 16% e 21%.
- **Medidas na vila, 6 rodadas:** 14 a 24 pessoas chegam ao 5, uma em cada 53. Vence sempre alguém do nível 5. Morrem 19% dos que chegam ao 4 ou ao 5, o mesmo que sem as habilidades: ali quase não ajudou.
- **Desempate:** maior nível, depois quem derrubou mais, depois quem atingiu mais gente, que já era o critério. Só com os dois primeiros, uma rodada em cada cinco terminava empatada.
- **Ferramentas:** `testes/apoio/niveis.ts` conta níveis e mortes; `testes/apoio/duelo.ts` mede as lutas.
- **Não é acidente bobo:** bater sozinho na parede e cair de um andar sem ninguém ter provocado. A lista do dono só tem tropeço, escorregão e escada.

## Os primeiros sinais, conferidos

| Sinal | Resultado |
| --- | --- |
| ~200 pontos de versão | São uns 130; o resto é a palavra "briga" em comentário. `m.briga/espalha/motoristas`: 41 linhas em 27 arquivos |
| ~110 linhas com nome de objeto | 71 comparam o tipo. O resto é nome de causa, de feito ou cadeira de rodas |
| 746 linhas acima de 200 colunas, 91 acima de 400 | Verdade, mas as piores são receitas e desenho (`cena/receitas/*`, `sim/receitas/lazer.ts`), fora deste caminho. Em `src/sim` são 310 |
| 4 ouros repetidos | Verdade: 16 arquivos quase iguais e 4 JSON |
| `Pessoa` com ~50 campos, `Mundo` em muitos arquivos | Verdade, e não atrapalha nenhum dos três passos |

---

# VALE MUDAR, em ordem

## Etapa 1 (feita). Um ouro só, do jogo de hoje (antes de apagar qualquer coisa)

**Ajuda:** todos os passos. **Tamanho:** 4 arquivos novos. **Risco:** nenhum. **Sem isto:** apaga-se código sem saber se a ladeira e a vila mudaram.

**Por que dá certo.** `sim/mundo.ts:117` só liga as chaves em mapa com relevo, e a ladeira V7 e a vila têm as três em 1 (`sim/perfis.ts:15-22`). Apagar o lado "desligado" não pode mudar esses dois mapas (**li**). Se o ouro acusar diferença na etapa 2, foi erro.

**Como fazer**
- `testes/ouro/{casos,correr,gravar}.ts` + `atual.json` + `testes/ouro.test.ts`, usando `criarMundo(rodadaPadrao(mapa, semente))`. Durante a etapa 1 use outro nome, para conviver com os antigos.
- Casos: 8 rodadas da ladeira até o fim (uma com lotação máxima, uma com `ensaio: 'janela'`) e 3 da vila por 60 s com 1000. Tempo na nuvem (**rodei**): 2 a 10 s por rodada da ladeira, 15 s por minuto da vila. Rode com `testes/apoio/paralelo.ts`.
- Guarde uma assinatura a cada 10 s, não só a final. Assim o teste diz em que segundo divergiu.
- A assinatura atual (`sim/assinatura.ts`) não vê carros, rodas, vidros, chamas nem o sorteio. No teste, some isso (o teste "a mesma demonstração repete tudo", em `cadeia.test.ts`, já faz algo parecido).
- `gravar` grava do código atual. Regra: só se regrava num commit que diz por que mudou.

**Medidas de equilíbrio** (teste separado, faixas largas, 24 sementes da ladeira): termina antes de 260 s; duração; mortos; desmaios; golpes; explosões; travados do `Fiscal`. Grave a média de hoje e aceite ±30%.
Referência (**rodei**, ladeira, sementes 1 a 12): 59 a 199 s, 2 a 39 mortes, 1 a 16 desmaios. Varia muito: cobre a **média** das sementes, nunca uma rodada sozinha.

**Testar:** gravar, rodar duas vezes, dar igual. Trocar um número de `PORRADA` e ver o teste falhar.

## Etapa 2 (feita). Apagar as chaves `briga`, `espalha`, `motoristas` e, junto, `rotas`

**Ajuda:** é o passo 1, e os níveis dependem dele (hoje há dois lugares que dão soco). **Tamanho:** ~30 arquivos em `src`, ~15 em `testes`. **Risco:** baixo com a etapa 1 feita. **Sem isto:** níveis e fichas teriam de ser escritos duas vezes.

**Antes:** o dono decide os mapas antigos (ver o fim). O plano supõe que quarteirão e pátio saem.

**2a. `briga`** (vira sempre verdadeira)
- Morre inteiro: `perseguir` em `regras/briga.ts:94` (substituído por `cacar`, em `porrada/caca.ts`); `golpear` em `regras/combate.ts:42` (**manter** `quemEstaNaFrente` e `ferir`); os desvios de `comportamento.ts:43` e `:79`; `BRIGA.chanceEmpurrao`.
- Vira uma linha só: `quedas.ts:15`, `retomada.ts:27`, `agarrao.ts:28`, `plateia.ts:41-42`, `ferimentos.ts:22`, `motivos.ts:78`, `briga.ts:52,73`, `fisica/apoio.ts:53`, `botijoes.ts:35`, `porrada.ts:20`, `cena/poses-briga.ts:13`, `cena/personagens.ts:99,105`, `jogo/camera-automatica.ts:120`.
- Cuidado: em `cena/poses.ts:163`, `golpear` ainda serve a arremesso, empurrão de corpo e mesa.

**2b. `espalha` e `rotas`**
- `testemunhas.ts:28`, `moveis.ts:24`, `acidentes.ts:38`, `fuga.ts:50-51`, `carro.ts:128`, `pessoas.ts:100`, `porrada.ts:19`.
- Em `rumo.ts:22`, `paraLonge` sempre devolve resposta. O resto de `refugioNoBairro` já não roda, e **leva junto a quarta chave escondida, `rotas: 'novas'`**: `mundo.ts:38-59,116`, `BAIRRO.bonusRegiaoNova/margemPlausivel/fugaMaxima`, `jogo/partida.ts`, `jogo/endereco.ts:23,41,50`.

**2c. `motoristas`** (vira "este mapa tem carros")
- `mundo.ts:63,117,134`, `comportamento.ts:28`, `rotina.ts:119`, `fuga.ts:17`, `porrada.ts:44`, `carro.ts:66,90,104,122,157`, `colisao.ts:74`, `desastre.ts:29`, `objetos.ts:160`, `embarque.ts:18`, `cena/quarteirao/carro.ts:70-71`.
- Com `transito = 0` a lista de carros é vazia; não precisa de outra chave.

**2d. Fechar**
- Tirar as chaves de `Ajustes`, `AJUSTES_PADRAO`, `LIMITES_AJUSTE`, `perfis.ts` (`AVULSOS`, `LADEIRA_V5`, `LADEIRA_V6`), `endereco.ts`, do script `pares` e do README. Endereço antigo com essas chaves deve ser ignorado sem erro.
- Aposentar `ouro-v4/v5/v6` e o ouro antigo; `briga-v6.test.ts` e `volante.test.ts` perdem só os testes de ligar e desligar. O resto deles continua valendo.
- `testes/preservado.ts` compara o `arquivo/`: não mexer.
- Reveja `revisao.test.ts`, `ajustes.test.ts`, `codigo.test.ts` e `cadeia.test.ts`: usam `doPerfil`, que hoje traz a briga antiga. As sementes "achadas" (194, 46, 27) terão de ser procuradas de novo com `testes/apoio/achados.ts`.

**Testar:** a cada um dos 2a, 2b e 2c, **o ouro da etapa 1 idêntico**, sem regravar. No fim, a suíte inteira.

## Etapa 3 (feita). Acabar com as versões disfarçadas em `if planta.x`

**Ajuda:** níveis e fichas (menos caminhos por regra). **Tamanho:** ~20 arquivos. **Risco:** médio, porque **a parte 3b muda as rodadas da ladeira**. Por isso é um commit à parte. **Sem isto:** o jogo funciona, mas todo objeto novo encontra dois comportamentos em `objetos.ts`, `voo.ts` e `locomocao.ts`.

**É característica do mapa (fica, sem `if`):** a altura do chão em `mundo.chao/alcanca`, `fisica/apoio.ts`, `locomocao.ts:10,57`, `acidentes.ts:22`, `rodas/movimento.ts`, `objetos.ts:40,50,55`, `voo.ts:22,43`, `carro.ts:140,196`, `desastre.ts:25`, `cena/apoio.ts`, `camera.ts`, `jogo/queda.ts:11`. Faça `relevo` obrigatório; mapa plano recebe altura 0. Também ficam `vias` em `viasDe/viaDe/mesmaVia`, e `insiste` em `incidentes.ts:139`.

**É versão disfarçada (some):**
- 3a, ouro idêntico. De `relevo`: `bagunca.ts:19`, `combate.ts:20`, `ferimentos.ts:18`, `corpo.ts:65`, `colisao.ts:57`, `carro.ts:153`, `pessoas.ts:45,82`, `locomocao.ts:50,52`, `voo.ts:45`, `objetos.ts:17`, `chama.ts:34,42`, `mundo.ts:135,137`, `cena/palco.ts:114`. De `bairro` (só separam o boteco clássico): `locomocao.ts:23,53`, `rotina.ts:29,58,61,62,137,142`, `incidentes.ts:110`, `ferimentos.ts:61`, `pessoas.ts:29`, `objetos.ts:37`, `mundo.ts:143,148,186`.
- 3b, muda a ladeira. `assenta` sempre ligado (some também em `bairro/construir.ts`; o resgate próprio da ladeira em `objetos.ts:160` fica repetido e sai). `insiste` em `briga.ts:40`. `vias` em `faixa.ts:70,81`. Depois, `via` e `vias` viram uma lista só.

Os `if` de `bairro` só somem quando nenhum teste usar `new Mundo(n)`, que é o boteco. Troque por `criarMundo(rodadaPadrao('ladeira', n), false)`: os 26 primeiros moradores são o mesmo elenco, na mesma ordem (`bairro/povoar.ts`). Mudam as posições. Atingidos: `placar`, `letalidade`, `interacoes`, `simulacao`, `foto`, `poses`, `jogo`, `turma`, `resgate`. `cena/retrato.ts:46` (rostos do cartaz) e `dev/modelo.ts:42,60` também usam o boteco.

**Testar:** 3a com ouro idêntico. 3b com medidas de equilíbrio, `presos-v7`, `degrau`, `resgate`, `transito` e `auditar-ladeira.ts`; regravar o ouro **uma vez**.

## Etapa 4 (feita). Níveis

**Tamanho:** 1 arquivo novo, ~7 em `sim`, ~7 em `ui` e `jogo`. **Risco:** médio, no equilíbrio, não no código.

**Onde entra**
- **Dados:** `nivel` e `experiencia` em `Pessoa` (`tipos.ts`, `pessoa.ts`). A foto copia sozinha.
- **Ganho, um lugar só:** `desmaiar()` e `morrer()` em `regras/ferimentos.ts:37` e `:46`, junto de `creditar`. Todo dano já passa ali, com autor e vítima. `vale()` em `bagunca.ts` já recusa a si mesmo, acidente e depois do fim.
- **Tabela, um arquivo novo:** `sim/porrada/nivel.ts`, cinco linhas de multiplicadores. Quem lê:

| Habilidade | Onde |
| --- | --- |
| Desviar | `porrada/golpe.ts:118`, em `esquivar` |
| Emendar | `porrada/golpe.ts:25` |
| Aguentar (não perder o golpe ao apanhar) | `porrada/golpe.ts:89` |
| Contra-atacar | `porrada/reacao.ts:29` |
| Cansar menos | `regras/ritmo.ts:32`, `cansar`. O fôlego é outra conta: gasta em `golpe.ts:58`, `voadora.ts:34`, `agarrao.ts:65` e `fisica/pessoas.ts:60` |

- Dano do soco não lê a tabela. **Nível 1 vale exatamente 1 em tudo e não faz sorteio novo:** até a primeira pessoa cair, a rodada é idêntica à de antes. É um bom teste.
- **Nível 5 e acidente bobo:** em `machucar()`, na linha 27, que escolhe entre `morrer` e `desmaiar`. `ehFatal` fica como está. Bobo = sem autor (ou autor é a própria pessoa) e causa na lista escolhida pelo dono. O trauma não zera: depois de acordar, uma pancada de verdade ainda pode matar.
- **Resultado:** a ordem fica só em `sim/placar.ts`. Textos em `ui/{ficha,resumo,textos,turma}.ts` e `ui/telas/{cartaz,resultado}.ts`. O placar geral de `jogo/turma.ts` guarda pontos no navegador: use uma chave nova, sem converter. Mantenha `bagunca.feitos` (serve aos textos e aos retratos); saem só os valores de `BAGUNCA.pontos` e `danoPorPonto`.

**Aviso de equilíbrio (rodei).** Hoje quase ninguém derruba muita gente:
- Ladeira, 12 rodadas: quem derruba, em geral derruba 1 pessoa. Chegar a 4 ou mais aconteceu em **2 de 12**.
- Vila, 2 rodadas (uma foi cortada aos 420 s, sem terminar): 309 e 327 pessoas derrubaram alguém; o máximo foi 4 numa e 5 na outra.
- Se cada nível custar uma derrubada, o nível 5 quase nunca aparece. Os degraus têm de ser curtos, com a vítima de nível alto valendo mais. Meça de novo com os níveis ligados: quem sobe também derruba mais.
- Acidente bobo existe: tropeço sem culpado matou 8 pessoas em 12 rodadas da ladeira e uns 20 por rodada na vila.
- Derrubar a mesma pessoa duas vezes é raro (1 caso em 14 rodadas). Não crie regra para isso.

**Testar:** ganho por nível da vítima; limite no 5; nada depois do fim; nível 5 que tropeça desmaia e nível 4 morre; voltar no tempo com `fotografar/revelar`; `Fiscal` conferindo que experiência bate com os créditos; `placar.test.ts` refeito. Nas medidas: quantos por nível e quantos chegam ao 5. Regravar o ouro.

## Etapa 5 (feita). Ficha dos objetos

**Como ficou.** De 72 comparações de tipo sobraram 2, na mesma linha de `cena/manequim.ts`, que escolhe a cadeira e a garrafa dos retratos. O halter tocou 4 arquivos do jogo (ficha, desenho, nome e receita da academia) e 1 das ferramentas de teste. Diferenças do plano:

- A ficha não tem `rola`, `explode` nem "o que solta": nenhum objeto de hoje usa, nem o halter.
- Garrafa continua fora do índice de vizinhança: anotá-la a cada passo custava mais do que procurar entre as poucas que existem.
- "Apoio" virou parte de `vira`: só a mesa vira, e só nela se põem coisas em cima.
- `encosto` (roda de carro contra móvel) e `faixa` (o que está à frente do carro) continuam olhando todos os móveis: alcançam mais que os 2 m do índice.
- Um lugar pode ter objetos soltos no chão (`soltos`, na obra e na planta). Sem isso o halter não teria onde ficar.
- O limite de 160 colunas em `sim/regras`, `sim/porrada` e `sim/objetos` está em `arquitetura.test.ts`.

O resto desta seção é o plano original.

**Tamanho:** 1 arquivo novo em `sim`, ~29 arquivos de `sim` e ~6 de `cena`/`ui` tocados. É a maior etapa. **Risco:** médio; baixo se for feita por grupos com o ouro idêntico. **Sem isto:** cada objeto novo mexe em ~35 arquivos (72 comparações de tipo, contadas depois da etapa 3).

**A forma:** `sim/objetos/fichas.ts`, um `Record<TipoObjeto, Ficha>` de dados simples, no molde de `GOLPES` em `porrada/tabela.ts`. `null` quer dizer "não dá".

| Campo | Contém | Quem usa |
| --- | --- | --- |
| `raio`, `altura`, `massa`, `atrito` | números | `fisica/objetos`, `voo`, `pessoas`, `tiro`, `vidros` (`VIDRO.massa`), `explosao` |
| `pega` | alcance, preparo, força mínima | `armas`, `ritmo` (`PESO`) |
| `arremesso` | velocidade, giro, dano, empurrão | `combate`, `voo` |
| `golpe` | bater com ele na mão | `cadeirada` |
| `escudo` | quanto segura | `defesa` |
| `empurra`, `vira` | empurrar; virar com efeito | `moveis`, `agarrao` |
| `assento`, `apoio` | sentar; pôr coisas em cima | `rotina`, `passeio`, `povoar` |
| `tropeca` | chance | `acidentes`, `rodas/batidas` |
| `quebra` | poça, cacos, o que solta | `garrafas` |
| `rola`, `queima`, `explode` | números ou `null` | `objetos`, `chama`, `explosao` |
| `causa`, `dano` | nomes para o texto e a letalidade | `parametros` (`LETALIDADE`) |

Desenho e nome na tela ficam em `Record<TipoObjeto, …>` na `cena` e na `ui`: se faltar um, o TypeScript acusa. `cena/moveis.ts` já é quase assim.

**Teste no papel**

| Objeto | Só com a ficha? |
| --- | --- |
| Halter | Sim: pesado, pede força, dano alto, faz tropeçar, sem escudo. **Bom primeiro objeto** |
| Pneu | Pegar, jogar, empurrar e queimar, sim. Rolar em pé é regra nova: `escorrer` (`fisica/objetos.ts:49`) só desliza móvel caído em ladeira |
| Engradado | Pegar, escudo e quebrar, sim. Soltar garrafas exige criar objeto no meio da rodada, o que hoje não existe |
| Extintor | Bater, jogar e estourar, sim. O jato é regra nova |
| Botijão | Não por ora. Vive em lista própria (`ambiente/botijoes.ts`), parado, com pavio. Fica lá até alguém precisar carregá-lo |

Então "criar preenchendo uma ficha" vale quando o comportamento já existe. Comportamento novo é uma regra a mais, escrita uma vez e usada por todos.

**Duas armadilhas**
1. **Ordem da lista.** O código supõe mesas, depois cadeiras, depois garrafas: `quantosMoveis` (`mundo.ts:121`; dá -1 sem garrafa), paradas no primeiro que não é mesa (`agarrao.ts:82`, `fisica/objetos.ts:139`, `voo.ts:34`) e índices de mesa (`rotina.ts:183`, `montagem.ts:43`). Objeto novo entra entre as cadeiras e as garrafas, e os limites são calculados num lugar só.
2. **Custo.** Várias buscas de perto olham **todos** os objetos (a vila tem 526): `armas.ts:9`, `defesa.ts:27`, `briga.ts:109`, `voadora.ts:29`, `ambiente/encosto.ts:22`, `faixa.ts:44`. Passe as de até 2 m para `m.moveisPerto`. Garrafa não está nesse índice hoje; `acharArma` precisa de um que a inclua. A ordem crescente dos ids tem de ser mantida, senão a rodada muda.

**Ordem, com o ouro idêntico em cada commit**
1. Ficha com corpo e massa; trocar os números soltos.
2. Buscas de perto pelo índice.
3. Pegar, jogar, bater, escudo.
4. Virar, empurrar, apoio, assento.
5. Quebrar, queimar, tropeçar.
6. Só então o halter, num commit seu, regravando o ouro. É a prova: fora ficha, desenho, nome e onde ele aparece, nenhum outro arquivo deve mudar.

**Testar:** ouro; `interacoes`, `degrau`, `resgate`; um teste novo que confere cada ficha (ex.: quem tem `arremesso` tem `pega`); `testes/medir-sim.ts` antes e depois. FPS só no PC do dono.

## Pelo caminho. Linhas legíveis, só onde se mexe

Quebre as linhas compridas dos arquivos tocados em cada etapa, em commit separado e com o ouro idêntico. No fim, ponha em `arquitetura.test.ts` um limite de 160 colunas para `sim/regras`, `sim/porrada` e `sim/objetos`. Alguns arquivos vão passar de 220 linhas e terão de ser divididos.

---

# NÃO VALE MUDAR

- **Dividir `Pessoa` ou `Mundo`.** São dados simples e a foto copia tudo. Mexeria em ~100 arquivos sem ajudar em nada.
- **Sistema genérico de componentes ou de mensagens.** A ficha resolve com menos, e a ordem dos sorteios fica visível.
- **Rust/WebAssembly.** O custo é a vizinhança, não a linguagem, e jogaria fora o código que funciona.
- **Juntar carros, cadeiras de rodas, botijões e objetos.** São físicas diferentes.
- **Reformatar as 746 linhas de uma vez.** A maioria está em receitas e desenho, que este caminho não toca.
- **Manter as chaves "por garantia".** As versões antigas já estão em `arquivo/`.
- **Criar objeto no meio da rodada agora.** Só quando o engradado for pedido.

**Está bom, não mexer:** camadas e `arquitetura.test.ts`; `contas.ts`, `rng.ts`, `foto.ts`; `Vizinhanca` e `Celulas`; uma regra por arquivo; `GOLPES`; `ferir`, `machucar` e `creditar` como passagem única; eventos entre simulação e cena; `Fiscal`; receitas da vila; telas.

---

# DECISÕES DO DONO

A primeira já foi tomada: os três saíram, e o endereço antigo abre a ladeira.

1. **Os três mapas antigos ficam?** Recomendo tirar os três do jogo.
   - *Pátio:* só servia para teste de carga. A vila faz isso melhor. Sair é barato; `medicao/plano.ts` passa a medir na vila.
   - *Quarteirão:* só ~150 linhas são exclusivas (`sim/bairro/{quarteirao,paradas,regioes}.ts`, `cena/quarteirao/quarteirao.ts`, `criarChao`, `criarParedes`). **O resto da pasta `cena/quarteirao` e `desenho-paradas.ts` servem à ladeira e à vila: não apagar a pasta.** Uns 30 arquivos de teste ou ferramenta o citam. Se ficar, ganha a briga nova.
   - *Boteco:* o salão continua, porque a ladeira o usa. Sai só como mapa. Se ficar, os `if` de `bairro` da etapa 3 ficam também.
   - **Rodei** a briga nova nos dois, 8 rodadas cada: funciona e termina, mas quase sem apagões e **sem nenhuma morte**. Ficar com eles pede ajuste próprio.
2. **O que é acidente bobo no nível 5?** Sugestão: tropeçar, escorregar ou rolar a escada sem ninguém ter provocado. Carro, explosão e fogo continuam matando.
3. **Quem ganha a rodada?** Sugestão: maior nível entre os vivos; empate vai para quem derrubou mais gente; se continuar, empate mesmo.
4. **Quantos devem chegar ao nível 5?** Sugestão: de 1 a 3 por rodada na ladeira. Este número define os degraus.
5. **O placar geral guardado no navegador pode recomeçar?** Pontos antigos não viram níveis.
