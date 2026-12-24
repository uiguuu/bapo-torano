# Como levar a Vila São Jorge para a versão nova

Mapa `vila`, 1000 moradores, abre em `#mapa=vila&rodada=1`. Tudo aqui é comparado com `arquivo/v9-fontes`. O fim de linha é o mesmo de lá (LF).

## O que já foi e o que falta
**Tudo já foi levado para `boteco/`, em 24/12/2026. Não aplique nenhum dos dois diffs de novo.** O mapa entrou com `integrar-v10.diff` (commit `95ad6de`); o bairro sorteado e os consertos, com `juntar-v11.diff` (commit `fede395`). Daqui em diante, mude só `boteco/`: ele já tem consertos que esta pasta não tem, listados em `boteco/MUDANCAS-V11.md`.

O resto deste arquivo é o registro de como foi feito. O segundo diff entrou assim, da raiz do repositório:

```
git apply --directory=boteco mapa-novo/juntar-v11.diff
```

Ensaiado em 24/12/2026 numa cópia: aplica sem conflito e o `tsc` passa; passam também ouro da versão 6, vila, bairros, consertos, desenho e arquitetura; empacota e abre no Chromium sem erro. Trocar do bairro 1 para o 3 dá a mesma imagem que abrir direto no 3. Não ensaiei a suíte inteira nem os testes de navegador de `boteco/`.

Se `boteco/` mudar antes e o diff não entrar, use `git apply --3way`. Três arquivos de cena foram refeitos à mão, porque a V11 agora monta a Vila em pedaços:
- `src/cena/cenario.ts`: `trocar`, opcional, em `Cenario`. `Montagem` e `deUmaVez` ficam.
- `src/cena/palco.ts`: uma linha no começo de `montar`, que usa `trocar` quando o mapa é o mesmo.
- `src/cena/vila/vila.ts`: `montarLugares`, em pedaços, separa o que muda por rodada; `montarVila` a chama com `yield*`.

`testes/desenho.test.ts` usava `VILA`, que não existe mais: agora é `vilaDe(1)`.

Depois: `tsc`, `npm test`, `npm run build` e o teste de navegador da Vila. O resultado das rodadas da Vila muda; o dos outros mapas, não.

### A lista exata do que foi levado por último
**Arquivos novos**
- `src/sim/vila/sorteio.ts`, `dentro.ts`, `fora.ts`; `src/sim/receitas/chao.ts`; `src/sim/fisica/resgate.ts`.
- `testes/bairros.test.ts`, `resgate.test.ts`, `degrau.test.ts`, `passagem.test.ts`, `freio.test.ts`, `trocas.test.ts`; `testes/apoio/fiscal-vila.ts`.

**Só da Vila, mudaram**
- `src/sim/vila/`: `espalhar`, `lotes`, `lugares`, `moveis`, `regioes`, `vila`.
- `src/sim/receitas/`: `conferir`, `receitas`. `src/cena/vila/vila.ts`.
- `testes/vila.test.ts`, `testes/desenho.test.ts`; `testes/apoio/`: `auditoria-vila`, `rodadas-vila`, `transito-vila`.

**Usados por todos os mapas** (o que muda comportamento só vale na Vila)

| Arquivo | O que muda |
|---|---|
| `src/jogo/partida.ts` | o bairro sai da semente da rodada |
| `src/cena/palco.ts`, `src/cena/cenario.ts` | trocar de bairro sem refazer a cena inteira (`trocar`) |
| `src/jogo/camera-automatica.ts` | `PERTINHO`, `NA_MULTIDAO` e `daQueda`: câmera mais calma acima de 400 pessoas |
| `src/sim/mundo.ts` | `subirDegraus` no fim do passo |
| `src/sim/fisica/objetos.ts` | `subirDegraus`; socorro de `resgate.ts` para o móvel que voa há mais de 3 s |
| `src/sim/ambiente/faixa.ts` | `passarRente`, e empurrar devagar o corpo que fecha a rua |
| `src/sim/bairro/construir.ts` | `encostos` conta a vidraça como parede e sempre deixa um lado aberto |
| `src/sim/rodas/movimento.ts` | o freio da cadeira de rodas volta a soltar depois de um empurrão fraco |
| `src/sim/regras/briga.ts`, `src/sim/porrada/caca.ts` | `outraCorrida`: trocar de alvo correndo não dá tempo novo |
| `src/sim/regras/incidentes.ts`, `src/sim/regras/motivos.ts` | recomeço mais rápido e mais firme quando a primeira briga morre |

O resto deste arquivo descreve a Vila inteira, já contando o que está em `boteco/`.

## Arquivos novos
| Pasta | O que é |
|---|---|
| `src/sim/receitas/` | `tipos`, `obreiro` (põe paredes, portas, móveis), `conferir` (a obra se confere), `chao` (por onde se anda nela), `comida`, `servicos`, `lazer`, `bar`, `nomes` (nomes, placas e cores), `receitas` (`fazer(pedido)`) |
| `src/sim/vila/` | `terreno`, `lotes` (onde ficam), `sorteio` (que lugar abre em cada lote), `lugares`, `regioes`, `moveis` (o que é da rua), `espalhar` (rodinhas de conversa e refúgios), `fora` e `dentro` (os pontos da rua e os de cada lugar), `moradores` (1000 nomes), `vila` (`vilaDe(semente)`, junta tudo) |
| `src/sim/celulas.ts` | Índice por quadradinhos, para não varrer listas inteiras |
| `src/sim/busca.ts` | Busca de caminho para mapa grande |
| `src/sim/assinatura.ts` | A conta da assinatura, tirada de `mundo.ts` sem mudar |
| `src/cena/receitas/` | Desenho dos lugares: `comum`, `predio`, `comida`, `servicos`, `lazer`, `marcas` |
| `src/cena/vila/` | Desenho do bairro: `terreno`, `objetos`, `vila` |
| `src/sim/fisica/resgate.ts` | Tira do ar o móvel que ficou preso quicando num vão |
| `testes/` | `vila.test.ts`, `bairros.test.ts`, `resgate.test.ts`, `degrau.test.ts`, `passagem.test.ts`, `freio.test.ts`, `trocas.test.ts`, `receitas.test.ts`, `foto-vila.mjs`, `mostruario.mjs`, `navegador/mostruario.{html,ts}` |
| `testes/apoio/` | `auditoria-vila`, `medir-vila`, `rodadas-vila`, `fiscal-vila`, `camera-vila`, `transito-vila`, `receitas-prova`, `pedido` |

Ficam só aqui, não leve: `PROGRESSO.md`, `INTEGRAR.md`, `ver-o-mapa.html`, `Mapa-novo.html`, `integrar-v10.diff`, `juntar-v11.diff` e a mudança de `empacotar.mjs` (grava dentro desta pasta).

## Trechos alterados em arquivos que já existiam

### Registrar o mapa
- `src/jogo/partida.ts`: `BAIRROS` virou função da semente; `'vila'` em `Mapa`, `BAIRROS` e `LOTACAO` (até 1000, padrão 1000); `rodadaPadrao` usa `DA_VILA`.
- `src/jogo/endereco.ts`: `'vila'` em `MAPAS` e `temRotas`; `base(mapa)` e o segundo parâmetro de `mudados`, porque os ajustes da vila partem dos dela.
- `src/cena/palco.ts`: `criarVila` na lista de cenários; ao trocar de planta no mesmo mapa, usa `trocar` do cenário, se ele tiver.
- `src/cena/cenario.ts`: `trocar`, opcional, em `Cenario`.
- `src/sim/planta.ts`: `'vila'` em `nome`; campos opcionais `vias`, `assenta` e `insiste`.
- `src/sim/perfis.ts`: `DA_VILA`, igual à Ladeira com contágio 1,25.
- `src/ui/lugares.ts`: nome do lugar (sem efeito na V10).

### Só valem na vila
- `src/sim/bairro/tipos.ts`, `construir.ts`, `povoar.ts`: `ruas`, `vias`, `moradores`, `insiste`, `assenta`. `trechos` e `vidracas` viraram `export`.
- `src/sim/regras/incidentes.ts`: `recomecar`. Se a briga morrer com menos de 300 envolvidos, nasce outra desavença no bar, até 3 vezes.
- `src/sim/rota.ts`: usa `busca.ts` quando a grade é grande; `b.ruas` no peso do asfalto.
- `src/sim/ambiente/faixa.ts`: `viasDe`, `viaDe(m, carro)` e `mesmaVia`. Com uma avenida, tudo igual a antes.
- `src/sim/ambiente/carro.ts` e `desastre.ts`, `src/sim/volante/{lugares,inicio,conducao,embarque,saida}.ts`, `src/sim/fogo/bombeiros.ts`: perguntam a avenida do carro em vez de supor uma só.
- `src/sim/fisica/objetos.ts`: `assenta`, para móvel empurrado numa rampa não afundar; e o socorro de `resgate.ts` para o que voa há mais de 3 segundos.
- `src/sim/fogo/chama.ts`: móveis de madeira das receitas também queimam.
- `src/jogo/camera-automatica.ts` e `queda.ts`: acima de 400 pessoas a câmera fica mais tempo em cada cena, prefere a briga vizinha só larga a cena por uma queda bem perto dela.

### Só aceleram, com o mesmo resultado
- `src/sim/mundo.ts`: vidros por `Celulas` (`vidrosEm`), `assinar`.
- `src/sim/relevo.ts`, `src/sim/ambiente/vidros.ts`, `src/sim/fisica/{fixos,locomocao,pessoas}.ts`, e as buscas de `construir.ts`.
- `src/sim/fisica/vizinhanca.ts` e `src/sim/regras/acidentes.ts`: iguais aos da V10.

### Só viraram `export` ou ganharam um parâmetro
- `src/cena/ladeira/paredes.ts` (`arrimo`, `casario`), `src/cena/ladeira/terreno.ts` (`bloco`, `piso`), `src/cena/malha.ts` (`giro` em `em`).

## Para quem integra
- `src/jogo/jogo.ts` da V10 aproxima a câmera das mesas só na Ladeira ao abrir. Na vila a placa fica na frente do bairro inteiro. Se quiser o bar em primeiro plano, some o caso da vila ali.
- Pular para um instante distante refaz a rodada: com 1000 leva bem mais tempo que na Ladeira.
