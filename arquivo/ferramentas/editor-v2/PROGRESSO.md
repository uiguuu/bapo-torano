# Progresso · Editor V2

Frente: editor V2. **Só se escreve dentro de `editor-v2/`.** Nunca tocar em `editor/`, `biblioteca/`, `boteco/` ou na raiz.

## Estado: entregue

| Marco | Conteúdo | Estado |
| --- | --- | --- |
| 0 | Cópia da V1, dependências locais, `Editor-v2.html` gerado | **pronto** |
| 1 | 3D editável, com encaixe e desfazer comuns às duas vistas; pixel art opcional | **pronto** |
| 2 | Relevo, vários pisos, escada, rampa, elevador, piso isolado, trajetos por altura | **pronto** |
| 3 | Rua curva, cruzamento, janelas, parede e vidro destrutíveis como dado | **pronto** |
| 4 | Ladeira de exemplo, formato `bapo-mapa-2`, cópia para a V1, documentação, capturas | **pronto** |

## Caminhos

| O quê | Onde |
| --- | --- |
| Entrega | `Editor-v2.html` |
| Guia e limites | `README.md` |
| Formatos e volta para a V1 | `FORMATO.md` |
| Alturas, pisos e ligações | `src/modelo/alturas.ts` |
| Leitura, escrita e conversão | `src/modelo/arquivo.ts`, `leituraDeItens.ts`, `versoes.ts` |
| Malha por piso e trajetos | `src/analise/malha.ts`, `trajeto.ts`, `niveis.ts` |
| Gestos das duas vistas | `src/gestos/mao.ts`, `src/gestos/olho.ts` |
| Fichas | `src/ui/inspetor.ts` (comuns), `src/ui/fichas.ts` (as da V2) |
| Ladeira de exemplo | `src/modelo/exemploLadeira.ts` |
| Capturas | `resultados/v2-*.png` |

## Testar

`npm run build` e depois, em paralelo: `npm test`, `node testes/navegador/rodar.mjs`, `node testes/navegador/v2.mjs`, `node testes/navegador/niveis.mjs`. Os de tela aceitam nomes de partes. `node testes/navegador/olhar.mjs` só refaz as capturas da ladeira.

## Último marco válido

Marco 4, em 23/12/2026. 70 testes de regra e todas as partes dos três testes de tela passando no Edge, sobre o `Editor-v2.html` final. A pasta `editor/` confere por SHA-256 com a de antes do trabalho (77 arquivos).

## Se alguém continuar

Nada ficou pela metade. Ideias fora do que foi pedido: plantas diferentes por andar, parede interna, viaduto, escada em L.
