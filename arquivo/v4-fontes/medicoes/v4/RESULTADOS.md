# Medições de desempenho

Gerado por `npm run medir` em 2026-12-22. Os dados completos estão em `navegador.json` e `node.json`. Os números da versão 3 continuam em [../RESULTADOS.md](../RESULTADOS.md).

- Processador: AMD Ryzen 5 5600G with Radeon Graphics, 28 GB de memória, Windows 11 Pro (10.0.26300)
- Placa de vídeo informada pelo navegador: ANGLE (AMD, AMD Radeon(TM) Graphics (0x00001638) Direct3D11 vs_5_0 ps_5_0, D3D11)
- Navegador: Edg 159.0.0.0, sem janela, com placa de vídeo. Node v24.14.1
- Tela da medição: 1920×1080 fixos, com suavização e sombras, sem qualidade dinâmica

Todos os tempos estão em milissegundos, no formato **mediana / p95**.

## Simulação e desenho no navegador

| Moradores simulados | Simulação, por passo | Desenho, processador | Desenho, placa | Desenho até a placa terminar | Simulação + desenho até a placa terminar |
| --- | --- | --- | --- | --- | --- |
| 26 no boteco | 0,05 / 0,08 | 0,50 / 0,66 | 3,41 / 3,75 | 3,82 / 4,18 | 4,22 / 4,62 |
| 120 no quarteirão, inteiro no quadro | 0,57 / 0,83 | 1,16 / 1,64 | 2,89 / 3,10 | 3,48 / 3,82 | 3,94 / 4,62 |
| 120 no quarteirão, de perto | 0,55 / 0,90 | 0,84 / 1,10 | 3,45 / 3,66 | 4,02 / 4,28 | 4,56 / 5,12 |
| 26 no pátio | 0,03 / 0,06 | 0,32 / 0,40 | 2,20 / 2,33 | 2,52 / 2,66 | 2,58 / 2,78 |
| 50 no pátio | 0,07 / 0,11 | 0,44 / 0,52 | 1,95 / 2,13 | 2,30 / 2,48 | 2,52 / 2,90 |
| 100 no pátio | 0,19 / 0,28 | 0,70 / 1,00 | 2,84 / 3,20 | 3,34 / 3,70 | 3,42 / 3,70 |
| 250 no pátio | 0,50 / 0,64 | 1,26 / 1,94 | 3,37 / 3,43 | 4,16 / 4,44 | 4,70 / 4,98 |
| 500 no pátio | 1,18 / 1,36 | 2,98 / 3,88 | 4,79 / 5,23 | 6,16 / 6,74 | 7,42 / 8,50 |
| 1000 no pátio | 3,35 / 3,87 | 6,72 / 7,18 | 7,41 / 8,36 | 10,30 / 11,34 | 13,90 / 15,02 |

| Moradores simulados | Brigando, em média | Chamadas de desenho | Triângulos | Memória do JavaScript (MB) |
| --- | --- | --- | --- | --- |
| 26 no boteco | 2,6 | 47 | 181.692 | 23 |
| 120 no quarteirão, inteiro no quadro | 3,1 | 105 | 354.570 | 23 |
| 120 no quarteirão, de perto | 3,1 | 78 | 323.018 | 23 |
| 26 no pátio | 2,6 | 34 | 152.764 | 23 |
| 50 no pátio | 5,3 | 35 | 114.716 | 23 |
| 100 no pátio | 10,6 | 36 | 225.062 | 23 |
| 250 no pátio | 21,7 | 37 | 570.802 | 23 |
| 500 no pátio | 34,6 | 37 | 1.145.650 | 23 |
| 1000 no pátio | 82,6 | 38 | 2.255.806 | 23 |

## Bonecos só desenhados

Aqui ninguém decide nada. São cópias paradas, com os móveis do pátio em volta. Este número **não** é a quantidade de moradores que o jogo aguenta.

| Bonecos | Desenho, processador | Desenho, placa | Até a placa terminar | Triângulos |
| --- | --- | --- | --- | --- |
| 1.000 | 6,08 / 6,48 | 7,08 / 7,20 | 9,44 / 9,66 | 2.251.042 |
| 2.500 | 13,80 / 14,34 | 12,71 / 12,79 | 26,94 / 27,40 | 5.616.194 |

## Simulação no Node, sem navegador

Faixa entre 3 rodadas diferentes (sementes 8, 3, 21).

| Moradores simulados | Mediana por passo | p95 por passo | Brigando, em média | Memória do mundo (MB) |
| --- | --- | --- | --- | --- |
| 26 no boteco | 0,059 a 0,075 | 0,085 a 0,117 | 1,7 | 1,3 |
| 120 no quarteirão, inteiro no quadro | 0,600 a 0,716 | 0,957 a 1,154 | 2,8 | 1,5 |
| 120 no quarteirão, de perto | 0,545 a 0,630 | 0,922 a 1,101 | 2,8 | 0,6 |
| 26 no pátio | 0,047 a 0,050 | 0,068 a 0,080 | 1,7 | -0,6 |
| 50 no pátio | 0,098 a 0,125 | 0,140 a 0,192 | 4,2 | 0,3 |
| 100 no pátio | 0,241 a 0,264 | 0,316 a 0,383 | 10,1 | 0,5 |
| 250 no pátio | 0,672 a 0,715 | 0,798 a 0,861 | 18,9 | 1,7 |
| 500 no pátio | 1,511 a 1,686 | 1,811 a 1,852 | 37,8 | 2,3 |
| 1000 no pátio | 3,944 a 4,584 | 4,521 a 5,205 | 79,9 | 4,6 |

## Como foi medido

1. Cada carga começa com 1800 passos descartados. Eles aquecem o código e levam a rodada até a confusão.
2. **Simulação:** 60 lotes de 20 passos de 1/60 s, um atrás do outro, sem desenhar e sem esperar o monitor. Cada lote é uma amostra. No navegador a semente é 8.
3. **Desenho:** o mundo fica congelado e a mesma cena é preparada e desenhada em 30 lotes de 5 quadros, depois de 20 quadros descartados.
   - *Processador* é o tempo para atualizar os bonecos e enviar os comandos.
   - *Placa* vem do relógio da própria placa (`EXT_disjoint_timer_query_webgl2`). Sem essa extensão, o relatório diz "indisponível".
   - *Até a placa terminar* inclui a leitura de um pixel no fim do lote, que obriga a placa a concluir tudo.
4. **Simulação + desenho:** cada quadro avança um passo e desenha, com a mesma leitura no fim.
5. O quarteirão usa os ajustes de fábrica, com 120 moradores. "De perto" mostra 9 m de altura em volta da briga. O pátio repete o salão do boteco, com até 26 moradores, 8 mesas e uma desavença por salão. A densidade se mantém e todos os moradores são simulados de verdade.

## Limites destes números

- **Não são quadros por segundo.** O monitor mostra no máximo o seu próprio ritmo, por mais rápido que o jogo seja. Num monitor de 75 Hz cabe um quadro a cada 13,3 ms.
- Não divida 1000 pelo tempo de processador: ele ignora a placa. A coluna mais próxima do custo inteiro é a última da primeira tabela. Ela também não inclui a montagem da página pelo navegador.
- Processador e placa trabalham em paralelo no jogo. A leitura no fim do lote impede parte disso, então "até a placa terminar" tende a ser pessimista.
- Cada amostra é a média de um lote. Um engasgo de um quadro só aparece diluído. O relógio da página avança de 0,100 em 0,100 ms, por isso a medida é por lote.
- A placa muda de velocidade conforme o uso. Lotes curtos com pausas podem pegá-la em ritmo baixo.
- A memória do JavaScript no navegador é arredondada e atualizada de tempos em tempos, então pode repetir o mesmo valor em todas as cargas. Para comparar cargas use a coluna do Node, que mede só o mundo simulado. A memória da placa não está disponível.
- Valem para esta máquina, esta versão e esta cena.
