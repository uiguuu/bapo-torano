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
| 26 no boteco | 0,06 / 0,10 | 0,56 / 0,74 | 4,09 / 4,19 | 4,50 / 4,62 | 4,66 / 4,92 |
| 26 no pátio | 0,05 / 0,07 | 0,34 / 0,48 | 2,78 / 2,98 | 3,12 / 3,32 | 3,20 / 3,36 |
| 50 no pátio | 0,14 / 0,28 | 0,44 / 0,60 | 3,44 / 3,65 | 3,80 / 4,02 | 3,96 / 4,26 |
| 100 no pátio | 0,20 / 0,29 | 0,76 / 1,02 | 5,54 / 5,83 | 6,10 / 6,50 | 6,08 / 6,30 |
| 250 no pátio | 0,45 / 0,55 | 1,24 / 1,52 | 9,64 / 9,80 | 10,50 / 10,70 | 10,70 / 11,22 |
| 500 no pátio | 1,03 / 1,15 | 2,54 / 3,56 | 16,72 / 16,91 | 18,18 / 18,60 | 18,68 / 19,30 |
| 1000 no pátio | 3,00 / 3,35 | 5,66 / 6,66 | 29,33 / 29,50 | 31,98 / 32,94 | 33,48 / 35,44 |

| Moradores simulados | Brigando, em média | Chamadas de desenho | Triângulos | Memória do JavaScript (MB) |
| --- | --- | --- | --- | --- |
| 26 no boteco | 2,2 | 45 | 408.932 | 25 |
| 26 no pátio | 2,2 | 34 | 380.004 | 25 |
| 50 no pátio | 7,1 | 35 | 740.952 | 25 |
| 100 no pátio | 11,6 | 37 | 1.476.534 | 25 |
| 250 no pátio | 22,4 | 37 | 3.705.818 | 25 |
| 500 no pátio | 34,4 | 35 | 7.414.514 | 25 |
| 1000 no pátio | 92,4 | 37 | 14.692.466 | 25 |

## Bonecos só desenhados

Aqui ninguém decide nada. São cópias paradas, com os móveis do pátio em volta. Este número **não** é a quantidade de moradores que o jogo aguenta.

| Bonecos | Desenho, processador | Desenho, placa | Até a placa terminar | Triângulos |
| --- | --- | --- | --- | --- |
| 1.000 | 5,26 / 5,88 | 29,54 / 29,71 | 32,06 / 33,16 | 14.701.346 |
| 2.500 | 13,60 / 14,10 | 67,29 / 67,63 | 73,18 / 75,66 | 36.694.386 |

## Simulação no Node, sem navegador

Faixa entre 3 rodadas diferentes (sementes 8, 3, 21).

| Moradores simulados | Mediana por passo | p95 por passo | Brigando, em média | Memória do mundo (MB) |
| --- | --- | --- | --- | --- |
| 26 no boteco | 0,093 a 0,105 | 0,164 a 0,185 | 2,8 | 1,2 |
| 26 no pátio | 0,048 a 0,058 | 0,076 a 0,106 | 2,8 | 0,2 |
| 50 no pátio | 0,097 a 0,210 | 0,140 a 0,400 | 5,0 | 0,3 |
| 100 no pátio | 0,272 a 0,279 | 0,410 a 0,477 | 10,3 | 0,6 |
| 250 no pátio | 0,680 a 0,765 | 0,854 a 1,017 | 20,6 | 1,4 |
| 500 no pátio | 1,414 a 1,719 | 1,575 a 1,972 | 37,5 | 2,0 |
| 1000 no pátio | 3,774 a 3,980 | 4,711 a 5,464 | 82,2 | 4,7 |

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
