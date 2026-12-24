# Ferramentas guardadas

Guardadas em 24/12/2026. Nada foi apagado; elas só saíram da frente. O jogo não usa nenhuma.

| Pasta | O que é | Abrir |
| --- | --- | --- |
| `editor` | Editor de mapas, versão 1 | `Editor.html` |
| `editor-v2` | Editor de mapas, versão 2 | `Editor-v2.html` |
| `gerador` | Gerador de bairros | `Gerador.html` |
| `fisica` | Laboratório de física | `Laboratorio.html` |
| `biblioteca` | Estabelecimentos e peças, versão 1 | `Catalogo.html` |

Mantenha as cinco lado a lado: o gerador lê `../editor`, `../editor-v2` e `../biblioteca`, e os editores leem `../biblioteca`. O gerador e a física também leem `biblioteca-v2/` e `boteco/`, na raiz do projeto.

Na mudança, só seis arquivos foram editados, para acertar caminhos: `README.md`, `testes/navegador.mjs`, `resultados/olhar.mjs` e `resultados/v2.ts` no gerador; `copiar-do-jogo.mjs` e `testes/boneco.test.ts` na física.
