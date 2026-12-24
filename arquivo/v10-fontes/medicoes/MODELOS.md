# Modelo macio × modelo facetado

Gerado por `npm run comparar` em 2026-12-22, na placa ANGLE (AMD, AMD Radeon(TM) Graphics (0x00001638) Direct3D11 vs_5_0 ps_5_0, D3D11), em 1920×1080, com sombras e suavização.

Um morador em pé tem **5.304 triângulos** no modelo macio, o da v2, e **706** no facetado.

| Cena | Aparência | Triângulos desenhados | Chamadas | Processador, ms | Placa, ms | Quadro até a placa terminar, ms |
| --- | --- | --- | --- | --- | --- | --- |
| 26 no boteco | macio | 408.932 | 45 | 0,54 (0,42 a 0,70) | 3,97 (3,86 a 4,35) | 4,44 (4,24 a 4,82) |
| 26 no boteco | facetado | 181.692 | 45 | 0,48 (0,36 a 0,88) | 3,60 (3,39 a 3,65) | 4,00 (3,72 a 4,12) |
| 26 no boteco | facetado com sangue | 183.672 | 46 | 0,50 (0,44 a 0,58) | 3,58 (3,42 a 3,88) | 4,00 (3,86 a 4,36) |
| 250 no pátio | macio | 3.705.818 | 37 | 1,46 (1,34 a 1,66) | 9,58 (9,50 a 9,69) | 10,48 (10,30 a 10,74) |
| 250 no pátio | facetado | 1.520.818 | 37 | 1,26 (1,20 a 1,76) | 5,11 (4,99 a 5,38) | 6,02 (5,74 a 6,30) |
| 250 no pátio | facetado com sangue | 1.522.798 | 38 | 1,34 (1,26 a 1,38) | 5,11 (5,09 a 5,15) | 5,96 (5,86 a 6,10) |
| 1000 no pátio | macio | 14.690.310 | 38 | 5,50 (5,40 a 6,04) | 29,71 (29,56 a 29,75) | 32,40 (32,32 a 32,58) |
| 1000 no pátio | facetado | 5.950.654 | 38 | 5,86 (5,70 a 6,02) | 13,55 (13,45 a 13,61) | 16,14 (15,94 a 16,24) |
| 1000 no pátio | facetado com sangue | 5.952.634 | 39 | 5,70 (5,58 a 5,74) | 13,62 (13,59 a 13,67) | 16,18 (16,12 a 16,24) |

Os tempos são a mediana de 6 blocos. Entre parênteses, o bloco mais rápido e o mais lento.

- A cena é **a mesma** nas três linhas de cada grupo: a simulação para depois de 1.800 passos, e só a aparência é trocada. Móveis, cenário, luz, câmera, poses e mortos não mudam. A diferença vem só do modelo.
- Os blocos se alternam e a ordem se inverte a cada rodada, para o ritmo da placa não favorecer um lado.
- "Facetado com sangue" tem o chão com 220 marcas, o limite do jogo.
- Cada triângulo de morador conta duas vezes, porque a sombra é um segundo desenho.
- Nada aqui inclui a simulação. Para o quadro inteiro, veja [RESULTADOS.md](RESULTADOS.md). Os números da v2 estão em [v2/](v2/RESULTADOS.md).
