# Handoff · Bapo Torano

Escrito em 24/12/2026, às 06:26 (horário de Brasília). Tudo aqui era verdade nessa hora, mas pode ter mudado: confira o estado do repositório e dos arquivos antes de agir.

As decisões do Igor e o jeito de falar com ele estão em `CLAUDE.md`. Leia primeiro.

## Situação

O Igor saiu de casa e continua daqui pela nuvem. Os agentes que trabalhavam no PC dele encerraram. Só existe a branch `main`, no repositório privado.

- **Jogo atual:** `Ladeira-v11.html`, feito de `boteco/`. Tem o visual novo aprovado (V10) e parte do desenho mais leve.
- **Mapa para 1000:** Vila São Jorge, em `mapa-novo/`. Funciona, mas ainda está separado do jogo.

## O que o Igor pediu e ainda falta

Pedido dele: criar o mapa para 1000 Bapinhos, fazer as otimizações e, no fim, dizer o requisito mínimo teórico para 1000 a 60 FPS.

1. **Juntar a Vila São Jorge ao jogo.** Passos em `mapa-novo/INTEGRAR.md`. O diff foi ensaiado sobre a V10, e o jogo já está na V11; veja os avisos em `boteco/MUDANCAS-V11.md`. Os arquivos que mais pedem atenção são `camera-automatica.ts` e `palco.ts`.
2. **Conferir o mapa.** Lista em `mapa-novo/PROGRESSO.md`: suíte inteira, mais rodadas até o fim, mesma rodada no Node e no navegador, telas com 1000 pessoas.
3. **Terminar o desenho mais leve.** Lista em `boteco/PROGRESSO-V11.md`: tela inicial antes de tudo, Bapinho simples de longe, sombra mais barata e ajuste automático para PC fraco.
4. **Repetir** `npm test` inteiro e `estabilidade.mjs` na V11. O primeiro deu 130 de 131, com a falha já corrigida; o segundo ficou sem resultado.
5. **Só no PC dele:** FPS real com 1000, tempos da placa e a estimativa do requisito mínimo. Separar o que foi medido do que é chute, com um número para quem só assiste e outro para quem transmite com OBS.

Todos os passos de 1 a 4 podem ser feitos na nuvem, menos as medições de desempenho.

## Sugerido, sem resposta dele

- A Vila virar o mapa que abre por padrão, com a Ladeira só por link. Hoje a Vila só abre por endereço.
- Apagar do código as regras das versões antigas da briga (chaves `briga`, `espalha` e `motoristas`) depois de juntar o mapa, para ficar mais fácil modificar. Isso aposenta parte dos testes de ouro.
- Um botão de sortear bairro. Não fazer sem ele pedir.

## Perguntas para ele

- "Tudo tranquilo. Por enquanto." (Início), "Turma do deixa disso" (ficha) e os bombeiros "Cabo Esguicho" e "Soldado Brasa" são cringe?
- Ele disse que tem muita coisa que quer mudar no jogo, mas ainda não contou o quê.

## Como começar

`cd boteco && npm ci && npm run build`, e depois `npm test` (uns 5 a 9 minutos). As pastas `resultados/`, com fotos e registros dos testes, ficaram só no PC. As imagens aprovadas do visual estão em `propostas/visual-1/`.

## Skills sugeridas

- `run`, para abrir o jogo e ver uma mudança funcionando.
- `code-review`, depois de juntar o mapa.
- `simplify`, na faxina das regras antigas.
