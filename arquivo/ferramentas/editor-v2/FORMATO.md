# Formatos de arquivo

| Formato | O que é | A V2 lê | A V2 escreve |
| --- | --- | --- | --- |
| `bapo-mapa-1` | Mapa da V1 | sim | quando o mapa não usa nada novo, idêntico ao que a V1 escreveria |
| `bapo-mapa-2` | O mesmo mapa com relevo, andares, ligações, curvas, janelas e marcas | sim | quando o mapa usa qualquer uma dessas coisas |
| `bapo-modulos-1` | Biblioteca de módulos | sim | não; os módulos usados vão dentro do mapa |

O editor escolhe o formato sozinho ao exportar. Não é preciso converter nada: um arquivo da V1 abre direto.

## O que acontece com campos desconhecidos

- **Em módulos:** campos a mais da biblioteca (opacidade, grupo, nome do ponto e outros) são guardados e voltam na exportação do jeito que vieram, até 4.000 caracteres por objeto.
- **Em mapas:** o mapa abre, e uma janela lista os campos que ficaram de fora. Isso vale também para campos do formato 2 escritos dentro de um `bapo-mapa-1`.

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

Um mapa entra inteiro ou é recusado inteiro. Se o formato mudar de novo, o número no fim do nome muda, e este editor diz que não abre a versão nova em vez de adivinhar.

## Mapa com altura: `bapo-mapa-2`

Tudo do formato 1 continua valendo, com os mesmos nomes e sentidos. Todo campo novo é opcional; quando falta, vale o comportamento da V1.

```json
{
  "formato": "bapo-mapa-2",
  "nome": "Sobrado na ladeira",
  "terreno": {"largura": 40, "profundidade": 28, "piso": "grama", "relevo": {"colunas": 2, "linhas": 3, "alturas": [
    [3, 3],
    [0, 0],
    [0, 0]
  ]}},
  "itens": [
    {"id": "p1", "tipo": "via", "classe": "rua", "x": 0, "z": 11, "piso": "asfalto", "largura": 4, "calcada": 1, "pontos": [[-10, 0], [0, 0.5], [10, 0]]},
    {"id": "p2", "tipo": "cruzamento", "x": 14, "z": 11, "giro": 0, "largura": 4, "calcada": 1, "raio": 1, "piso": "asfalto", "bracos": ["direita", "esquerda"], "faixas": false},
    {"id": "p3", "tipo": "edificio", "nome": "Sobrado", "x": 0, "z": 4, "giro": 0, "andares": 2, "cota": 0, "largura": 10, "profundidade": 8, "altura": 3, "cor": "#f0c987", "corPiso": "#e3ab84", "telhado": "laje", "portas": [{"lado": "frente", "posicao": 0, "largura": 1.6}], "janelas": [{"andar": 1, "lado": "frente", "posicao": 0, "largura": 1.2, "altura": 1.1, "peitoril": 0.95, "quebra": "fraca"}], "quebras": [{"lado": "direita", "posicao": 0, "largura": 2, "quebra": "media"}]},
    {"id": "p4", "tipo": "ligacao", "forma": "escada", "x": -3.5, "z": 4, "giro": 0, "ate": 1, "largura": 1.4, "profundidade": 4},
    {"id": "p5", "tipo": "movel", "movel": "mesa", "x": 2, "z": 4, "giro": 0, "andar": 1}
  ],
  "trajetos": [
    {"id": "t1", "de": {"x": -8, "z": 13.6}, "para": {"x": 2, "z": 2, "andar": 1}}
  ],
  "modulos": []
}
```

**Andares** contam a partir do 0, que é o térreo. O 1 é o piso logo acima.

| Campo | O que diz |
| --- | --- |
| `terreno.relevo` | Grade de alturas de canto a canto do terreno. `alturas` tem uma lista por linha, do fundo (−Z) para a frente (+Z), e cada linha vai da esquerda para a direita. Entre os pontos, a altura é interpolada (bilinear). De 2 a 201 linhas e colunas, de −20 a 60 m. |
| `edificio.andares` | Quantos pisos, de 1 a 8. `altura` passa a ser a de cada um. |
| `edificio.cota`, `modulo.cota` | Altura do térreo. Sem ela, vale a do terreno em frente à primeira entrada. |
| `edificio.telhado` | Também aceita `terraco`, uma laje onde se anda. Ela conta como mais um piso. |
| `portas[].andar` | Piso da entrada |
| `edificio.janelas` | Lista de janelas. Sem o campo, valem as automáticas; lista vazia quer dizer nenhuma. `peitoril` é a altura da base do vidro. `quebra` ausente: o vidro não quebra. |
| `edificio.quebras` | Trechos de parede destrutíveis, do piso ao teto. `quebra`: `fraca`, `media` ou `forte`. |
| `movel.andar`, `modulo.andar` | Piso onde a peça está |
| `trajetos[].de.andar`, `.para.andar` | Piso da ponta do trajeto |

**`ligacao`** é escada, rampa ou elevador (`forma`). Com `giro` 0, o pé fica na frente (+Z) e o topo no fundo (−Z).

| Campo | O que diz |
| --- | --- |
| `andar`, `ate` | Piso do pé e do topo. `ate` ausente é o mesmo do pé: a ligação vence um desnível do terreno. |
| `altura` | Quanto sobe. Sem ela, sobe até o piso do topo. |
| `patamar` | Metros planos no topo |

O elevador dentro de um prédio para em todos os pisos entre `andar` e `ate`, sempre pela frente. Na rua, entra pela frente embaixo e sai pelo fundo em cima.

**`via`** é rua (`classe`: `rua`) ou calçada (`calcada`) em curva. Passa por todos os `pontos`, medidos a partir de `x` e `z`, numa Catmull-Rom centrípeta. `calcada` é a largura da calçada de cada lado.

**`cruzamento`** é um quadrado de lado `largura + 2 × calcada`. `bracos` são os lados por onde a rua segue, no mínimo dois; `raio` arredonda as esquinas; `faixas` pinta as faixas de pedestre.

`quebra` é só um dado. O editor não destrói nada, e nenhum programa do projeto lê isso ainda.

### Voltar para a V1

**Para a V1** baixa uma cópia em `bapo-mapa-1` e antes mostra o que muda. O mapa aberto não é tocado.

| Do formato 2 | Na cópia |
| --- | --- |
| Relevo e `cota` | Tudo fica plano, no zero |
| Edifício com andares | Só o térreo. O terraço vira `laje`. |
| Peças, entradas e trajetos em outros andares | Saem |
| Escadas, rampas, elevadores e ruas em curva | Saem |
| Cruzamento | Vira retângulos de rua e calçada |
| Janelas escolhidas | Voltam a ser automáticas |
| Marcas de destrutível | Saem |

## Móveis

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

- Todos os campos acima são obrigatórios. Outros são guardados e devolvidos. As listas podem ficar vazias.
- `x`, `y` e `z` marcam o centro da caixa. Caixas não têm giro próprio; só o módulo gira.
- `solido: true` bloqueia o pedestre quando a caixa está entre 0,15 m e 1,38 m de altura. Mais baixa que isso, ele pisa; mais alta, ele passa por baixo.
- `portas` fica na borda, e o lado é deduzido pela borda mais próxima. Não abre buraco nas caixas: quem desenha o módulo deixa o vão.
- `pontos` só servem para conferir se dá para chegar a pé. O texto de `uso` é livre.
- Num arquivo com vários módulos, o que tiver defeito fica de fora com o motivo. Dentro de um mapa, um módulo com defeito recusa o mapa.

Os limites de tamanho estão no [guia](README.md#limites).
