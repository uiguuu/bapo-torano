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
| 26 no boteco | 0,06 / 0,10 | 0,56 / 0,74 | 3,52 / 3,59 | 3,88 / 4,02 | 4,46 / 5,74 |
| 120 na ladeira, inteiro no quadro | 0,30 / 0,56 | 1,48 / 1,82 | 3,66 / 3,76 | 4,32 / 4,62 | 4,56 / 4,84 |
| 120 na ladeira, de perto | 0,25 / 0,41 | 0,90 / 1,14 | 4,41 / 4,61 | 4,94 / 5,12 | 5,28 / 5,74 |
| 120 no quarteirão, inteiro no quadro | 0,68 / 1,00 | 1,10 / 1,44 | 2,96 / 3,10 | 3,50 / 3,78 | 3,98 / 4,34 |
| 120 no quarteirão, de perto | 0,56 / 0,86 | 0,80 / 1,24 | 3,51 / 3,72 | 4,00 / 4,22 | 4,46 / 5,14 |
| 26 no pátio | 0,05 / 0,07 | 0,34 / 0,46 | 2,35 / 2,62 | 2,68 / 2,98 | 2,76 / 3,04 |
| 50 no pátio | 0,11 / 0,17 | 0,48 / 0,68 | 2,08 / 2,23 | 2,46 / 2,60 | 2,52 / 2,74 |
| 100 no pátio | 0,19 / 0,28 | 0,64 / 0,98 | 2,83 / 2,95 | 3,26 / 3,42 | 3,42 / 3,54 |
| 250 no pátio | 0,49 / 0,72 | 1,16 / 1,54 | 3,40 / 3,64 | 4,14 / 4,38 | 4,50 / 4,78 |
| 500 no pátio | 1,23 / 1,38 | 2,54 / 3,02 | 4,86 / 4,96 | 6,14 / 6,34 | 6,94 / 7,60 |
| 1000 no pátio | 3,40 / 3,90 | 6,32 / 6,96 | 7,59 / 8,34 | 10,12 / 11,04 | 13,58 / 14,80 |

| Moradores simulados | Brigando, em média | Chamadas de desenho | Triângulos | Memória do JavaScript (MB) |
| --- | --- | --- | --- | --- |
| 26 no boteco | 2,6 | 47 | 181.692 | 22 |
| 120 na ladeira, inteiro no quadro | 0,5 | 150 | 346.882 | 22 |
| 120 na ladeira, de perto | 0,5 | 96 | 269.608 | 22 |
| 120 no quarteirão, inteiro no quadro | 3,1 | 105 | 354.570 | 22 |
| 120 no quarteirão, de perto | 3,1 | 78 | 323.018 | 22 |
| 26 no pátio | 2,6 | 34 | 152.764 | 22 |
| 50 no pátio | 5,3 | 35 | 114.716 | 22 |
| 100 no pátio | 10,6 | 36 | 225.062 | 22 |
| 250 no pátio | 21,7 | 37 | 570.802 | 22 |
| 500 no pátio | 34,6 | 37 | 1.145.650 | 22 |
| 1000 no pátio | 82,6 | 38 | 2.255.806 | 22 |

## Bonecos só desenhados

Aqui ninguém decide nada. São cópias paradas, com os móveis do pátio em volta. Este número **não** é a quantidade de moradores que o jogo aguenta.

| Bonecos | Desenho, processador | Desenho, placa | Até a placa terminar | Triângulos |
| --- | --- | --- | --- | --- |
| 1.000 | 5,88 / 6,52 | 7,24 / 8,07 | 9,58 / 10,48 | 2.251.042 |
| 2.500 | 13,92 / 14,16 | 12,59 / 12,67 | 26,98 / 27,24 | 5.616.194 |

## Simulação no Node, sem navegador

Faixa entre 3 rodadas diferentes (sementes 8, 3, 21).

| Moradores simulados | Mediana por passo | p95 por passo | Brigando, em média | Memória do mundo (MB) |
| --- | --- | --- | --- | --- |
| 26 no boteco | 0,067 a 0,105 | 0,126 a 0,190 | 1,7 | 1,2 |
| 120 na ladeira, inteiro no quadro | 0,360 a 0,405 | 0,725 a 0,735 | 0,7 | 2,1 |
| 120 na ladeira, de perto | 0,331 a 0,379 | 0,535 a 0,688 | 0,7 | 0,5 |
| 120 no quarteirão, inteiro no quadro | 0,646 a 0,813 | 1,045 a 1,206 | 2,8 | 0,3 |
| 120 no quarteirão, de perto | 0,599 a 0,683 | 0,978 a 1,084 | 2,8 | 0,3 |
| 26 no pátio | 0,047 a 0,055 | 0,078 a 0,100 | 1,7 | -0,7 |
| 50 no pátio | 0,108 a 0,157 | 0,239 a 0,308 | 4,2 | 0,3 |
| 100 no pátio | 0,251 a 0,298 | 0,355 a 0,518 | 10,1 | 0,6 |
| 250 no pátio | 0,721 a 0,744 | 0,918 a 1,095 | 18,9 | 1,7 |
| 500 no pátio | 1,606 a 1,779 | 1,799 a 2,023 | 37,8 | 2,4 |
| 1000 no pátio | 4,141 a 4,359 | 4,586 a 4,959 | 79,9 | 4,4 |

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
