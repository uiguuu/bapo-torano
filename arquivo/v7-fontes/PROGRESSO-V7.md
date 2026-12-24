# Progresso da versão 7

Feita em 22 e 23/12/2026. Jogo novo: `Ladeira-v7.html`. Para ver em três minutos: `Roteiro-v7.html`. Fotos em `Capturas-v7/`.

As versões até a 6 não mudaram: 391 de 391 arquivos conferidos por `node boteco/testes/preservado.ts`. As fontes da 6 estão em `arquivo/v6-fontes`. Nada foi publicado.

O pedido do Igor está em `GAME_DESIGN.md`, como ele escreveu.

## 1. A tela não treme mais em briga

Na v6, cada golpe reaplicava um tremor na câmera inteira. Com muita gente, nunca parava. Agora golpe não chega à câmera: quem se mexe é o corpo de quem apanhou.

- Só explosão, capotamento e batida forte **dentro do quadro** dão um empurrão, uma vez, de até 6 pixels em qualquer zoom. Depois dele a câmera descansa 2,6 s. Pedidos nesse intervalo se perdem, não se somam.
- **Ajustes → Aparência → Balanço da câmera** vai de zero ao máximo e fica guardado. Se o sistema pede menos movimento, começa em zero.
- Havia uma segunda fonte: ao seguir alguém, a câmera copiava cada tranco da pessoa. Agora ela tem folga e só acompanha o caminho.

Medida na semente 17, com dez pessoas brigando no ponto observado. É quanto a câmera muda de rumo entre dois quadros, em pixels:

| | Versão 6 | Versão 7 |
| --- | --- | --- |
| Parada, perto: média / maior salto | 2,6 / 29 | 0 / 0 |
| Parada, bem perto | 4,3 / 49 | 0,01 / 0,6 |
| Automática | 1,7 / 47 | 0,08 / 3,3 |
| Quadros tremendo, automática | 46% | 3% |

Os 3% da automática são a câmera indo de uma briga a outra. Com o balanço no zero o número é o mesmo. As rodadas da v6 e da v7 não são idênticas, e no ponto medido da v6 havia menos gente. Dados em `boteco/medicoes/v7/camera.json`.

## 2. Bapinhos ao volante

- Quem dirige é um morador comum, com nome, ficha, pontos e vida. São cinco carros, abertos para dar para ver quem está dentro. Três começam andando e dois estacionados.
- Quem está passeando pode pegar um carro vazio, às vezes com alguém da turma. Dirige, estaciona junto ao meio-fio, desce e volta para a rotina. Quem foge de briga pode fugir de carro, e às vezes outra pessoa ainda pula dentro.
- Dirigindo, eles freiam, desviam e se assustam. Se quem dirige desmaia ou morre, o carro perde o rumo. Capotar joga gente para fora. Carro pegando fogo é abandonado.
- Sair pela ponta da rua é dar a volta: a pessoa continua na rodada e reaparece no alto. Se a entrada estiver fechada, ela volta a pé.
- O ajuste **Moradores ao volante** desliga tudo e devolve as rodadas da v6, idênticas.

## 3. Explosões

Miolo branco, bola de fogo que abre rápido e esfria, onda no chão, fagulhas, pedaços que voam e caem, fumaça com volume que sobe e some, mancha queimada, e copas de árvore e botijões por perto que balançam. Botijão é seco e curto. Carro é maior, mais grave e demora mais a dissipar. Não há clarão de tela inteira. Alcance, força e dano são os da v6.

## O equilíbrio da briga

Mesmas 40 sementes, 101 a 140, caos intenso com tiros e 120 moradores:

| | Versão 6 | Versão 7 |
| --- | --- | --- |
| Moradores envolvidos | 66% | 65% |
| Contatos por minuto de briga | 219 | 227 |
| Golpe mais repetido | 37% | 36% |
| Eliminados por rodada | 27,0 | 25,8 |
| Desmaios por rodada | 9,3 | 8,6 |
| Duração da rodada | 134 s | 125 s |
| Capotamentos, total | 4 | 5 |
| Explosões, total | 6 | 10 |
| Atropelamentos, total | 30 | 33 |
| Gente travada | 4 | 0 |

Por rodada, há perto de 8 embarques, 2 deles fugindo de briga.

## Defeitos antigos encontrados e corrigidos

Os dois já existiam na v6. A correção só vale com as regras da v7, para as rodadas antigas não mudarem.

- **Gente travada.** Nos casos que segui, quem apaziguava segurava a mesma pessoa várias vezes seguidas, por até 9 s, porque ela se soltava no mesmo instante da decisão. Agora segura uma vez, decide e solta. Zero casos em 120 rodadas.
- **Rodada que não acabava.** Na semente 102, uma cadeira jogada em cima do muro da borda quicava ali para sempre. Agora ela desce.

E um da própria v7: a primeira explosão engasgava até 80 ms, porque a placa de vídeo preparava os materiais na hora. Agora prepara na abertura.

## O que foi conferido

- **Regras:** 127 testes, todos passando. Incluem as rodadas de referência das versões 3 a 6, sem diferença, e 22 testes novos de carro, câmera e travamento.
- **Lote:** 120 rodadas auditadas passo a passo (1 a 40, 101 a 140, 201 a 240). Nenhuma regra quebrada. A 226 passou do limite de 260 s do teste por menos de um segundo, brigando até o fim.
- **Navegador (Edge):** abertura, clique em quem dirige, voltar no tempo, recomeçar, A e B, favoritos, demonstrações, quarteirão, boteco e telas de 390 a 1920 pixels. Sem rede e sem erro no console.
- **Endereço:** o arquivo aberto direto e dentro de uma subpasta estática local. O único pedido é o próprio HTML.
- **Desempenho em 1080p:** 75 quadros por segundo na briga lotada, igual à v6, e 74 nas quatro explosões em cadeia. O monitor é de 75 Hz, então não dá para saber a folga. Sobrou um quadro de 67 ms em cada trecho da cadeia, que não investiguei.

## Exemplos de rodadas normais

| Rodada | Instante | O que acontece |
| --- | --- | --- |
| 17 | 0:24 | Dez a doze pessoas brigando juntas no bar |
| 2 | 0:13 | Dois amigos entram num carro e saem |
| 7 | 0:41 | Alguém foge de carro, e outra pessoa pula de carona |
| 116 | 0:23 | O carro capota e quem dirigia voa |
| 136 | 1:14 | Três botijões e um carro explodem em menos de um segundo |

## Limites e pendências

- **Só o Igor pode dizer** se a câmera ficou parada demais, se o som da explosão está no volume certo e se carro aberto agrada. O som foi testado como programa, não ouvido por uma pessoa.
- Há um pouco mais de explosões que na v6 (10 contra 6 em 40 rodadas), porque há mais carros na rua. São poucos casos para ter certeza do tamanho da diferença.
- Muita gente junta ainda se tapa. A câmera quieta ajuda, mas uma pilha de dez Bapinhos iguais continua difícil de separar.
- Os carros andam numa mão só, e ninguém rouba um carro com gente dentro.
- Teste só no Edge, nesta máquina. Firefox, Safari e computador fraco não foram testados.
- As demonstrações provocadas continuam com as regras da v5.
- Códigos de rodadas da v7 não servem na v6.
