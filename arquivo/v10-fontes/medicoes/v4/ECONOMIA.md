# Desenho antes e depois

Gerado por `npm run economia` em 2026-12-22, na placa ANGLE (AMD, AMD Radeon(TM) Graphics (0x00001638) Direct3D11 vs_5_0 ps_5_0, D3D11), em 1920×1080, com sombras e suavização. A simulação fica parada: aqui só entra o desenho.

| Cena | Versão | Triângulos | Chamadas | Processador, ms | Placa, ms | Quadro até a placa terminar, ms |
| --- | --- | --- | --- | --- | --- | --- |
| 26 no boteco | antes | 181.692 | 47 | 0,46 (0,40 a 0,72) | 3,37 (3,31 a 3,50) | 3,72 (3,66 a 4,00) |
| 26 no boteco | depois | 181.692 | 47 | 0,44 (0,38 a 0,54) | 3,35 (3,31 a 3,46) | 3,72 (3,66 a 3,86) |
| 120 no quarteirão, inteiro no quadro | antes | 542.154 | 105 | 1,08 (1,00 a 1,18) | 3,20 (3,13 a 3,24) | 3,80 (3,68 a 3,84) |
| 120 no quarteirão, inteiro no quadro | depois | 354.570 | 105 | 1,06 (1,02 a 1,42) | 2,86 (2,77 a 2,93) | 3,40 (3,32 a 3,54) |
| 120 no quarteirão, de perto | antes | 533.922 | 78 | 0,82 (0,82 a 0,86) | 3,69 (3,61 a 3,71) | 4,22 (4,14 a 4,28) |
| 120 no quarteirão, de perto | depois | 323.018 | 78 | 0,76 (0,72 a 0,78) | 3,29 (3,27 a 3,36) | 3,80 (3,74 a 3,90) |
| 250 no pátio | antes | 1.520.818 | 37 | 1,20 (1,18 a 1,22) | 5,04 (4,99 a 5,07) | 5,82 (5,78 a 5,86) |
| 250 no pátio | depois | 570.802 | 37 | 1,24 (1,16 a 1,48) | 3,32 (3,29 a 3,35) | 4,08 (4,00 a 4,22) |
| 1000 no pátio | antes | 5.950.654 | 38 | 6,50 (5,98 a 6,70) | 13,70 (13,54 a 13,78) | 16,38 (16,24 a 16,86) |
| 1000 no pátio | depois | 2.255.806 | 38 | 7,06 (6,42 a 7,16) | 7,74 (7,25 a 7,89) | 10,50 (10,26 a 10,62) |

Os tempos são a mediana de 6 blocos, com o mais rápido e o mais lento entre parênteses. Antes e depois se alternam na mesma cena, e a ordem se inverte a cada rodada, para o ritmo da placa não favorecer um lado.

O que mudou:

1. **Móveis de longe** usam caixas retas e menos lados quando um metro ocupa menos de 60 pixels. A borda arredondada teria menos de um pixel ali. De perto, o móvel é o mesmo de antes.
2. **O que está fora do quadro** não é enviado para a placa, nem para a sombra. Há uma folga de 2,6 m para sombras compridas e corpos no ar.
3. **Lotes vazios** não gastam mais chamada.

## Quanto custa o pixel art

A mesma cena parada, no tamanho médio de pixel.

| Cena | Estilo | Processador, ms | Placa, ms | Quadro até a placa terminar, ms |
| --- | --- | --- | --- | --- |
| 26 no boteco | original | 0,44 (0,38 a 0,54) | 3,35 (3,31 a 3,46) | 3,72 (3,66 a 3,86) |
| 26 no boteco | pixel art | 0,70 (0,60 a 0,84) | 2,07 (2,00 a 2,12) | 2,50 (2,46 a 2,56) |
| 120 no quarteirão, inteiro no quadro | original | 1,06 (1,02 a 1,42) | 2,86 (2,77 a 2,93) | 3,40 (3,32 a 3,54) |
| 120 no quarteirão, inteiro no quadro | pixel art | 1,60 (1,46 a 1,68) | 2,46 (2,43 a 2,53) | 3,12 (3,04 a 3,22) |
| 120 no quarteirão, de perto | original | 0,76 (0,72 a 0,78) | 3,29 (3,27 a 3,36) | 3,80 (3,74 a 3,90) |
| 120 no quarteirão, de perto | pixel art | 1,08 (1,04 a 1,24) | 2,21 (2,17 a 2,26) | 2,72 (2,70 a 2,80) |
| 250 no pátio | original | 1,24 (1,16 a 1,48) | 3,32 (3,29 a 3,35) | 4,08 (4,00 a 4,22) |
| 250 no pátio | pixel art | 1,30 (1,24 a 1,34) | 3,08 (3,05 a 3,14) | 3,88 (3,86 a 3,88) |
| 1000 no pátio | original | 7,06 (6,42 a 7,16) | 7,74 (7,25 a 7,89) | 10,50 (10,26 a 10,62) |
| 1000 no pátio | pixel art | 6,50 (6,30 a 7,14) | 8,74 (8,43 a 8,81) | 11,52 (10,98 a 12,00) |

O pixel art percorre a cena duas vezes, uma para as cores e outra para saber de quem é cada pixel, mas preenche nove vezes menos pontos.

Nada disso toca na simulação. Estes tempos não são quadros por segundo: o monitor mostra no máximo o próprio ritmo.
