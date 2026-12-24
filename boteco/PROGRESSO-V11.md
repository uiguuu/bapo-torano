# Progresso da v11: desempenho

Começado no PC do Igor e continuado na nuvem em 24/12/2026, para quem vai continuar sem ter visto nada disto. A Vila São Jorge, com 1000 moradores, já está neste código.

O jogo atual é `../Ladeira-v11.html`, gerado deste código. A v10 está em `../arquivo/v10-fontes` e `../arquivo/versoes-antigas/Ladeira-v10.html`.

## O pedido

**Meta:** 1000 Bapinhos a 60 FPS, também em PCs mais fracos que o do Igor (Ryzen 5 5600G, vídeo integrado), com folga para o OBS.

| # | Item aprovado | Situação |
|---|---|---|
| 1 | Limite de FPS nas Opções: 30, 60 ou sem limite; começa em 60 e fica guardado; 60 regular em 75 e 144 Hz | pronto; falta ver em monitor de verdade |
| 2 | Bonecos em 12 quadros por segundo, câmera lisa; golpe, queda, arremesso e carro legíveis | pronto; falta ver carro e capotamento |
| 3 | Não calcular quem está fora da tela; quem volta já aparece na pose certa | pronto |
| 4 | Cor e dono numa passada só, com a mesma imagem | pronto |
| 5 | Bapinho mais simples de longe, sem troca visível; avaliar sombra mais barata para cenário parado | não começado |
| 6 | Ajuste automático para PC fraco: sombra primeiro, com calma, voltando quando sobra folga; sem configuração nova | não começado |
| 7 | Tela inicial antes de tudo, sem travar Começar nem mudar a rodada | só rascunho, fora do código |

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

Testes sobre o código com a vila junta, em 24/12/2026, na nuvem (Linux, sem placa de vídeo):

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

## Números medidos

PC do Igor, 1080p, mediana em milissegundos do quadro completo, com a simulação. **Havia concorrência:** o agente do mapa usava cerca de 2 núcleos. As versões foram alternadas em blocos curtos.

| Cena | v10 | passada única | mais 12 poses e fora da tela |
|---|---|---|---|
| Ladeira, 120, auge da briga | 6,1 | 5,0 | 4,7 |
| Pátio, 1000, geral | 14,8 | 13,9 | 9,5 |
| Pátio, 1000, de perto | 11,3 | 11,9 | 5,7 |

Só a placa no pátio geral: 8,2, depois 5,9, depois 5,5. Dados em `medicoes/v11/dados/`. As duas etapas da tabela foram medidas antes do limite de FPS, que não muda o desenho.

Abertura, da navegação até a placa pintada, 3 vezes, também com concorrência. A v11 ainda não melhora isto:

| Processador | v10 | v11 |
|---|---|---|
| normal | 1,5 s | 1,5 s |
| 4 vezes mais lento | 4,7 s | 4,7 s |

Perfil da abertura em velocidade normal: compilar sombreadores e primeiro quadro, cerca de 450 ms; montar o bairro, 220 ms; pintar o Início, 200 ms, dos quais 90 são a foto do Bapinho.

## O que falta, em ordem

1. ~~Juntar o mapa.~~ Feito. A vila abre em `#mapa=vila&rodada=1`; a ladeira continua sendo o mapa padrão.
2. **Tela inicial (item 7).** Rascunho em `medicoes/v11/inicio-rascunho.patch`, nunca compilado nem rodado; só conferi que se aplica sobre este código. Ele divide a pintura do Início, a montagem da ladeira e a compilação dos sombreadores. Falta ligar tudo em `src/jogo/jogo.ts`: tornar `iniciarJogo` assíncrona, pintar o Início, dar uma folga, criar o `Palco`, pôr a foto, criar o mundo, montar em fatias, compilar e só então publicar `window.boteco` e liberar Começar. Aplicar com `git apply --directory=boteco/src -p1 boteco/medicoes/v11/inicio-rascunho.patch`, rodado da raiz.
3. **Bapinho simples de longe e sombra (item 5).** São cerca de 750 triângulos por pessoa. Ideia: cabeça e membros com menos lados quando um metro ocupa poucos pixels do desenho, com as mesmas peças e poses. Sombra: guardar a do cenário parado ou refazê-la menos vezes.
4. **Ajuste automático (item 6).** Ideia: comparar o ritmo com `cadencia.alvo`; descer um nível após uns 4 s abaixo de 92%; tentar voltar após uns 20 s, esperando mais a cada tentativa frustrada. Níveis: sombra menor, sombra em quadros alternados, modelo simples mais cedo.
5. **Medição final e FPS real**, depois README e GAME_DESIGN. No README só troquei o nome do HTML e a pasta das fotos; o GAME_DESIGN não mudou.

## Só dá para medir no PC do Igor

A nuvem não tem placa de vídeo. Lá não valem: tempo da placa, FPS real, regularidade em 75 Hz, custo de sombra e de sombreador, e tempo de compilar sombreadores. Valem: `tsc`, `npm test`, `preservado.ts` e contas da simulação. Os testes de navegador também abrem na nuvem, com o Chromium do Playwright, a uns 6 quadros por segundo: servem para ver se funciona, nunca para medir.

## Problemas conhecidos

- A sombra da vila é mais borrada que a da ladeira: `src/cena/luzes.ts` usa o mesmo mapa de sombra, de 2048, para um bairro bem maior. Só aparece de perto.
- `src/cena/pixel/pixel.ts:39`: a folha do dono usa `FloatType` e não há alternativa para placa sem suporte.
- `testes/medir-v11.mjs`, função `abrir`: as páginas podem começar em instantes um pouco diferentes e o script avisa "RODADA DIFERENTE". Não é a simulação: use um instante fixo por cena.
- `src/jogo/quadros.ts:35`, `Qualidade`: a redução de resolução antiga não age no pixel art e usa 42 FPS fixos. Quem fizer o item 6 deve levar em conta o limite de 30.
- `testes/inicio.mjs`: "pronto" sai antes de "placa" nas versões atuais, porque o jogo monta tudo antes de pintar.

## Decisões e por quê

- **60 num monitor de 75 Hz mostra 75.** Pular um quadro em cada cinco engasga. Só há divisões inteiras: 144 vira 72, 165 vira 55, 120 e 240 viram 60; 30 em 75 Hz vira 37,5.
- **Cada Bapinho troca de pose no seu próprio tempo**, para a multidão não piscar junta e o trabalho se espalhar.
- **Ficam lisos:** quem voa, é carregado ou carrega, está em carro, rodas ou escada, e o bombeiro. Carros, objetos e efeitos também.
- **Nunca usar `flat` nos sombreadores:** no Windows deixou tudo cerca de 55% mais lento.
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
- `node testes/tira-briga.mjs arquivo.html 124 50 24 golpe`: quadros seguidos. Também `caiu` e `jogou`.
