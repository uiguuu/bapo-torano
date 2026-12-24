# Medições de desempenho

Gerado por `npm run medir` em 2026-12-22. Os dados completos estão em `navegador.json` e `node.json`.

- Processador: AMD Ryzen 5 5600G with Radeon Graphics, 28 GB de memória, Windows 11 Pro (10.0.26300)
- Placa de vídeo informada pelo navegador: ANGLE (AMD, AMD Radeon(TM) Graphics (0x00001638) Direct3D11 vs_5_0 ps_5_0, D3D11)
- Navegador: Edg 159.0.0.0, sem janela, com placa de vídeo. Node v24.14.1
- Tela da medição: 1920×1080 fixos, com suavização e sombras, sem qualidade dinâmica

Todos os tempos estão em milissegundos, no formato **mediana / p95**.

## Simulação e desenho no navegador

| Moradores simulados | Simulação, por passo | Desenho, processador | Desenho, placa | Desenho até a placa terminar | Simulação + desenho até a placa terminar |
| --- | --- | --- | --- | --- | --- |
| 26 no boteco | 0,05 / 0,09 | 0,64 / 1,36 | 3,55 / 4,19 | 3,96 / 4,98 | 4,18 / 4,36 |
| 26 no pátio | 0,03 / 0,06 | 0,36 / 0,44 | 2,19 / 2,36 | 2,50 / 2,74 | 2,56 / 2,78 |
| 50 no pátio | 0,07 / 0,10 | 0,44 / 0,52 | 2,32 / 2,50 | 2,66 / 2,92 | 2,82 / 3,06 |
| 100 no pátio | 0,17 / 0,27 | 0,64 / 0,74 | 3,52 / 3,66 | 3,96 / 4,16 | 4,10 / 4,26 |
| 250 no pátio | 0,46 / 0,67 | 1,22 / 1,46 | 5,05 / 5,17 | 5,84 / 6,08 | 6,24 / 6,72 |
| 500 no pátio | 1,20 / 1,40 | 2,54 / 3,36 | 8,03 / 8,17 | 9,40 / 9,76 | 10,18 / 11,84 |
| 1000 no pátio | 3,29 / 3,83 | 6,02 / 6,40 | 13,48 / 13,61 | 16,02 / 17,08 | 17,88 / 19,38 |

| Moradores simulados | Brigando, em média | Chamadas de desenho | Triângulos | Memória do JavaScript (MB) |
| --- | --- | --- | --- | --- |
| 26 no boteco | 2,6 | 45 | 181.692 | 21 |
| 26 no pátio | 2,6 | 34 | 152.764 | 21 |
| 50 no pátio | 5,3 | 35 | 304.540 | 21 |
| 100 no pátio | 10,6 | 36 | 602.470 | 21 |
| 250 no pátio | 21,7 | 37 | 1.520.818 | 21 |
| 500 no pátio | 34,6 | 37 | 3.043.218 | 21 |
| 1000 no pátio | 82,6 | 38 | 5.950.654 | 21 |

## Bonecos só desenhados

Aqui ninguém decide nada. São cópias paradas, com os móveis do pátio em volta. Este número **não** é a quantidade de moradores que o jogo aguenta.

| Bonecos | Desenho, processador | Desenho, placa | Até a placa terminar | Triângulos |
| --- | --- | --- | --- | --- |
| 1.000 | 5,62 / 5,80 | 13,40 / 13,51 | 15,82 / 16,68 | 5.961.346 |
| 2.500 | 13,48 / 13,76 | 28,86 / 29,04 | 34,38 / 36,96 | 14.844.386 |

## Simulação no Node, sem navegador

Faixa entre 3 rodadas diferentes (sementes 8, 3, 21).

| Moradores simulados | Mediana por passo | p95 por passo | Brigando, em média | Memória do mundo (MB) |
| --- | --- | --- | --- | --- |
| 26 no boteco | 0,056 a 0,074 | 0,080 a 0,140 | 1,7 | 1,2 |
| 26 no pátio | 0,042 a 0,062 | 0,053 a 0,099 | 1,7 | 0,4 |
| 50 no pátio | 0,102 a 0,127 | 0,143 a 0,205 | 4,2 | 0,4 |
| 100 no pátio | 0,240 a 0,268 | 0,326 a 0,396 | 10,1 | 0,5 |
| 250 no pátio | 0,694 a 0,718 | 0,888 a 0,948 | 18,9 | 1,6 |
| 500 no pátio | 1,521 a 1,763 | 1,688 a 2,004 | 37,8 | 2,3 |
| 1000 no pátio | 3,968 a 4,583 | 4,536 a 5,086 | 79,9 | 4,8 |

## Como foi medido

1. Cada carga começa com 1800 passos descartados. Eles aquecem o código e levam a rodada até a confusão.
2. **Simulação:** 60 lotes de 20 passos de 1/60 s, um atrás do outro, sem desenhar e sem esperar o monitor. Cada lote é uma amostra. No navegador a semente é 8.
3. **Desenho:** o mundo fica congelado e a mesma cena é preparada e desenhada em 30 lotes de 5 quadros, depois de 20 quadros descartados.
   - *Processador* é o tempo para atualizar os bonecos e enviar os comandos.
   - *Placa* vem do relógio da própria placa (`EXT_disjoint_timer_query_webgl2`). Sem essa extensão, o relatório diz "indisponível".
   - *Até a placa terminar* inclui a leitura de um pixel no fim do lote, que obriga a placa a concluir tudo.
4. **Simulação + desenho:** cada quadro avança um passo e desenha, com a mesma leitura no fim.
5. O pátio repete o salão do boteco, com até 26 moradores, 8 mesas e uma desavença por salão. A densidade se mantém e todos os moradores são simulados de verdade.

## Limites destes números

- **Não são quadros por segundo.** O monitor mostra no máximo o seu próprio ritmo, por mais rápido que o jogo seja. Num monitor de 75 Hz cabe um quadro a cada 13,3 ms.
- Não divida 1000 pelo tempo de processador: ele ignora a placa. A coluna mais próxima do custo inteiro é a última da primeira tabela. Ela também não inclui a montagem da página pelo navegador.
- Processador e placa trabalham em paralelo no jogo. A leitura no fim do lote impede parte disso, então "até a placa terminar" tende a ser pessimista.
- Cada amostra é a média de um lote. Um engasgo de um quadro só aparece diluído. O relógio da página avança de 0,100 em 0,100 ms, por isso a medida é por lote.
- A placa muda de velocidade conforme o uso. Lotes curtos com pausas podem pegá-la em ritmo baixo.
- A memória do JavaScript no navegador é arredondada e atualizada de tempos em tempos, então pode repetir o mesmo valor em todas as cargas. Para comparar cargas use a coluna do Node, que mede só o mundo simulado. A memória da placa não está disponível.
- Valem para esta máquina, esta versão e esta cena.
