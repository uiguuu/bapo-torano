# Progresso da v11: desempenho

Começado no PC do Igor e continuado na nuvem em 24/12/2026, para quem vai continuar sem ter visto nada disto. A Vila São Jorge, com 1000 moradores e bairro sorteado a cada rodada, já está neste código.

O jogo atual é `../Ladeira-v11.html`, gerado deste código. A v10 está em `../arquivo/v10-fontes` e `../arquivo/versoes-antigas/Ladeira-v10.html`.

## O pedido

**Meta:** 1000 Bapinhos a 60 FPS, também em PCs mais fracos que o do Igor (Ryzen 5 5600G, vídeo integrado), com folga para o OBS.

| # | Item aprovado | Situação |
|---|---|---|
| 1 | Limite de FPS nas Opções: 30, 60 ou sem limite; começa em 60 e fica guardado; 60 regular em 75 e 144 Hz | pronto; falta ver em monitor de verdade |
| 2 | Bonecos em 12 quadros por segundo, câmera lisa; golpe, queda, arremesso e carro legíveis | pronto; falta ver carro e capotamento |
| 3 | Não calcular quem está fora da tela; quem volta já aparece na pose certa | pronto |
| 4 | Cor e dono numa passada só, com a mesma imagem | pronto |
| 5 | Bapinho mais simples de longe, sem troca visível; avaliar sombra mais barata para cenário parado | pronto; falta medir no PC do Igor |
| 6 | Ajuste automático para PC fraco: sombra primeiro, com calma, voltando quando sobra folga; sem configuração nova | pronto; falta ver num PC fraco de verdade |
| 7 | Tela inicial antes de tudo, sem travar Começar nem mudar a rodada | pronto; falta medir no PC do Igor |

**Restrições**

- A simulação não muda: mesma rodada em qualquer computador e opção. Os testes de ouro passam sem regravar.
- O visual aprovado (pixel art e telas da V10) fica igual. Compare imagens da mesma cena.
- Nenhum texto com meme, gíria forçada ou piada. Nenhuma tela ou função além do limite de FPS. Nada de ECS nem de Worker.
- Nomes em português, até 220 linhas por arquivo, fronteiras de `testes/arquitetura.test.ts`.
- Mude o mínimo em `src/sim` e registre cada arquivo em `MUDANCAS-V11.md`.
- Uma otimização por vez, medida antes e depois, alternando as versões.
- Não apague nada que não esteja guardado. Não faça ainda a estimativa de requisito mínimo.

## Pronto e testado

- **Passada única** (`src/cena/pixel/`). Contra a v10, mudam de 0 a 0,03% dos pixels em 8 cenas.
- **12 poses, fora da tela e posições guardadas** (`cadencia.ts`, `personagens.ts`, `moveis.ts`, `lote.ts`). A comparação de imagens foi feita com os 12 quadros desligados. Com eles ligados, olhei tiras de golpe, queda e arremesso: o golpe e a queda aparecem no quadro certo e o arremesso é liso.
- **Limite de FPS** (`src/jogo/quadros.ts`, `opcoes.ts`). Contas testadas em `testes/cadencia.test.ts`; janela de Opções fotografada em 1920 e 390 de largura.

- **Tela inicial antes de tudo** (`src/main.ts`, `src/jogo/entrada.ts`, `src/jogo/jogo.ts`). O Início é pintado sem esperar a simulação nem a cena. O bairro é montado depois, em pedaços, e a página responde entre eles. Clique antes da hora fica apertado e é atendido quando a cena está pronta.
- **Bapinho simples** (`src/cena/modelos/simples.ts`). Entra abaixo de 14 pixels do desenho por metro, com cerca de 38% dos triângulos.
- **Sombra guardada** (`src/cena/sombra.ts`). O que está parado é desenhado uma vez numa folha à parte; a cada quadro ela é copiada e só entram gente, móveis e o que anda. Ninguém avisa nada: a classe confere sozinha o que se mexeu, sumiu ou apareceu, inclusive quando o bairro é trocado. A imagem é idêntica à da sombra refeita inteira.
- **Sombra da vila nítida de perto** (`src/cena/luzes.ts`). Em mapa maior que a ladeira, a folha cobre só o que a câmera vê, com a nitidez da ladeira.
- **Ajuste automático** (`src/jogo/folego.ts`). Níveis: sombra de quem se mexe em quadros alternados; folha de sombra pela metade; Bapinho simples também de meia distância. Se nenhum melhora o ritmo, volta tudo ao completo.

Testes com o bairro sorteado e os consertos juntos, em 24/12/2026, na nuvem:

| Teste | Resultado |
|---|---|
| `npm run build` | passa |
| `npm test` | 189 de 189; testes de ouro sem regravar |
| `preservado.ts` | 1886 de 1886 |
| Os doze testes de `npm run navegador` | passam |
| `estabilidade.mjs` | passa: nada acumulou, 47 programas de um teto de 50 |
| `iguais.mjs`, antes e depois de levar o bairro sorteado, 9 cenas da ladeira, do quarteirão, do boteco e do pátio | 0% dos pixels mudaram |
| `fiscal-vila.ts`, sementes 1 a 6 até o fim | mesmo resultado de `mapa-novo/`, ninguém travado; só mudam os números da câmera |

**Câmera na vila:** nas sementes 1 a 6, há briga no quadro em 83% a 92% do tempo (antes, 74% a 83%), mas ela troca mais: de 6,8 a 9,5 vezes por minuto (antes, 3,8 a 5,7). Se parecer agitada, em `src/jogo/camera-automatica.ts` ponha `SOSSEGO` em 3, `apagada` em 5 e `daQueda` em 1. Em 6 bairros isso deu 112 cortes em vez de 132, e 97 segundos vazios em vez de 84; antes do conserto eram 99 e 167.

Testes da v11 antes do bairro sorteado, em 24/12/2026, na nuvem:

| Teste | Resultado |
|---|---|
| `tsc` e `npm run build` | passam |
| `npm test` | 169 de 169; testes de ouro sem regravar |
| `preservado.ts` | 1886 de 1886 |
| Os onze testes de `npm run navegador` | passam |
| `estabilidade.mjs` | passa: nada acumulou, 47 programas de um teto de 50 |
| `iguais.mjs`, ladeira de perto e de meia distância, incêndio, escada, boteco | 0% dos pixels mudaram |
| `iguais.mjs`, de longe (ladeira, quarteirão, pátio, vila) | de 2% a 9% mudaram, de 0,3% a 0,8% bastante: é o Bapinho simples |
| `iguais.mjs`, vila de meia distância e de perto | 16% e 6% mudaram, 1,9% e 0,3% bastante: Bapinho simples na primeira, sombra mais nítida nas duas |

Na comparação lado a lado, a troca de modelo não se nota.

Testes sobre o código com a vila junta, antes das partes acima, em 24/12/2026, na nuvem (Linux, sem placa de vídeo):

| Teste | Resultado |
|---|---|
| `tsc` e `npm run build` | passam |
| `npm test` | 155 de 155 |
| Testes de ouro (versões 3, 4, 5 e 6) | passam sem regravar |
| `iguais.mjs`, o jogo antes e depois de juntar a vila | 0% dos pixels mudaram nas 8 cenas dos outros mapas |
| `preservado.ts` | 1886 de 1886 |
| `estabilidade.mjs` (prova padrão, sozinha) | passa: nada acumulou, 47 programas de um teto de 50. O "Target crashed" de antes não voltou |
| Os oito testes de `npm run navegador` que já existiam, e o novo `navegador-vila` | passam |

`navegador.mjs` falhou duas vezes antes de passar: clicava em Pausar com a barra já escondida. A v10 falhou do mesmo jeito. O teste agora mexe o mouse antes, com `naBarra`.

## Pronto e não testado

- FPS real na tela, em qualquer monitor. Só foi medido o tempo de cada quadro.
- Carro andando e capotamento com os 12 quadros. Por código eles ficam lisos, mas ninguém olhou.
- Processador 2, 4 e 6 vezes mais lento durante a briga.
- Placa sem `EXT_color_buffer_float`.
- FPS da vila com 1000, antes da briga e no auge.
- Se copiar a folha de sombra sai mais barato que refazer, numa placa integrada. A conta de triângulos diz que sim; só a placa confirma.
- O ajuste automático num computador lento de verdade. A lógica foi testada com relógio simulado.

## Números medidos

PC do Igor, 1080p, mediana em milissegundos do quadro completo, com a simulação. **Havia concorrência:** o agente do mapa usava cerca de 2 núcleos. As versões foram alternadas em blocos curtos.

| Cena | v10 | passada única | mais 12 poses e fora da tela |
|---|---|---|---|
| Ladeira, 120, auge da briga | 6,1 | 5,0 | 4,7 |
| Pátio, 1000, geral | 14,8 | 13,9 | 9,5 |
| Pátio, 1000, de perto | 11,3 | 11,9 | 5,7 |

Só a placa no pátio geral: 8,2, depois 5,9, depois 5,5. Dados em `medicoes/v11/dados/`. As duas etapas da tabela foram medidas antes do limite de FPS, que não muda o desenho.

Abertura, da navegação até a placa pintada, 3 vezes, também com concorrência, antes da mudança da tela inicial:

| Processador | v10 | v11 |
|---|---|---|
| normal | 1,5 s | 1,5 s |
| 4 vezes mais lento | 4,7 s | 4,7 s |

Perfil da abertura em velocidade normal: compilar sombreadores e primeiro quadro, cerca de 450 ms; montar o bairro, 220 ms; pintar o Início, 200 ms, dos quais 90 são a foto do Bapinho.

## O que um quadro manda para a placa

Contado com `testes/contar-desenho.mjs`, 60 quadros, 1080p. Não depende da placa. "Refeita" é quantas vezes a sombra do cenário parado foi refeita nos 60 quadros; antes eram 60.

| Cena | triângulos | só da sombra | chamadas | sombra refeita |
|---|---|---|---|---|
| Ladeira, geral | 405 mil → 243 mil | 198 mil → 87 mil | 177 → 152 | 1 |
| Ladeira, meia distância | 437 mil → 371 mil | 222 mil → 156 mil | 135 → 110 | 1 |
| Ladeira, de perto | 307 mil → 242 mil | 165 mil → 99 mil | 106 → 82 | 1 |
| Vila com 1000, geral | 2054 mil → 1046 mil | 999 mil → 413 mil | 429 → 359 | 1 |
| Vila, meia distância | 895 mil → 686 mil | 504 mil → 294 mil | 220 → 149 | 1 |
| Vila, de perto | 471 mil → 251 mil | 334 mil → 114 mil | 172 → 85 | 1 |
| Pátio com 1000, geral | 2259 mil → 1401 mil | 1102 mil → 665 mil | 44 → 43 | 0 |

Numa rodada de um minuto com a câmera automática, em 3600 quadros, a sombra do cenário é refeita 64 vezes na ladeira e 178 na vila.

## O que falta

1. **Medir no PC do Igor**, com os comandos abaixo, e olhar carro e capotamento com os 12 quadros.
2. **GAME_DESIGN**, se algo da v11 merecer entrar.

Para medir o antes e o depois, um comando só, em `boteco/`: `npm run comparar-versoes`. Ele mede abertura, tempo do quadro, tempo da placa e FPS da V10, da primeira V11 e da atual, diz quantas vezes melhorou e guarda tudo em `medicoes/v11/`. As opções estão no começo de `testes/medir-tudo.mjs`.

**Ele tira as versões antigas do histórico do git, dos commits `4e68c59` e `3acc854`. A junção com a `main` não pode usar squash**, senão eles somem.

Dois detalhes que ele não mede:

- Sombra guardada contra refeita: `node testes/medir-v11.mjs refeita=../Ladeira-v11.html guardada=../Ladeira-v11.html --cenas=ladeira,vila,vila-perto`
- Quanto cada nível alivia: `node testes/medir-v11.mjs nivel0=../Ladeira-v11.html nivel1=../Ladeira-v11.html nivel2=../Ladeira-v11.html nivel3=../Ladeira-v11.html --cenas=vila,vila-perto`

## Só dá para medir no PC do Igor

A nuvem não tem placa de vídeo. Lá não valem: tempo da placa, FPS real, regularidade em 75 Hz, custo de sombra e de sombreador, e tempo de compilar sombreadores. Valem: `tsc`, `npm test`, `preservado.ts` e contas da simulação. Os testes de navegador também abrem na nuvem, com o Chromium do Playwright, a uns 6 quadros por segundo: servem para ver se funciona, nunca para medir.

## Problemas conhecidos

- **Conferir no PC do Igor:** na nuvem, com a máquina ocupada, a tela inicial apareceu bem antes, mas o tempo até a rodada estar na tela não melhorou: cerca de 1,2 vez o da V10. Dados em `medicoes/v11/comparacao-20261224-2318.txt`.
- Na vila, ao afastar ou aproximar a câmera, a folha de sombra muda de tamanho e a borda das sombras fica um pouco mais ou menos definida.
- `src/cena/pixel/pixel.ts:39`: a folha do dono usa `FloatType` e não há alternativa para placa sem suporte.
- `testes/medir-v11.mjs`, função `abrir`: as páginas podem começar em instantes um pouco diferentes e o script avisa "RODADA DIFERENTE". Não é a simulação: use um instante fixo por cena.
- `testes/inicio.mjs`: nas versões até a de 24/12/2026 "pronto" sai antes de "placa", porque o jogo montava tudo antes de pintar.

## Decisões e por quê

- **60 num monitor de 75 Hz mostra 75.** Pular um quadro em cada cinco engasga. Só há divisões inteiras: 144 vira 72, 165 vira 55, 120 e 240 viram 60; 30 em 75 Hz vira 37,5.
- **Cada Bapinho troca de pose no seu próprio tempo**, para a multidão não piscar junta e o trabalho se espalhar.
- **Ficam lisos:** quem voa, é carregado ou carrega, está em carro, rodas ou escada, e o bombeiro. Carros, objetos e efeitos também.
- **Nunca usar `flat` nos sombreadores:** no Windows deixou tudo cerca de 55% mais lento.
- **O ajuste automático não confia só no ritmo medido do monitor.** Num PC travado em 30 todos os intervalos dobram e o monitor pareceria ser de 30 Hz. `cadencia.alvo` usa a melhor medida recente e nunca menos de 60 Hz.
- **O anel de seleção segue o corpo desenhado**, não a posição da simulação.

## Comandos

Em `boteco/`, depois de `npm ci`:

- `npm run build`: confere tipos e gera `../Ladeira-v11.html`.
- `npm test`: cerca de 9 minutos com o PC ocupado.
- `node testes/preservado.ts`: versões antigas intactas.
- `node testes/navegador-vila.mjs`: a vila no navegador.
- `node testes/navegador-v10.mjs`, e as outras `navegador*.mjs`: no máximo duas juntas; repita sozinha a que falhar.
- `node testes/iguais.mjs antes.html depois.html`: compara imagens.
- `node testes/medir-v11.mjs antes=a.html depois=b.html --lento=1,4`: compara tempos; `--real` mede FPS.
- `node testes/inicio.mjs v10=a.html v11=b.html`: abertura. `node testes/perfil-inicio.mjs arquivo.html`: onde o tempo dela vai.
- `node testes/contar-desenho.mjs antes=a.html depois=b.html`: triângulos, chamadas e quantas vezes a sombra é refeita. Vale sem placa.
- `node testes/navegador-inicio.mjs` e `navegador-sombra.mjs`: a abertura e a sombra guardada.
- `node testes/tira-briga.mjs arquivo.html 124 50 24 golpe`: quadros seguidos. Também `caiu` e `jogou`.
