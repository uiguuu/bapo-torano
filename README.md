# Bapo Torano

Um bairro brasileiro em miniatura, em pixel art, onde uma discussão pequena vira uma briga que se espalha sozinha pela rua. Feito para assistir numa live: cada pessoa do chat pode ser um morador.

**[Jogar no navegador](https://uiguuu.github.io/bapo-torano/)**

![Vista do bairro durante uma rodada](docs/bairro.png)

## Como funciona

- Os moradores decidem tudo sozinhos: brigar, fugir, separar, assistir ou ir embora de carro. Ninguém os controla.
- Cadeiras, garrafas, vidraças, botijões, carros e incêndios fazem parte da simulação. Nada tem hora marcada.
- Quem sobrevive disputa a classificação da rodada.
- A mesma rodada dá sempre o mesmo resultado, em qualquer computador, e pode ser aberta de novo pelo endereço.

## Como jogar

Clique em **Começar**. Se quiser, cole antes os nomes do chat, um por linha. Os nomes ficam só no seu navegador.

| Ação | Controle |
| --- | --- |
| Pausar ou continuar | Espaço |
| Outra rodada | N |
| Ligar ou desligar o som | M |
| Mover e aproximar a câmera | Arrastar e roda do mouse |
| Ver quem é | Clique no morador |
| Seguir | Dois cliques no morador |

Funciona no Edge, no Chrome e em outros navegadores atuais com WebGL.

## Desenvolvimento

Feito com TypeScript, Three.js e Vite. O resultado é um único arquivo HTML, que também funciona sem internet. Precisa do Node 24 ou mais novo.

```
cd boteco
npm ci
npm run dev      # servidor local
npm run build    # confere os tipos e gera o HTML
npm test         # testes da simulação
```

A organização do código e as regras da simulação estão em [boteco/README.md](boteco/README.md).
