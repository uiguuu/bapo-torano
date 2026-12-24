# O que mudou na v11, arquivo por arquivo

A v11 tem duas partes: o desenho mais leve e a Vila São Jorge, que já está junta. O desenho mais leve não tocou em `src/sim`.

O pedido original, a situação de cada item e o que falta estão em `PROGRESSO-V11.md`.

## A Vila São Jorge

Entrou em 24/12/2026, em duas vezes: primeiro o mapa (`integrar-v10.diff`), depois o bairro sorteado e os consertos (`juntar-v11.diff`). A lista completa dos trechos está em `../mapa-novo/INTEGRAR.md`. Não falta levar nada de `mapa-novo/`.

- **Outros mapas:** iguais. Os testes de ouro passaram sem regravar.
- **Conferido contra os avisos abaixo:** o desenho da vila não usa `marcarDono`, `onBeforeCompile`, `instanceMatrix` nem `flat`. São malhas paradas, que contam como cenário, então nada precisou mudar.
- **Mudou além do diff:** o recado da lista de nomes dizia sempre "152 por rodada". Agora diz quantos cabem no mapa aberto (`src/ui/turma.ts`, `src/jogo/jogo.ts`).

### Consertado ao juntar o bairro sorteado com o desenho mais leve

| Arquivo | O que mudou | Por quê |
|---|---|---|
| `src/cena/vila/vila.ts`, `quarteirao/paredes.ts`, `cenario.ts`, `palco.ts` | os materiais de vidro passam de um bairro para o outro | cada "Outra rodada" preparava 2 sombreadores de novo |
| `src/cena/palco.ts` | `aquecer` desenha os 15 lugares um por um | iam todos num bloco só, e a página ficava sem responder |
| `src/jogo/partida.ts`, `jogo.ts` | `plantar` sorteia o bairro antes de criar as pessoas, e a página responde entre os dois | idem |
| `src/jogo/jogo.ts` | endereço com `t=` e sem número de rodada não sorteia de novo | o bairro era montado duas vezes |
| `src/jogo/cronica.ts` | cabem 100 mil acontecimentos, antes 30 mil | a rodada 6 tem 32 mil; ao voltar no tempo sumiriam as últimas marcas do chão |
| `src/cena/quarteirao/carro.ts` | esquece a batida ao voltar no tempo | o carro podia dar um pulo da rodada anterior |
| `src/ui/estilo.css` | em Achar, a lista rola e o campo fica parado | com nomes compridos o campo saía da janela |
| `src/jogo/camera-automatica.ts` | acima de 400 pessoas, sai da cena 2 s depois que ela acaba, e só vai atrás de uma queda a até 16 m | ficava até 11 s numa rua vazia, ou atravessava o bairro e chegava com a queda acabada |

Em 10 bairros, nos 3 primeiros minutos, os segundos de briga sem nada no quadro caíram de 264 para 141, e os cortes foram de 156 para 204.

## Avisos do desenho mais leve

- `marcarDono` mora em `src/cena/pixel/dono.ts`.
- `marcarDono` só vale para malhas. Todo material opaco é preparado sozinho, por `Pixel.preparar`. Um material com `onBeforeCompile` próprio precisa ser conferido.
- `Lote` compara cada cópia com a anterior e só envia à placa o que mudou. Quem escrevia direto em `malha.instanceMatrix` deve usar `por` ou `copiar`.
- Nada no cenário precisa avisar que mudou de lugar: `Sombra` compara a posição de cada malha que faz sombra. Mas trocar a **forma** de uma malha parada sem movê-la não é percebido; troque a malha ou mude `visible`.
- Em mapa grande, novo cenário deve ser um gerador (`montarVila`), para a abertura montá-lo em pedaços.
- Não usar `flat` nos sombreadores: no Windows isso deixou o jogo inteiro cerca de 55% mais lento.

## Arquivos do desenho mais leve

| Arquivo | O que mudou | Por quê |
|---|---|---|
| `src/cena/pixel/dono.ts` | novo | cada material escreve a cor e o dono do pixel juntos |
| `src/cena/pixel/pixel.ts` | uma passada em vez de duas | desenhar cada coisa menos vezes |
| `src/cena/pixel/sombreadores.ts` | lê dono e profundidade de uma textura só | idem |
| `src/cena/lote.ts` | só envia o que mudou | menos trabalho por quadro |
| `src/cena/cadencia.ts` | novo | 12 poses por segundo e quem fica liso |
| `src/cena/personagens.ts` | pose guardada, e nenhuma conta para quem está fora da tela | idem |
| `src/cena/moveis.ts` | posição guardada, e nada para o que está fora da tela | idem |
| `src/cena/palco.ts` | liga os 12 quadros | idem |
| `src/cena/efeitos/efeitos.ts`, `marcas.ts` | o anel de seleção segue o corpo desenhado | sem isso ele andaria na frente do Bapinho |
| `src/cena/explosao/nuvem.ts`, `src/cena/explosao/pedacos.ts`, `src/cena/quarteirao/carro.ts` | só o endereço do `import` | `marcarDono` mudou de arquivo |
| `src/jogo/quadros.ts` | classe `Cadencia` | limite de FPS regular em qualquer monitor |
| `src/jogo/preferencias.ts` | guarda o limite | começa em 60 |
| `src/jogo/jogo.ts` | o laço respeita o limite | idem |
| `src/main.ts` | pinta a tela inicial e só depois carrega simulação e cena | o Início aparece logo |
| `src/jogo/entrada.ts` | novo | a tela inicial sozinha: pintura, tamanho da janela, clique adiantado |
| `src/jogo/jogo.ts` | monta o jogo em pedaços, por trás da tela inicial | a página responde enquanto o bairro é montado |
| `src/cena/cenario.ts`, `ladeira/ladeira.ts`, `vila/vila.ts` | montagem dividida | idem |
| `src/cena/palco.ts`, `pixel/pixel.ts` | `adiantar`, `aquecer`, `ensaiar`: preparam a placa aos poucos | o primeiro quadro não trava |
| `src/ui/telas/abertura.ts`, `src/ui/turma.ts`, `src/ui/estilo.css` | a foto do Bapinho entra depois; nome digitado cedo é mantido; botão fica apertado | idem |
| `src/cena/modelos/simples.ts` | novo | o Bapinho de longe |
| `src/cena/modelos/catalogo.ts`, `facetado.ts`, `modelo.ts`, `src/cena/personagens.ts` | dois conjuntos de peças, um de cada vez | idem |
| `src/cena/sombra.ts` | novo | a sombra do que está parado fica guardada |
| `src/cena/luzes.ts` | em mapa grande a sombra acompanha a câmera | nítida de perto na vila |
| `src/jogo/folego.ts` | novo | decide sozinho quando aliviar o desenho |
| `src/jogo/quadros.ts` | `alvo` não se engana com PC lento; saíram `Ritmo` e `Qualidade` | a redução de resolução antiga não agia no pixel art |
| `src/ui/opcoes.ts`, `index.html`, `src/ui/estilo.css` | escolha 30, 60 ou sem limite | idem |
| `empacotar.mjs`, `package.json`, `package-lock.json` | nome da versão | gera `Ladeira-v11.html` |

## Testes

| Arquivo | O que mudou |
|---|---|
| `testes/preservado.ts` | confere também a v10 guardada |
| `testes/navegador-v10.mjs` | a lista de Opções esperada inclui o limite de FPS |
| `testes/navegador.mjs` | mexe o mouse antes de clicar em Pausar e Outra rodada, porque a barra some sozinha. A v10 falhava no mesmo ponto |
| `testes/navegador/abrir.mjs`, outras `navegador*.mjs`, `fotos-*.mjs`, `desempenho-briga.mjs` | abrem `Ladeira-v11.html` e guardam fotos em pastas da v11 |
| `testes/navegador/abrir.mjs` | em Linux abre o Chromium do Playwright, sem placa: esperas três vezes maiores, uma parte por vez, e um aviso do próprio Chromium sobre leitura lenta da imagem não conta como erro. No Windows continua o Edge, com os mesmos tempos |
| `testes/navegador*.mjs` | usam as esperas e a ordem de `abrir.mjs`; `navegador-v7.mjs` e `navegador-v10.mjs` mexem o mouse antes de clicar na barra |
| `testes/navegador-vila.mjs` | novo: a vila no navegador, igual à simulação sem tela |
| `testes/briga-v6.test.ts` | as preferências esperadas incluem `fps`, e o limite guardado é conferido |
| `testes/navegador-bairros.mjs` | novo: abertura no bairro certo, trocas em sequência iguais a abrir direto, nada acumulado, volta no tempo |
| `testes/camera.test.ts`, `testes/jogo.test.ts` | a câmera não fica presa no vazio; a crônica guarda uma rodada comprida |
| `testes/cadencia.test.ts` | novo: o limite de FPS |
| `testes/folego.test.ts` | novo: o ajuste automático com monitor e placa simulados |
| `testes/desenho.test.ts` | novo: o Bapinho simples contra o inteiro, e a folha de sombra que acompanha a câmera |
| `testes/navegador-inicio.mjs`, `navegador-sombra.mjs` | novos: a ordem da abertura e o clique adiantado; sombra guardada igual à refeita |
| `testes/arquitetura.test.ts` | confere também que a tela inicial não importa simulação nem cena |
| `testes/contar-desenho.mjs` | novo: triângulos e chamadas por quadro |
| `testes/medir-v11.mjs`, `iguais.mjs`, `perfil.mjs`, `tira-briga.mjs`, `foto-opcoes.mjs`, `inicio.mjs`, `perfil-inicio.mjs` | novos: medir e comparar imagens |
