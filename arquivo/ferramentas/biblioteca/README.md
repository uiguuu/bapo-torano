# Bapo Torano · Biblioteca de lugares

Dez estabelecimentos brasileiros em maquete 3D low poly, com o interior aberto para a câmera do jogo, e 56 peças avulsas de estrutura e mobiliário. Tudo sai no formato `bapo-modulos-1`, que o editor de mapas importa.

| Arquivo | O que é |
| --- | --- |
| [Catalogo.html](Catalogo.html) | Catálogo para ver, girar e exportar. Dê dois cliques; funciona sem internet. |
| [Modulos.json](Modulos.json) | Os dez lugares. |
| [Elementos.json](Elementos.json) | As 56 peças avulsas, no mesmo formato. |

## Os lugares

| id | Nome | Terreno | Caixas (sólidas) | Pontos de rotina |
| --- | --- | --- | --- | --- |
| `padaria` | Padaria | 12 × 9 m | 739 (44) | 24 |
| `supermercado` | Supermercado | 16 × 12 m | 1047 (40) | 27 |
| `academia` | Academia | 14 × 10 m | 550 (38) | 24 |
| `posto` | Posto de gasolina | 20 × 14 m | 1004 (43) | 15 |
| `bar-sinuca` | Bar com sinuca | 13 × 10 m | 819 (47) | 32 |
| `oficina` | Oficina mecânica | 14 × 10 m | 629 (37) | 13 |
| `farmacia` | Farmácia | 10 × 8 m | 496 (29) | 13 |
| `barbearia` | Barbearia | 9 × 7 m | 368 (25) | 14 |
| `loterica` | Lotérica | 9 × 7 m | 374 (20) | 17 |
| `pizzaria` | Pizzaria | 12 × 9 m | 902 (48) | 29 |

## Usar o catálogo

| Controle | Mouse ou tecla |
| --- | --- |
| Girar livre | Arrastar |
| Aproximar e afastar | Roda do mouse, + e − |
| Girar um quarto de volta | Q e E |
| Câmera do jogo / de cima | F / T |
| Lugar anterior e seguinte | ↑ e ↓, com a maquete em foco |
| Saber o que é um objeto | Clicar nele |

O painel da direita liga pontos de rotina, colisores e portas, área por onde dá para andar, grade de 1 metro e vidro opaco. Os moradores rosa só mostram a escala de 1,38 m e não vão no arquivo. `Catalogo.html#oficina` abre direto num lugar.

O catálogo é um arquivo só e não busca nada fora dele. Pode ir para qualquer pasta de um site estático.

## Importar no editor

1. Abra `../editor/Editor.html`.
2. Em **Módulos importados**, clique em **Importar módulos** e escolha `Modulos.json`, `Elementos.json` ou um arquivo exportado pelo catálogo.
3. Clique no módulo na paleta e depois no lugar da planta.

Importar de novo um arquivo com o mesmo `id` atualiza o módulo e também as cópias dele já postas no mapa. Para levar só alguns lugares, exporte cada um com **Este módulo**. **Só os campos obrigatórios** gera o arquivo sem nenhum extra; o editor atual aceita os dois.

## O formato

Metros, origem no centro do piso, Y para cima, +Z é a fachada, +X é a direita. `x`, `y` e `z` são o centro da caixa. Nenhuma caixa é girada; o módulo inteiro gira em quartos de volta. Os campos obrigatórios são:

```json
{"formato":"bapo-modulos-1","modulos":[{"id":"padaria","nome":"Padaria","largura":12,"profundidade":9,
 "pecas":[{"tipo":"caixa","x":0,"y":0.5,"z":0,"largura":2,"altura":1,"profundidade":1,"cor":"#aa1122","solido":true}],
 "portas":[{"x":0,"z":4.5,"largura":2}],
 "pontos":[{"x":1,"z":1,"uso":"cliente"}]}]}
```

Quem importa pode ignorar todos estes extras:

| Onde | Campo | Para quê |
| --- | --- | --- |
| peça | `grupo`, `elemento` | `estrutura`, `mobiliario` ou `detalhe`, e o objeto a que a caixa pertence, como `mesa-2` |
| peça | `opacidade` | Só em vidro |
| peça | `corte` | Lado da parede alta. Dá para esconder a peça quando a câmera olha por ali |
| porta | `lado`, `tipo` | Lado do módulo; `pedestre` ou `veiculo` |
| ponto | `nome`, `olhar` | Nome da ação e direção em graus: 0 é a fachada, 90 é a direita |
| ponto | `assento` | Onde o corpo fica ao sentar ou deitar. O ponto em si é sempre chão livre ao lado |
| módulo | `categoria`, `descricao`, `passagens` | Texto do catálogo e portas internas |

Valores de `uso`:

- **Trabalho:** `atendente`, `caixa`, `trabalhar`, `cozinhar`, `mecanico`, `frentista`
- **Compra:** `cliente`, `pagar`, `fila`, `pegar`, `apostar`, `calibrar`, `entrar`
- **Pausa:** `sentar`, `comer`, `beber`, `esperar`, `olhar`, `agua`, `trocar`
- **Lazer:** `treinar`, `alongar`, `jogar`, `musica`

## Limitações

- **Ainda não há ligação com a simulação do jogo.** Os pontos dizem onde alguém ficaria e o que faria ali, mas nenhum morador usa isso hoje. Portas não abrem e os carros são cenário.
- **Só caixas retas.** Rodas, barris e pratos são octógonos feitos de caixas; de muito perto aparecem degraus.
- **Vidro opaco no editor.** Ele não lê `opacidade`. As vitrines baixas foram desenhadas para não esconder o interior mesmo assim.
- **Fundos virados para a câmera.** Com o módulo a 180°, a parede alta esconde parte do interior: o rosto de quem está dentro aparece em 69% a 89% do chão livre, contra 91% a 100% de frente. O catálogo esconde essa parede; no editor, use **Cortadas**.
- **Modo Cortadas do editor.** Tudo que fica acima do corte some, incluindo o carro erguido na oficina, a cobertura do posto e os letreiros.
- **Vitrine baixa como colisor.** A parte sólida da parede com vidro tem 0,4 m de altura. Quem for tratar pulo ou tiro deve considerar o vidro à parte.
- **Peso.** Os dez lugares somam 6.928 caixas, 371 delas sólidas. O editor aceita 150.000 por mapa. Com os 66 módulos importados, cada mapa guardado ocupa cerca de 1 milhão de caracteres no navegador, que costuma ter espaço para poucos milhões. Use **Exportar** para não depender dele.

## Mexer na biblioteca

Precisa de Node 24.

```
npm install
npm run build       gera os JSON, confere os tipos e monta o Catalogo.html
npm test            contrato, escala, limites, entradas, rotas, faces e visão
npm run navegador   prova o catálogo no Edge
npm run editor      importa tudo no ../editor/Editor.html, sem mudar nada lá
npm run capturas    refaz as imagens de capturas/
```

Os JSON são gerados: mude as receitas em `src/`, nunca os arquivos.

| Pasta | O que tem |
| --- | --- |
| `src/base/` | Tipos, a `Caneta` que desenha com caixas e a conta de rotas |
| `src/estrutura/` | Piso, paredes, vitrines, letreiros e letras |
| `src/mobiliario/` | Móveis e objetos, usados pelos lugares e pelas peças avulsas |
| `src/modulos/` | Uma receita por lugar e a lista de peças avulsas |
| `src/catalogo/` | O visor 3D e a tela |

Para criar um lugar, copie `src/modulos/loterica.ts`, monte com as peças prontas, acrescente em `src/modulos/todos.ts` e rode `npm run build` e `npm test`. Na `Caneta`, `s` faz caixa sólida, `p` faz detalhe sem colisão, a altura é a da base e `em` muda a origem e gira. Um `uso` novo entra em `src/catalogo/usos.ts`.

Os testes cobram: tudo dentro do terreno, porta de pelo menos 1,4 m livre até 1 m para dentro, cada ponto em chão livre e com caminho desde a primeira porta para um corpo de 0,28 m de raio, móveis na altura do morador, até 1.200 caixas, nenhuma face piscando e interior visível nos quatro giros.
