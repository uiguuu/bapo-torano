# Rodadas da vila até o fim

Medido em 24/12/2026, das 6h10 às 6h20, no PC do Igor (Ryzen 5 5600G), com contágio 1,25. Comando: `node testes/apoio/rodadas-vila.ts 1-15` e `16-30`.

- Eram para ser 30 sementes. O lote foi parado a pedido: terminaram 6 (1, 2, 3, 16, 17 e 18).
- **Havia outros programas pesados no PC.** Os tempos em `ms/passo` não valem como medida: as sementes 1 e 16 pegaram o processador no limite. Duração, envolvidos e lugares não dependem disso.
- Depois do lote só mudaram o desenho de uma guia, o lote mínimo do restaurante (usado só nos testes) e os testes. As mesmas sementes devem dar as mesmas rodadas.

Colunas: duração; envolvidos; vivos no fim; lugares com briga; focos ao mesmo tempo (mediana/máximo); maior trecho sem golpe; envolvidos a cada minuto; segundo em que os bombeiros desceram; carros queimados; tempo médio por passo.

## Na nuvem, no mesmo dia (Node 24.24)
**Tudo nesta parte é do bairro fixo**, de antes do sorteio. As sementes 20 a 30 ficaram de fora. Nenhum tempo medido na nuvem vale (`ms/passo`, `ms por quadro`).

- `sementes-4-a-15.txt` e `semente-19.txt`: rodadas até o fim, contágio 1,25. O `+` depois da duração quer dizer que a rodada não acabou em 720 s.
- `camera-1-a-6.txt`: `node testes/apoio/camera-vila.ts <semente> 150`, contágio 1,25.
- `camera-variacoes.txt`: a mesma conta com outros números na câmera, em uma cópia, sementes 1 a 3. "perm" é `permanencia`, "urg" é `urgente/urgencia`, "volta" é o crédito dado depois de uma queda, "perto" é `PERTINHO`. "por" diz o motivo de cada troca.
- `fiscal.txt`: rodada inteira com o fiscal, mais a volta no tempo. Volta: de 45 para 70 s e de 150 para 175 s, no mesmo mundo e em um mundo novo.

## Com o bairro sorteado
- `bairro-sorteado-1-a-30.txt`: rodadas até o fim, com o fiscal em cada passo, a câmera e o carro que ficou mais tempo parado. Comando: `node testes/apoio/fiscal-vila.ts 1-30`.
