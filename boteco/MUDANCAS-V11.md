# O que mudou na v11, arquivo por arquivo

Serve para juntar a v11 com o que está em `mapa-novo/`. **Nenhum arquivo de `src/sim` foi tocado.**

## Atenção ao juntar com `mapa-novo/`

- `marcarDono` saiu de `src/cena/pixel/pixel.ts` e foi para `src/cena/pixel/dono.ts`. Quem importar do lugar antigo precisa trocar o endereço.
- `marcarDono` só vale para malhas. Todo material opaco é preparado sozinho, por `Pixel.preparar`. Um material com `onBeforeCompile` próprio precisa ser conferido.
- `Lote` compara cada cópia com a anterior e só envia à placa o que mudou. Quem escrevia direto em `malha.instanceMatrix` deve usar `por` ou `copiar`.
- Não usar `flat` nos sombreadores: no Windows isso deixou o jogo inteiro cerca de 55% mais lento.

O pedido original, a situação de cada item e o que falta estão em `PROGRESSO-V11.md`.

`integrar-v10.diff`, de `mapa-novo/`, foi ensaiado sobre a v10. Dos arquivos que já existiam, os dois só mexem em comum em `src/cena/palco.ts`. O diff contra a v11 não foi ensaiado.

## Arquivos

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
| `src/ui/opcoes.ts`, `index.html`, `src/ui/estilo.css` | escolha 30, 60 ou sem limite | idem |
| `empacotar.mjs`, `package.json`, `package-lock.json` | nome da versão | gera `Ladeira-v11.html` |

## Testes

| Arquivo | O que mudou |
|---|---|
| `testes/preservado.ts` | confere também a v10 guardada |
| `testes/navegador-v10.mjs` | a lista de Opções esperada inclui o limite de FPS |
| `testes/navegador.mjs` | mexe o mouse antes de clicar em Pausar e Outra rodada, porque a barra some sozinha. A v10 falhava no mesmo ponto |
| `testes/navegador/abrir.mjs`, outras `navegador*.mjs`, `fotos-*.mjs`, `desempenho-briga.mjs` | abrem `Ladeira-v11.html` e guardam fotos em pastas da v11 |
| `testes/briga-v6.test.ts` | as preferências esperadas incluem `fps`, e o limite guardado é conferido |
| `testes/cadencia.test.ts` | novo: o limite de FPS |
| `testes/medir-v11.mjs`, `iguais.mjs`, `perfil.mjs`, `tira-briga.mjs`, `foto-opcoes.mjs`, `inicio.mjs`, `perfil-inicio.mjs` | novos: medir e comparar imagens |
