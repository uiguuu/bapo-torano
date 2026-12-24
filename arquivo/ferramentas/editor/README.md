# Bapo Torano · Editor de mapas

Monta o bairro numa planta em metros e mostra a maquete em 3D ao lado, com o ângulo de câmera do jogo.

**Para usar:** dê dois cliques em [Editor.html](Editor.html). É um arquivo só, funciona sem internet e abre com o mapa de exemplo "Esquina do Torresmo", que pode ser editado à vontade.

> É uma ferramenta separada. O editor não roda a simulação da v7, e o jogo ainda não abre os mapas feitos aqui.

## Montar um mapa

1. **Novo** pede nome, tamanho e chão do terreno. Ou mexa direto no exemplo.
2. **Rua** e **Calçada**: arraste na planta. Um clique põe o tamanho padrão.
3. **Edifício**: arraste para dar o tamanho.
4. **Entrada**: clique numa parede. Arraste a entrada depois para mudá-la de lugar ou de parede.
5. **Móveis**: clique na peça da coluna da esquerda e depois na planta. **R** gira antes ou depois de pôr.
6. **Avisos** mostra o que precisa de conserto. Clique num aviso para ir até o lugar.
7. **Trajeto**: clique na saída e no destino. O caminho é testado de novo a cada mudança no mapa.

Com uma peça escolhida, a aba **Peça** mostra as medidas, as cores e as entradas. Ao mover um edifício, os móveis de dentro vão junto; dá para desligar isso na mesma aba.

O **Encaixe** define o passo da grade. Segure Alt para soltar a peça dela.

### Prévia 3D

| Botão | O que mostra |
| --- | --- |
| Abertas | Sem telhado, com as paredes viradas para a câmera baixas. Em módulos, só o telhado some. |
| Fechadas | Construções inteiras |
| Cortadas | Todas as paredes baixas |
| Vista do jogo | Volta ao ângulo da câmera do jogo |

Arraste para deslizar. Botão direito ou Shift giram. Clicar numa peça a escolhe, mas mover é só na planta.

### Atalhos

| Ação | Tecla |
| --- | --- |
| Selecionar, mover a vista | V, H |
| Rua, calçada, edifício, entrada, trajeto | U, C, E, P, T |
| Girar, girar ao contrário | R, Shift+R |
| Duplicar, apagar, escolher tudo | Ctrl+D, Delete, Ctrl+A |
| Desfazer, refazer | Ctrl+Z, Ctrl+Y |
| Guardar, abrir, exportar | Ctrl+S, Ctrl+O, Ctrl+E |
| Ver tudo, ver o que está escolhido | F, G |
| Aproximar, afastar | +, − |
| Largar a ferramenta ou a escolha | Esc |

Dá para montar tudo só com o teclado: com o foco na planta, as setas movem a mira e Enter usa a ferramenta.

## Guardar e levar

| Onde | Para quê |
| --- | --- |
| Rascunho | Guardado sozinho a cada mudança. Volta quando você reabre o editor. |
| **Guardar** | Põe o mapa na lista **Mapas guardados** deste navegador. |
| **Exportar** | Baixa um `.mapa.json`. É a única cópia que sai deste navegador. |
| **Abrir** | Abre um arquivo exportado. Também dá para arrastá-lo para a janela. |

Limpar os dados do navegador apaga o rascunho e os mapas guardados. Exporte o que quiser manter.

Ao trocar de mapa, o anterior fica em **Mapas guardados** como cópia automática. Há só uma dessas cópias, e a próxima troca a substitui.

## Módulos

**Importar módulos** aceita qualquer arquivo no formato `bapo-modulos-1`, como [Modulos.json](../biblioteca/Modulos.json) e [Elementos.json](../biblioteca/Elementos.json) da biblioteca. Os módulos entram na coluna da esquerda e podem ser postos, girados e duplicados como as outras peças.

- O arquivo exportado leva os módulos que o mapa usa, então abre em outro computador sem a biblioteca.
- Importar de novo um módulo com o mesmo `id` atualiza todas as cópias dele no mapa. Dá para desfazer.
- Um módulo com defeito fica de fora, com o motivo. Os outros entram.

Os dois formatos estão em [FORMATO.md](FORMATO.md).

## O que os avisos conferem

- **Sobreposição:** construções no mesmo lugar, construção que invade a rua ou avança sobre a calçada, móveis que se atravessam ou cortam uma parede, peças fora do terreno, faixa de pedestres fora da rua.
- **Entradas:** edifício sem entrada, vão com menos de 0,85 m, vão tapado por dentro ou por fora, entrada sem caminho até uma calçada, uma rua ou a borda do terreno (nessa ordem, a primeira que existir).
- **Pontos dos módulos:** pontos de uso aonde ninguém chega a pé.

Os avisos não impedem de guardar nem de exportar.

## Limites

**O que ele não faz**

- Não roda briga, fregueses, rotina nem qualquer parte da simulação.
- Chão sempre plano: sem ladeira, escada ou segundo andar.
- Peças giram só em quartos de volta. Ruas são retângulos, sem curva.
- A prévia usa as cores, as formas e a câmera do jogo, mas não o efeito de pixel art.
- A forma de um módulo não é editada aqui, só no arquivo de origem.
- No modo **Abertas**, o editor trata como telhado de um módulo toda caixa que começa a 2 m ou mais do chão e cobre mais de 30% do piso. Se o telhado for feito de várias caixas pequenas, ele continua aparecendo.

**O teste de trajeto é aproximado.** Ele procura um caminho para um pedestre parado no tempo, com 0,28 m de raio e 1,38 m de altura, numa malha de 25 cm. Prefere calçada e faixa. Uma passagem quase da largura do corpo pode aparecer como fechada. Não há trânsito nem outras pessoas, e o jogo pode escolher outro caminho.

**Tamanhos aceitos**

| Item | Limite |
| --- | --- |
| Terreno | 8 a 200 m de lado |
| Edifício | 2 a 60 m de lado, 2,4 a 12 m de altura, até 24 entradas |
| Entrada | 0,9 a 6 m |
| Peças no mapa | 3.000 |
| Trajetos | 30 |
| Módulos | 400, com até 3.000 caixas cada e 150.000 no total |
| Arquivo | 12 MB |

O maior mapa testado no navegador tinha 1.500 peças. O navegador costuma dar cerca de 5 MB para tudo que fica guardado nele. Se faltar espaço, o editor avisa, e exportar continua funcionando.

**Navegador:** testado no Edge do Windows. Chrome usa o mesmo motor; Firefox e Safari não foram testados. No celular, só foi testado com tela e toque simulados. Sem 3D, a planta, os avisos e os arquivos continuam funcionando.

## Segurança dos arquivos

Todo arquivo aberto é conferido campo por campo, e campos desconhecidos são ignorados. Um mapa com erro é recusado inteiro, com a lista dos problemas, e o mapa aberto não muda. Nomes aparecem sempre como texto. `Editor.html` também bloqueia qualquer script que não seja o dele e qualquer acesso à rede.

## Desenvolver

Precisa de Node 24 e, para os testes de navegador, do Edge.

```sh
npm install
npm run dev         # abre o editor com recarga
npm run build       # confere os tipos e gera Editor.html
npm test            # regras, arquivos, avisos e trajetos
npm run navegador   # Editor.html de verdade no Edge; fotos em resultados/
```

`npm run navegador` testa o `Editor.html` já gerado, então rode o build antes. Para repetir só uma parte: `npm run navegador -- montagem modulos`.

| Pasta | O que tem |
| --- | --- |
| `src/modelo` | Mapa, medidas, catálogo, leitura e escrita dos arquivos. Sem tela. |
| `src/analise` | Colisores, malha de caminhada, trajetos e avisos. Sem tela. |
| `src/planta` | Planta 2D e gestos |
| `src/cena` | Maquete 3D |
| `src/ui` | Paleta, painéis, janelas e estilo |
| `src/app` | Histórico, comandos, atalhos e o que fica guardado |
| `exemplos` | Módulos de teste próprios do editor |
| `testes` | Testes de regra e, em `navegador/`, os de tela |

Para pôr um móvel novo, acrescente a ficha em `src/modelo/catalogo.ts` e o desenho em `src/cena/moveis.ts`. Um teste acusa se faltar o desenho.

### Hospedar depois

Nada foi publicado nem configurado. `Editor.html` não pede nenhum outro arquivo e foi testado a partir de uma subpasta por HTTP, como seria numa pasta do GitHub Pages. Basta copiar o arquivo. Os mapas guardados pertencem ao endereço: os feitos no arquivo local não aparecem no site, e é preciso exportar e abrir lá.
