# Gerador de bairros · progresso e retomada

**Regra:** escrever só em `gerador/`. `editor/`, `biblioteca/` e `GAME_DESIGN.md` são leitura. Nada publicado, nada instalado fora daqui.

## Plano
1. Núcleo puro (sem tela) em `src/nucleo/`: semente, traçado, lotes, praça, móveis, população, relatório → `bapo-mapa-1`.
2. Testes em lote com a leitura e a análise do **código do editor importado só para leitura** (avisos, malha, trajeto).
3. Tela: `index.html` + `src/tela/` (planta 2D, 3D opcional, exportar, módulos externos). `npm run build` → `Gerador.html`.
4. Navegador real (Edge/playwright): offline por `file://`, subpasta HTTP, roundtrip em `../editor/Editor.html`.
5. Exemplos, capturas, README.

## Último marco válido
**Marco 1 · núcleo gera.** `src/nucleo/` completo. `node testes/lote.ts 60`: 60 bairros, 0 com defeito pela régua do editor v1.

| Arquivo | Faz |
| --- | --- |
| `acaso.ts` | sorteio com semente, por etapas |
| `config.ts` | pedido, limites, código do mapa |
| `acervo.ts` | lê `bapo-modulos-1`, acha a frente, recusa o que não serve |
| `tracado.ts` | ruas, quadras, praças (só geometria) |
| `obra.ts` | canteiro: põe peças sem colisão |
| `lotes.ts`, `ruas.ts` | casas, comércio, igreja, faixas, praças, móveis, carros |
| `populacao.ts` | estimativa de quem fica onde |
| `conferir.ts`, `gerar.ts` | régua do editor, tentativas, exportação |

**Marco 2 · `Gerador.html` compila** (`npm run build`). Tela em `src/tela/`. Lote de 700: 0 com defeito.

**Marco 3 · testes passam.** `npm test` e `npm run navegador`.

**Marco 4 · entrega pronta (23/12/2026).** `Gerador.html`, 8 exemplos, 15 capturas e `README.md`. Conferido na compilação final:

| Verificação | Resultado |
| --- | --- |
| `npm test` | 23 de 23 |
| `testes/lote.ts` com a v1 | 700 bairros, 0 com defeito |
| `testes/lote.ts` com a biblioteca-v2 do momento (26 módulos) | 240 bairros, 0 com defeito |
| `testes/navegador.mjs` no Edge | tudo passa; 6 mapas no editor v1 e 6 no V2, 0 avisos, volta idêntica |

As partes do lote contam do zero (0/4 a 3/4).

## Próximo passo
Nada pendente nesta frente. Quando a V2 da biblioteca e do editor fecharem, repetir o lote e `node testes/navegador.mjs editorV2 biblioteca`.
Não testado: Firefox, Safari e celular de verdade.
