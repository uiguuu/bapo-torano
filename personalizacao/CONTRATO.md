# Contrato das peças e dos visuais

## Arquivo de visual, versão 1
```json
{
  "formato": "bapinho-visual",
  "versao": 1,
  "nome": "Zé da Feira",
  "pecas": {
    "chapeu": { "id": "chapeu.palha", "cores": ["#f2c95c", "#c8362a"] },
    "roupa": { "id": "roupa.avental", "cores": ["#2f9e5b", "#fff4e0"] }
  }
}
```
Vários visuais: `{ "formato": "bapinho-visuais", "versao": 1, "visuais": [ { "nome": "", "pecas": {} } ] }`.

- Encaixes: `chapeu`, `cabelo`, `oculos`, `bigode`, `roupa`, `calca`, `sapato`, `extra`. Encaixe ausente quer dizer sem peça. `pecas` vazio é o Bapinho original.
- `id` é `encaixe.nome` e não muda depois de publicado. `cores` são `#rrggbb`; cor que faltar usa a de fábrica.
- Limites: 262.144 bytes, nome de 28 caracteres, 200 visuais.
- Formato, versão ou estrutura errada: o arquivo inteiro é recusado. Peça, encaixe ou cor desconhecida: vira aviso e o resto entra.
- Mudança incompatível aumenta `versao`. Peça nova não aumenta.

Use sempre `importar(texto)` e `exportar(visual)`, de `src/visual/formato.ts`.

## Geometria
Cada peça é uma lista de partes. A origem da parte é a própria junta, a frente é +z e a escala é a do modelo (1,55 de altura). `ESCALA` leva para 1,38 m.

| Junta | Pai | Posição |
|---|---|---|
| `tronco` | corpo | 0, 0, 0 |
| `cabeca` | tronco | 0, 1,144, 0 |
| `bracoE` / `bracoD` | tronco | ±0,215, 0,735, 0 |
| `pernaE` / `pernaD` | corpo | ±0,107, 0,335, 0 |
| `quadril` | tronco | 0, 0,335, 0 |

`quadril` não existe no jogo. Ele segura saias e barras: `rotation.x = limitar((pernaE.x + pernaD.x) / 2 * 0,55, -0,85, 0,5)`.

| Atributo | Por | Significado |
|---|---|---|
| `position`, `normal` | vértice | sem índice, faces chapadas |
| `color` | vértice | tom da faceta, ou a cor fixa |
| `zona` | vértice | 0 cor fixa, 1 usa `cor1`, 2 usa `cor2` |
| `cor1`, `cor2` | cópia | cores escolhidas, em espaço linear |
| `dono` | cópia | número do morador, para o contorno do pixel art |

Todas as peças usam o mesmo material, `TECIDO`, em `src/cena/material.ts`.

## Regras de encaixe
- Roupa usa os mesmos anéis e o mesmo número de lados do corpo, com folga: calça 0,012, camisa 0,026, casaco 0,036, extra 0,052. As facetas ficam paralelas e a pele não fura.
- Chapéu declara `aperta`. `topo` achata o cabelo acima da linha, `faixa` só aperta em volta dela e `tudo` esconde o cabelo.
- `ocupa` lista encaixes que a peça também veste. Vestido e macacão ocupam a calça.
- `tapaOlhos` marca o que cobre os olhos de propósito.
- Sola fica 0,008 abaixo do pé, para não disputar o mesmo plano.

## Como integrar ao jogo
Nada disto foi feito: o jogo não foi alterado.

1. Levar `src/pecas/`, `src/visual/` e `src/cena/material.ts`, trocando os caminhos de `original/` pelos do jogo.
2. Acrescentar a junta `quadril` ao boneco de `personagens.ts`, com a fórmula acima.
3. Chamar `resolver(visual)` só quando alguém trocar de roupa. Ele devolve `{ chave, g, junta, cores, encaixe }`. Cada `chave` vira um `InstancedMesh`; a cada quadro só mudam as matrizes. `src/cena/elenco.ts` já faz isso e serve de modelo.
4. No pixel art, aceitar `userData.dono.base = -1`: nesse caso o número vem do atributo `dono` (índice do morador + 1). Sem isso aparece contorno entre o corpo e a roupa. A diferença está em `src/cena/pixel.ts`.
5. Para povoar a rua, `sortearVarios(n, dado(semente))` evita duas pessoas com a mesma cabeça e a mesma roupa.

O corpo rosa continua inteiro por baixo; as peças só acrescentam.

`node ferramentas/sincronizar.mjs --conferir` diz se o corpo ou as poses do jogo mudaram. `npm test` compara as juntas quadro a quadro.

## Custo medido
Rua com 96 moradores a 1920×1080, sem pixel art, em AMD Radeon integrada, no Edge. O tempo é de uma medição isolada e só da vitrine, sem a simulação do jogo.

| Caso | Quadro, mediana (p95) | Chamadas, com sombra | Triângulos, com sombra |
|---|---|---|---|
| Sem nada | 5,3 ms (9,8) | 19 | 131.024 |
| Sorteados | 9 ms (15) | 269 | 265.327 |
| Todos com as mesmas peças pesadas | 5,8 ms (10,5) | 33 | 399.824 |

Cada peça tem de 20 a 486 triângulos por morador.

O que mais pesa é a variedade: cada geometria diferente em cena é uma chamada de desenho, mais uma quando faz sombra. Cem moradores com as mesmas peças custam quase o mesmo que nus. Se a ladeira ficar pesada, limite quantas peças diferentes entram por rodada antes de tirar triângulos. Só chapéu, cabelo, extra e saia fazem sombra; o resto acompanha a sombra do corpo.

## Leitura de longe
Com a ladeira inteira na tela, em 1080p, um Bapinho tem 31 pixels de altura. Um programa que compara só a cor por faixa de altura tentou achar cada um dos 96 moradores depois de mudar a pose e o lado:

| Vista | Ladeira inteira | Briga (12 m) |
|---|---|---|
| andando, virado 45° | 96 de 96 | 95 de 96 |
| conversando, de perfil | 88 de 96 | 89 de 96 |
| andando, de costas | 88 de 96 | 88 de 96 |

Isso mede cor, não o olho de uma pessoa. De longe, quem identifica é a cabeça:

| Encaixe | Pixels que a peça muda, de cerca de 690 do corpo |
|---|---|
| chapeu | 99 a 706 (mediana 462) |
| cabelo | 203 a 853 (mediana 548) |
| roupa | 125 a 289 (mediana 205) |
| calca | 42 a 143 (mediana 106) |
| sapato | 73 a 147 (mediana 91) |
| extra | 22 a 185 (mediana 96) |
| oculos | 72 a 158 (mediana 119) |
| bigode | 3 a 143 (mediana 67) |

Bigode fino, gravata-borboleta, cavanhaque, medalha e estetoscópio quase somem nessa distância. Servem para a câmera de perto.

## Limites conhecidos
- Braços erguidos (vibrando, fugindo) atravessam cabelo volumoso. No Bapinho sem nada eles já encostam na cabeça.
- Cabelo liso comprido encosta nos ombros em todas as poses.
- Mochila, violão e asas atravessam o encosto da cadeira.
- O chapeuzinho de festa e a faixa com flor deixam o cabelo aparecer em volta, de propósito.
- O tranco de quem apanha e o carro não foram copiados do jogo; as peças os acompanham na integração, porque seguem as juntas.
