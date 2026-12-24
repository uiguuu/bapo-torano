# Relatório: o que vale levar para o jogo

Medido em 23 de dezembro de 2026. Números completos em `medicoes/`.

## Conclusão
A física 3D cabe no jogo se ficar restrita ao acidente em curso. Um Bapinho caindo custa 0,13 ms por passo, e o quadro inteiro a 60 por segundo tem 16,7 ms. O preço mais alto é o tamanho do arquivo: o motor acrescenta 4,2 MB a uma `Ladeira-v7.html` de 1,2 MB (1,6 MB comprimido).

**Comece pelo tombo na escada.** No retorno da versão 5, "Rolar a escada é divertido de ver?" teve resposta "Não". É o caso mais barato e o mais fácil de isolar. Depois, vidro e carro. Parede que desaba e fogo por objeto só em lugares escolhidos.

## Custos
Ryzen 5 5600G com vídeo integrado, Edge sem janela em 1600×900, em tempo real. Tempo da física por passo de 1/60 s:

| Cena | Corpos | Média | Pior | Média com a CPU freada 4× | Pior, freada |
| --- | --- | --- | --- | --- | --- |
| Escadaria | 6 | 0,4 ms | 0,6 ms | 1,3 ms | 2,3 ms |
| Pilhas | 54 | 1,0 ms | 2,6 ms | 3,0 ms | 7,1 ms |
| Prateleiras | 136 | 2,6 ms | 5,5 ms | 10,1 ms | 18,4 ms |
| Vidraça | 55 | 0,9 ms | 4,8 ms | 3,5 ms | 14,9 ms |
| Parede e laje | 51 | 1,3 ms | 3,5 ms | 4,8 ms | 8,5 ms |
| Batida | 72 | 0,9 ms | 1,5 ms | 4,5 ms | 7,3 ms |
| Incêndio | 108 | 1,7 ms | 3,4 ms | 8,3 ms | 52,9 ms |

Todas rodaram em tempo real. Só o incêndio com a CPU freada perdeu quadros: 61 por segundo, contra 75 nas outras.

Fora do navegador, para ver como cresce:

| Quantidade | Média por passo |
| --- | --- |
| 1, 10, 20 e 40 Bapinhos caindo juntos | 0,13 / 0,71 / 1,42 / 3,23 ms |
| 100, 200, 400 e 800 caixotes desabando juntos | 0,86 / 2,55 / 6,19 / 12,20 ms |
| 800 caixotes parados, dormindo | 0,35 ms |

O que pesa é o que está em movimento. Objeto dormindo é quase de graça.

- **Versão do motor.** A versão SIMD do Rapier foi de 1,3 a 1,9 vez mais rápida que a determinística usada aqui, com o mesmo tamanho. A determinística custa quase o mesmo que a comum.
- **Tamanho do pedaço.** Parede com pedaços de 0,35 m custa cerca de quatro vezes a de 0,9 m.
- **Abertura.** 1,25 s do arquivo até a primeira cena, incluindo um ensaio curto que evita travar na primeira batida. Sem ele, o primeiro passo chegou perto de 100 ms.

## Limites
- **Não medi em celular nem em computador fraco.** Frear a CPU 4 vezes é uma aproximação e não freia a placa de vídeo. "Desenho", nas medições, é só o preparo na CPU.
- **Repetição igual** foi conferida na mesma máquina e no mesmo navegador. Entre máquinas diferentes, não testei.
- **Limite de corpos:** o padrão é 450. Perto dele, os cacos menores somem; sem lugar, o pedaço vira poeira. Em demolição, pode passar por até 12 corpos.
- **Aproximações de propósito:** a carga da parede é uma conta simples por emendas, não engenharia. O amassado do carro é visual e não muda a colisão. O fogo é calor por objeto, sem fluido. Pedaço solto não se parte de novo indefinidamente.
- **Bapinho em pé é uma estátua** até algo chegar perto. Aqui ninguém anda nem se levanta depois do tombo.
- **Quase parado, dorme à força** depois de 3 segundos. Isso evita tremor infinito, mas pode firmar um caco numa pose improvável.
- **O gosto é seu.** Os testes provam que funciona e se repete, não que é engraçado.

## Como encaixar no jogo
A simulação atual continua mandando em regra, dano, autoria e placar. A física entra como uma ilha temporária:

1. Um evento do jogo abre a ilha, com só o que está em volta: chão, degraus, paredes próximas e objetos soltos.
2. O corpo começa com a posição e o impulso que tinha no jogo.
3. Enquanto a ilha vive, `cena/personagens.ts` desenha as seis partes do corpo pela física, e não pela pose.
4. Quando tudo dorme, ou após um tempo máximo, o jogo recebe a posição final, põe a pessoa em `caido` e fecha a ilha.

| No jogo (`boteco/src`) | Hoje | No laboratório |
| --- | --- | --- |
| `sim/fisica/apoio.ts`: `despencar`, `rolar` | queda e rolagem calculadas no chão | `boneco.ts` |
| `sim/ambiente/vidros.ts`: `quebrarVidro` | vidro some e abre passagem | `estrutura.ts`, `vidraca` |
| `sim/ambiente/colisao.ts`, `desastre.ts` | carro como círculos, capotamento próprio | `carro.ts`, ou só as peças soltas |
| `sim/ambiente/explosao.ts` | empurrão por distância | `Mundo.explodir` |
| `sim/fisica/objetos.ts` | cadeiras e mesas no plano | `objetos.ts` |

O passo de 1/60 s e a escala do Bapinho já são os mesmos nos dois.

**Cuidados na integração**
- Se a posição final voltar para o jogo, a física passa a influenciar a rodada. Para rever e repetir continuar igual, use a versão determinística e grave os comandos da ilha. Se ela for só enfeite, use a SIMD e ignore a posição final.
- O jogo sabe voltar no tempo na revisão. A ilha precisará de um retrato do estado do motor ou ser refeita desde o começo; o laboratório só faz a segunda opção.
- Teto sugerido para começar: uma ilha por vez, 5 Bapinhos e 100 corpos soltos.

## Validação
- 122 testes da simulação: repouso, energia, reinício e repetição iguais, limites de corpos e cada ajuste no mínimo e no máximo.
- No Edge, com o arquivo local e a rede desligada: as sete cenas, botões, teclado, mouse e toque, seis tamanhos de tela, subpasta como no GitHub Pages, sem erro no console e sem pedido de rede.
- Sequências de poses em `capturas/`.
