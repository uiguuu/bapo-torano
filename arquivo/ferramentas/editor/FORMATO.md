# Formatos de arquivo

O editor lê dois formatos JSON e escreve o primeiro. Campos extras são ignorados e não voltam na exportação.

## Medidas e giro

- Tudo em metros. A origem é o centro do terreno (no mapa) ou do piso (no módulo).
- +X é a direita, +Z é a frente (para baixo na planta) e Y é a altura.
- `x` e `z` são sempre o centro da peça.
- `giro` conta quartos de volta sobre Y: 0, 1, 2 ou 3. Cada um leva o ponto `(x, z)` a `(z, -x)`. Com 0 a frente aponta para +Z, com 1 para +X, com 2 para −Z e com 3 para −X. É a mesma rotação de `rotation.y = giro * Math.PI / 2` no Three.js.
- `largura` e `profundidade` são as medidas antes do giro.
- Cores no formato `#RRGGBB`.

## Mapa: `bapo-mapa-1`

```json
{
  "formato": "bapo-mapa-1",
  "nome": "Rua do teste",
  "terreno": {"largura": 40, "profundidade": 28, "piso": "grama"},
  "itens": [
    {"id": "p1", "tipo": "rua", "x": 0, "z": 8, "largura": 40, "profundidade": 6, "piso": "asfalto"},
    {"id": "p2", "tipo": "calcada", "x": 0, "z": 3.5, "largura": 40, "profundidade": 3, "piso": "ondas"},
    {"id": "p3", "tipo": "edificio", "nome": "Boteco", "x": -8, "z": -2, "giro": 0, "largura": 10, "profundidade": 8, "altura": 3, "cor": "#f0c987", "corPiso": "#e3ab84", "telhado": "telha", "portas": [{"lado": "frente", "posicao": 0, "largura": 1.6}]},
    {"id": "p4", "tipo": "movel", "movel": "mesa", "x": -10, "z": -3, "giro": 0},
    {"id": "p5", "tipo": "modulo", "modulo": "quiosque", "x": 8, "z": 0, "giro": 1}
  ],
  "trajetos": [
    {"id": "t1", "de": {"x": 15, "z": 3.5}, "para": {"x": -7, "z": -1}}
  ],
  "modulos": [
    {"id": "quiosque", "nome": "Quiosque", "largura": 3, "profundidade": 2, "pecas": [{"tipo": "caixa", "x": 0, "y": 0.5, "z": 0, "largura": 2, "altura": 1, "profundidade": 1, "cor": "#aa1122", "solido": true}], "portas": [], "pontos": [{"x": 0, "z": 0.9, "uso": "cliente"}]}
  ]
}
```

| Campo | Valores |
| --- | --- |
| `terreno.piso` | `grama`, `terra`, `cimento` |
| `rua`: `piso` | `asfalto`, `paralelepipedo`, `terra` |
| `calcada`: `piso` | `ondas`, `cimento`, `praca` |
| `edificio`: `telhado` | `telha`, `laje` |
| `portas[].lado` | `frente` (+Z), `direita` (+X), `fundo` (−Z), `esquerda` (−X), antes do giro |
| `portas[].posicao` | Metros a partir do meio da parede, para +X na frente e no fundo, para +Z nos lados |
| `movel` | Um `id` da tabela abaixo |
| `modulo` | O `id` de um módulo presente em `modulos` |

As paredes têm 0,2 m, contados para dentro da medida do edifício. Itens e trajetos dividem a mesma lista de `id`, que não pode ter repetidos. A ordem dos itens é a ordem em que foram postos.

Um mapa entra inteiro ou é recusado inteiro. Se o formato mudar, o número no fim do nome muda, e este editor diz que não abre a versão nova em vez de adivinhar.

### Móveis

| id | Nome | Largura × profundidade (m) |
| --- | --- | --- |
| `mesa` | Mesa de plástico | 0,86 × 0,86 |
| `cadeira` | Cadeira de plástico | 0,5 × 0,5 |
| `balcao` | Balcão | 3 × 0,7 |
| `geladeira` | Geladeira de bebidas | 1,2 × 0,75 |
| `prateleira` | Prateleira | 2 × 0,5 |
| `gondola` | Gôndola | 0,9 × 2,4 |
| `sinuca` | Mesa de sinuca | 2,5 × 1,35 |
| `forno` | Forno de padaria | 1,6 × 0,9 |
| `jukebox` | Jukebox | 0,95 × 0,65 |
| `arvore` | Árvore | 1,8 × 1,8 |
| `coqueiro` | Coqueiro | 2,2 × 2,2 |
| `poste` | Poste de luz | 0,3 × 0,3 |
| `banco` | Banco de praça | 1,8 × 0,6 |
| `lixeira` | Lixeira | 0,5 × 0,5 |
| `orelhao` | Orelhão | 0,9 × 0,9 |
| `canteiro` | Canteiro | 3 × 0,8 |
| `fonte` | Fonte | 2,4 × 2,4 |
| `ponto` | Ponto de ônibus | 3 × 1 |
| `banca` | Banca de jornal | 2,4 × 1,4 |
| `barraca` | Barraca de feira | 2 × 1,3 |
| `botijao` | Botijão de gás | 0,4 × 0,4 |
| `faixa` | Faixa de pedestres | 2,6 × 6 |
| `carro` | Carro | 3,6 × 1,6 |
| `perua` | Perua | 3,8 × 1,6 |
| `cone` | Cone | 0,4 × 0,4 |

## Módulos: `bapo-modulos-1`

```json
{"formato":"bapo-modulos-1","modulos":[{"id":"padaria","nome":"Padaria","largura":12,"profundidade":8,
 "pecas":[{"tipo":"caixa","x":0,"y":0.5,"z":0,"largura":2,"altura":1,"profundidade":1,"cor":"#aa1122","solido":true}],
 "portas":[{"x":0,"z":4,"largura":2}],
 "pontos":[{"x":1,"z":1,"uso":"cliente"}]}]}
```

- Todos os campos acima são obrigatórios. As listas podem ficar vazias.
- `x`, `y` e `z` marcam o centro da caixa. Caixas não têm giro próprio; só o módulo gira.
- `solido: true` bloqueia o pedestre quando a caixa está entre 0,15 m e 1,38 m de altura. Mais baixa que isso, ele pisa; mais alta, ele passa por baixo.
- `portas` fica na borda, e o lado é deduzido pela borda mais próxima. Não abre buraco nas caixas: quem desenha o módulo deixa o vão.
- `pontos` só servem para conferir se dá para chegar a pé. O texto de `uso` é livre.
- Num arquivo com vários módulos, o que tiver defeito fica de fora com o motivo. Dentro de um mapa, um módulo com defeito recusa o mapa.

Os limites de tamanho estão no [guia](README.md#limites).
