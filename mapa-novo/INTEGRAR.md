# Como levar a Vila São Jorge para a versão nova

Mapa `vila`, 1000 moradores, abre em `#mapa=vila&rodada=1`. Tudo aqui é comparado com `arquivo/v9-fontes`. O fim de linha é o mesmo de lá (LF).

## O caminho curto
Ensaiado sobre `arquivo/v10-fontes` em 24/12/2026: o diff se aplica sem conflito e o `tsc` passa. Um ensaio de minutos antes também empacotou e abriu.

1. Aplique `integrar-v10.diff` na pasta das fontes da V10, onde ficam `src/` e `testes/`. Ele já traz os arquivos novos. Dentro de um repositório: `git apply --directory=<pasta das fontes> mapa-novo/integrar-v10.diff`, rodado da raiz do repositório.
2. Rode `tsc`, os testes de ouro e `testes/vila.test.ts`.

Sem o diff: copie os arquivos novos e refaça os trechos da lista abaixo.

Só um arquivo mudou dos dois lados: `src/jogo/camera-automatica.ts`. O diff já junta as duas mudanças (a linha do `this.fim` da V10 fica antes da linha do `this.modo` da vila).
`sim/fisica/vizinhanca.ts` e `sim/regras/acidentes.ts` já são iguais aos da V10. `ui/lugares.ts` não existe mais na V10: ignore.

## Arquivos novos
| Pasta | O que é |
|---|---|
| `src/sim/receitas/` | `tipos`, `obreiro` (põe paredes, portas, móveis), `conferir` (a obra se confere), `comida`, `servicos`, `lazer`, `bar`, `nomes` (nomes, placas e cores), `receitas` (`fazer(pedido)`) |
| `src/sim/vila/` | `terreno`, `lotes` (onde fica cada lugar e com que semente), `lugares`, `regioes`, `moveis`, `espalhar` (rodinhas de conversa e refúgios), `moradores` (1000 nomes), `vila` (junta tudo) |
| `src/sim/celulas.ts` | Índice por quadradinhos, para não varrer listas inteiras |
| `src/sim/busca.ts` | Busca de caminho para mapa grande |
| `src/sim/assinatura.ts` | A conta da assinatura, tirada de `mundo.ts` sem mudar |
| `src/cena/receitas/` | Desenho dos lugares: `comum`, `predio`, `comida`, `servicos`, `lazer`, `marcas` |
| `src/cena/vila/` | Desenho do bairro: `terreno`, `objetos`, `vila` |
| `testes/` | `vila.test.ts`, `receitas.test.ts`, `foto-vila.mjs`, `mostruario.mjs`, `navegador/mostruario.{html,ts}` |
| `testes/apoio/` | `auditoria-vila`, `medir-vila`, `rodadas-vila`, `camera-vila`, `transito-vila`, `receitas-prova`, `pedido` |

Ficam só aqui, não leve: `PROGRESSO.md`, `INTEGRAR.md`, `ver-o-mapa.html`, `Mapa-novo.html`, `integrar-v10.diff` e a mudança de `empacotar.mjs` (grava dentro desta pasta).

## Trechos alterados em arquivos que já existiam

### Registrar o mapa
- `src/jogo/partida.ts`: `'vila'` em `Mapa`, `BAIRROS` e `LOTACAO` (até 1000, padrão 1000); `rodadaPadrao` usa `DA_VILA`.
- `src/jogo/endereco.ts`: `'vila'` em `MAPAS` e `temRotas`; `base(mapa)` e o segundo parâmetro de `mudados`, porque os ajustes da vila partem dos dela.
- `src/cena/palco.ts`: `criarVila` na lista de cenários.
- `src/sim/planta.ts`: `'vila'` em `nome`; campos opcionais `vias`, `assenta` e `insiste`.
- `src/sim/perfis.ts`: `DA_VILA`, igual à Ladeira com contágio 1,25.
- `src/ui/lugares.ts`: nome do lugar (sem efeito na V10).

### Só valem na vila
- `src/sim/bairro/tipos.ts`, `construir.ts`, `povoar.ts`: `ruas`, `vias`, `moradores`, `insiste`, `assenta`. `trechos` e `vidracas` viraram `export`.
- `src/sim/regras/incidentes.ts`: `recomecar`. Se a briga morrer com menos de 300 envolvidos, nasce outra desavença no bar, até 3 vezes.
- `src/sim/rota.ts`: usa `busca.ts` quando a grade é grande; `b.ruas` no peso do asfalto.
- `src/sim/ambiente/faixa.ts`: `viasDe`, `viaDe(m, carro)` e `mesmaVia`. Com uma avenida, tudo igual a antes.
- `src/sim/ambiente/carro.ts` e `desastre.ts`, `src/sim/volante/{lugares,inicio,conducao,embarque,saida}.ts`, `src/sim/fogo/bombeiros.ts`: perguntam a avenida do carro em vez de supor uma só.
- `src/sim/fisica/objetos.ts`: `assenta`, para móvel empurrado numa rampa não afundar.
- `src/sim/fogo/chama.ts`: móveis de madeira das receitas também queimam.
- `src/jogo/camera-automatica.ts` e `queda.ts`: acima de 400 pessoas a câmera fica mais tempo em cada cena, prefere a briga vizinha e só larga a cena por uma queda perto dela.

### Só aceleram, com o mesmo resultado
- `src/sim/mundo.ts`: vidros por `Celulas` (`vidrosEm`), `assinar`.
- `src/sim/relevo.ts`, `src/sim/ambiente/vidros.ts`, `src/sim/fisica/{fixos,locomocao,pessoas}.ts`, e as buscas de `construir.ts`.
- `src/sim/fisica/vizinhanca.ts` e `src/sim/regras/acidentes.ts`: iguais aos da V10.

### Só viraram `export` ou ganharam um parâmetro
- `src/cena/ladeira/paredes.ts` (`arrimo`, `casario`), `src/cena/ladeira/terreno.ts` (`bloco`, `piso`), `src/cena/malha.ts` (`giro` em `em`).

## Para quem integra
- `src/jogo/jogo.ts` da V10 aproxima a câmera das mesas só na Ladeira ao abrir. Na vila a placa fica na frente do bairro inteiro. Se quiser o bar em primeiro plano, some o caso da vila ali.
- Pular para um instante distante refaz a rodada: com 1000 leva bem mais tempo que na Ladeira.
- Bairro sorteado no futuro: só `src/sim/vila/lotes.ts` e `terreno.ts` são fixos. As receitas não sabem em que bairro estão.
