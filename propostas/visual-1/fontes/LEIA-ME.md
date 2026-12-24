# Fontes das duas imagens

Proposta de visual, sem nenhuma mudança no jogo. Aprovada e aplicada na versão 10, em `boteco/src/ui/telas/` e `boteco/src/ui/tinta/`. Tudo é desenhado numa grade de 640×360 e ampliado 3×, a mesma do pixel art do jogo.

- `node cenas.mjs`: fotografa o bairro na `Ladeira-v8.html` (rodada 17 antes de começar, rodada 136 no fim).
- `node retratos.mjs`: fotografa o Bapinho a partir do modelo em `boteco/src/cena`.
- `node montar.mjs`: junta tudo e grava `../inicio.png` e `../resultado.png`.

`tinta.js` tem o pincel, as letras e o papel; `inicio.js` e `resultado.js` montam cada tela. Nomes, pontos e o começo da briga são os da rodada 136 (`cenas/rodada-136.txt`). Os nomes da lousa são inventados.
