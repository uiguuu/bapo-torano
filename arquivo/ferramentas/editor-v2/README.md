# Bapo Torano · Editor de mapas V2

Monta um pedaço de bairro numa planta em metros ou direto na maquete 3D, com ladeira, prédios de vários andares, escadas, elevadores e ruas em curva.

**Para usar:** dê dois cliques em [Editor-v2.html](Editor-v2.html). É um arquivo só, funciona sem internet e abre com a "Esquina do Torresmo". Em **Novo**, **Abrir a ladeira de exemplo** mostra tudo o que a V2 acrescenta.

![Ladeira de exemplo](resultados/v2-2-ladeira-3d.png)

> É uma ferramenta separada. Ela não roda a simulação, e o jogo ainda não abre os mapas feitos aqui.

## O que mudou da V1

| Novidade | Como usar |
| --- | --- |
| Editar no 3D | Tudo o que se faz na planta também se faz na maquete: escolher, pôr, arrastar, mudar de tamanho, desfazer. |
| Relevo | Sem nada escolhido, **Inclinar** faz uma ladeira. **Relevo** (L) é um pincel que levanta, abaixa, aplaina e alisa. |
| Andares | Na ficha do edifício, escolha quantos. **Laje com terraço** vira mais um piso. |
| Olhar um piso | O seletor de piso aparece quando há mais de um. **Só este** esconde os outros. |
| Escada, rampa, elevador | Dentro de um prédio, ligam o piso mostrado ao de cima. Na rua, vencem o desnível. |
| Rua em curva | Clique ponto a ponto; Enter ou clique duplo termina. Depois, arraste os pontos. |
| Cruzamento | Esquinas arredondadas, faixas e escolha de por onde a rua segue |
| Janelas | Automáticas, como na V1, ou uma a uma, com medida, peitoril e vidro que quebra |
| Destrutível | Marca um trecho de parede como fraco, médio ou forte. É só um dado no arquivo. |
| Pixel art | **Desenho**, na barra do 3D, aplica o mesmo efeito do jogo |

## Mapas da V1

**Abrir** aceita os arquivos da V1 sem conversão. Se o mapa não usar nada novo, ele sai no mesmo formato, idêntico.

Quando o mapa usa algo novo, sai em `bapo-mapa-2`, que a V1 não abre. Nesse caso aparece o botão **Para a V1**: ele baixa uma cópia simplificada e antes lista tudo o que fica para trás.

O rascunho e os mapas guardados da V1 não aparecem aqui, e vice-versa. Para trazer um mapa guardado lá, abra-o na V1, exporte e abra o arquivo aqui.

Os formatos estão em [FORMATO.md](FORMATO.md).

## Montar um mapa

1. **Novo** pede nome, tamanho e chão do terreno.
2. Incline ou esculpa o terreno, se for o caso.
3. **Rua**, **Calçada** e **Edifício**: arraste para dar o tamanho. Um clique põe o tamanho padrão.
4. **Entrada**, **Janela** e **Destrutível**: clique numa parede. Valem para o piso mostrado, ou para o andar tocado no 3D.
5. **Móveis**: clique na peça da coluna da esquerda e depois no mapa. **R** gira.
6. **Avisos** mostra o que precisa de conserto. Clique num aviso para ir até o lugar.
7. **Trajeto**: clique na saída e no destino, que podem estar em pisos diferentes.

O térreo de uma construção fica na altura do terreno em frente à primeira entrada. Na ficha dá para escolher outra altura, e **Assentar o terreno** faz o platô em volta.

Ao mover um edifício, os móveis e as escadas de dentro vão junto; dá para desligar na ficha. O **Encaixe** define a grade, e Alt solta a peça dela.

### Prévia 3D

| Botão | O que mostra |
| --- | --- |
| Abertas | Sem telhado, com as paredes viradas para a câmera baixas |
| Fechadas | Construções inteiras |
| Cortadas | Todas as paredes baixas |
| Vista do jogo | Volta ao ângulo da câmera do jogo |

Arrastar uma peça move a peça; arrastar o chão desliza a vista. Botão direito ou Shift giram. Ctrl com arraste cerca várias peças.

### Atalhos

| Ação | Tecla |
| --- | --- |
| Selecionar, mover a vista | V, H |
| Rua, calçada, edifício, entrada, trajeto | U, C, E, P, T |
| Relevo, escada, rampa, elevador | L, D, M, K |
| Rua em curva, cruzamento, janela, destrutível | B, X, J, Q |
| Subir e descer de piso, só este piso | Page Up, Page Down, I |
| Girar, girar ao contrário | R, Shift+R |
| Duplicar, apagar, escolher tudo | Ctrl+D, Delete, Ctrl+A |
| Desfazer, refazer | Ctrl+Z, Ctrl+Y |
| Guardar, abrir, exportar | Ctrl+S, Ctrl+O, Ctrl+E |
| Ver tudo, ver o que está escolhido | F, G |
| Aproximar, afastar | +, − |
| Largar a ferramenta, a escolha ou o campo | Esc |

Com o foco na planta ou no 3D, as setas movem a mira ou a peça escolhida e Enter usa a ferramenta. Os pontos de uma curva também se mudam por números, na ficha.

## Guardar e levar

O rascunho é guardado sozinho neste navegador. **Guardar** põe o mapa em **Mapas guardados**, e **Exportar** baixa um `.mapa.json`, a única cópia que sai do navegador. Limpar os dados do navegador apaga o resto.

Ao trocar de mapa, o anterior fica em **Mapas guardados** como cópia automática. Há só uma, e a próxima troca a substitui.

**Importar módulos** aceita qualquer `bapo-modulos-1`, como os da pasta `biblioteca`. Importar de novo um módulo com o mesmo `id` atualiza as cópias dele no mapa.

## O que os avisos conferem

- **Sobreposição**, piso por piso: construções no mesmo lugar, móveis que se atravessam ou cortam parede, peças fora do terreno.
- **Entradas:** edifício sem entrada, vão estreito ou tapado, entrada sem caminho até a rua ou alta demais em relação ao chão da frente.
- **Altura:** piso que ninguém alcança, escada ou rampa íngreme demais ou que não chega ao piso, elevador com a porta tapada, peça num andar que não existe.
- **Curvas** fechadas demais para a largura da rua.

Os avisos não impedem de guardar nem de exportar.

## Limites

**O que ele não faz**

- Não roda briga, fregueses, trânsito, rotina nem destruição.
- Peças e construções giram só em quartos de volta. Só a rua muda de direção livremente.
- O relevo tem um ponto por metro, mais ou menos. Muro e corte reto são aproximados; embaixo das construções e das escadas da rua, o terreno é cortado certo.
- Todos os andares de um prédio têm a mesma planta e a mesma altura. Não há subsolo, mezanino nem parede interna.
- Escada e rampa são retas. Para fazer um L, use duas com um patamar entre elas.
- Módulos importados têm um piso só, e a forma deles só muda no arquivo de origem.
- Viaduto e passarela não existem: rua acompanha sempre o terreno.
- No modo **Abertas**, telhado de módulo é toda caixa que começa a 2 m ou mais e cobre mais de 30% do piso.

**O teste de trajeto é aproximado.** Ele procura um caminho para uma pessoa de 0,28 m de raio e 1,38 m de altura, numa malha de 25 cm por piso. Prefere calçada, faixa e escada a asfalto e barranco. Não sobe terreno com mais de 50% de inclinação. Rampa com mais de 35% e escada com mais de 105% geram aviso. Conta 8 s por viagem de elevador. A ficha da rampa compara a inclinação com os 8,33% da NBR 9050, mas isso não substitui um projeto.

| Item | Limite |
| --- | --- |
| Terreno | 8 a 200 m de lado, de −20 a 60 m de altura |
| Edifício | 2 a 60 m de lado, 1 a 8 andares de 2,4 a 12 m, até 24 entradas |
| Janelas e marcas | Até 800 de cada por edifício |
| Rua em curva | 2 a 60 pontos |
| Peças no mapa | 3.000 |
| Trajetos | 30 |
| Módulos | 400, com até 3.000 caixas cada e 150.000 no total |
| Arquivo | 12 MB |

O maior mapa testado tinha 1.500 peças. O navegador costuma dar cerca de 5 MB para o que fica guardado nele; se faltar espaço, o editor avisa, e exportar continua funcionando.

**Navegador:** testado no Edge do Windows. Firefox e Safari não foram testados, e o celular só com tela e toque simulados. Sem 3D, a planta, os avisos e os arquivos continuam funcionando.

## Segurança dos arquivos

Todo arquivo aberto é conferido campo por campo. Um mapa com erro é recusado inteiro, com a lista dos problemas, e o mapa aberto não muda. Campo desconhecido é avisado, não some calado. `Editor-v2.html` bloqueia qualquer script que não seja o dele e qualquer acesso à rede.

## Desenvolver

Precisa de Node 24 e, para os testes de tela, do Edge.

```sh
npm install
npm run dev         # abre o editor com recarga
npm run build       # confere os tipos e gera Editor-v2.html
npm test            # regras, arquivos, avisos e trajetos
npm run navegador   # Editor-v2.html de verdade no Edge; fotos em resultados/
```

Os testes de tela usam o `Editor-v2.html` já gerado, então rode o build antes. São três arquivos em `testes/navegador`: `rodar.mjs` (o que veio da V1), `v2.mjs` (edição no 3D) e `niveis.mjs` (relevo, andares, curvas, paredes e formatos). Podem rodar ao mesmo tempo e aceitam o nome das partes: `node testes/navegador/niveis.mjs pisos curvas`.

| Pasta | O que tem |
| --- | --- |
| `src/modelo` | Mapa, medidas, alturas, curvas, leitura e escrita dos arquivos. Sem tela. |
| `src/analise` | Colisores, malha de caminhada por piso, trajetos e avisos. Sem tela. |
| `src/gestos` | O que o mouse, o toque e as setas fazem, igual na planta e no 3D |
| `src/planta` | Desenho da planta |
| `src/cena` | Maquete 3D |
| `src/ui` | Paleta, fichas, janelas e estilo |
| `src/app` | Histórico, comandos, atalhos e o que fica guardado |
| `testes` | Testes de regra e, em `navegador/`, os de tela |

### Hospedar depois

Nada foi publicado nem configurado. `Editor-v2.html` não pede nenhum outro arquivo e foi testado a partir de uma subpasta por HTTP, como numa pasta do GitHub Pages. Basta copiar o arquivo. Os mapas guardados pertencem ao endereço: os feitos no arquivo local não aparecem no site.
