# Guarda-roupa dos Bapinhos

Editor 3D para vestir o Bapinho. Abra `Guarda-roupa.html` com dois cliques: é um arquivo só e funciona sem internet.

O Bapinho começa rosa e sem nada, igual ao do jogo. As peças são opcionais e "Tirar tudo" volta exatamente a ele.

## O que dá para fazer
- Vestir 95 peças em 8 encaixes: chapéus, cabelos, óculos, bigodes, roupas, calças, sapatos e extras. Há 18 conjuntos prontos.
- Trocar uma ou duas cores de cada peça.
- Girar arrastando, aproximar com a roda ou com dois dedos, e ver as costas no espelho.
- Testar 14 animações do jogo, com ou sem pixel art.
- Ver o seu no meio de 95 vizinhos, em três distâncias, com a câmera inclinada como a do jogo.
- Sortear, desfazer, guardar favoritos e salvar ou abrir arquivos. Também dá para arrastar o arquivo para a janela.

Favoritos e último visual ficam só no navegador em que foram feitos. Para levar a outro lugar, salve em arquivo.

Teclado: setas giram e inclinam, `+` e `-` aproximam, `Home` volta de frente (com a cena em foco); `Ctrl+Z` e `Ctrl+Y` desfazem e refazem.

## Num site
O arquivo não pede nada de fora e não depende do endereço. Basta copiá-lo para qualquer subpasta de um site estático. Nada foi publicado nem configurado.

## Mexer no código
Precisa de Node 24.

| Comando | O que faz |
|---|---|
| `npm install` | instala as dependências nesta pasta |
| `npm run dev` | abre o editor em modo de desenvolvimento |
| `npm run build` | confere os tipos e gera `Guarda-roupa.html` |
| `npm test` | testes de formato, estado, catálogo, encaixe e corpo |
| `npm run navegador` | usa o arquivo pronto no Edge, sem rede, e grava `capturas/` |
| `npm run medir` | custo e leitura em miniatura, em `medicoes/navegador.json` |
| `npm run encaixe` | relatório de encaixe, em `medicoes/encaixe.json` |
| `npm run folha -- nome "ver=chapeu&foco=cabeca"` | foto de prova das peças, em `resultados/` |
| `npm run sincronizar` | copia de novo o corpo e as poses do jogo |

| Pasta | Conteúdo |
|---|---|
| `src/original/` | cópia do corpo, das poses e do pixel art do jogo; não edite à mão |
| `src/bapinho/` | esqueleto e animações |
| `src/pecas/` | catálogo; `kit/` tem as ferramentas para modelar |
| `src/visual/` | formato do arquivo, conjuntos, sorteio e favoritos |
| `src/cena/` | provador, espelho, rua, miniaturas e pixel art |
| `src/ui/` | painéis e botões |

Para integrar ao jogo, leia [CONTRATO.md](CONTRATO.md).
