# Handoff · Bapo Torano

Escrito em 25/12/2026. Pode ter mudado: confira o estado do repositório e dos arquivos antes de agir.

As decisões do Igor e o jeito de falar com ele estão em `CLAUDE.md`. Leia primeiro.

## Situação

O trabalho está na branch `claude/epic-thompson-4k900z`, no repositório privado. Ainda não foi para a `main`. **Ao juntar, não use squash:** o comando de comparar versões lê os commits `4e68c59` e `3acc854` do histórico.

- **Jogo atual:** `Ladeira-v11.html`, feito de `boteco/`. Tem o visual novo, o desenho mais leve e a Vila São Jorge.
- **Ladeira:** continua sendo o mapa que abre sozinho.
- **Vila São Jorge, para 1000:** abre por endereço, `Ladeira-v11.html#mapa=vila&rodada=1`. O bairro e os interiores mudam a cada rodada.
- **`mapa-novo/`:** já foi todo levado para `boteco/`. Ficou só como registro.

## Pronto

1. Vila junta ao jogo, com bairro sorteado e consertos.
2. Vila conferida: rodadas até o fim, mesma rodada no Node e no navegador, telas com 1000 pessoas e com 2000 nomes do chat, câmera automática.
3. Desenho mais leve: tela inicial antes de tudo, Bapinho simples de longe, sombra guardada e ajuste automático para PC fraco.
4. Todos os testes no código final. Resultados em `boteco/PROGRESSO-V11.md`.
5. Limpeza da arquitetura: saíram do código as regras de versões antigas e os mapas boteco, quarteirão e pátio, que continuam em `arquivo/`. Endereço antigo abre a Ladeira. A Ladeira agora segue as mesmas regras da Vila, e a cadeira de rodas dela não trava mais.
6. Níveis de 1 a 5 no lugar dos pontos. Regras e tabela em `boteco/README.md`, "Níveis e quem vence".

7. Ficha dos objetos: um objeto novo é uma ficha, um desenho, um nome e o lugar onde aparece. Passo a passo em `boteco/README.md`, "Como criar um objeto novo". O primeiro foi o halter, nas academias da Vila. Pneu, engradado, extintor e botijão de carregar esperam o Igor escolher.

## Falta

**Só dá para fazer no PC do Igor:** FPS real com 1000, tempos da placa e, com isso, o requisito mínimo para 1000 a 60 FPS. Separar o que foi medido do que é chute, com um número para quem só assiste e outro para quem transmite com OBS. Feche o resto e rode, em `boteco/`, `npm run comparar-versoes`: ele mede a V10, a primeira V11 e a atual e diz quantas vezes melhorou. Confira também o tempo até poder jogar, que na nuvem não melhorou (cerca de 1,2 vez o da V10).

Também falta alguém olhar em movimento, num monitor de verdade: carro andando e capotamento com os bonecos em 12 quadros, o limite de FPS e o ritmo da câmera automática na Vila, que agora troca mais de cena. Como acalmar está em `boteco/PROGRESSO-V11.md`.

## Espera resposta dele

- A Vila vira o mapa que abre sozinho, com a Ladeira só por link?
- "Tudo tranquilo. Por enquanto." (Início), "Turma do deixa disso" (ficha) e os bombeiros "Cabo Esguicho" e "Soldado Brasa" são cringe?
- Ele disse que tem muita coisa que quer mudar no jogo, mas ainda não contou o quê.

Um botão de sortear bairro já foi sugerido. Não fazer sem ele pedir.

## Como começar

`cd boteco && npm ci && npm run build`, e depois `npm test`. As fotos dos testes não vão para o repositório. As imagens aprovadas do visual estão em `propostas/visual-1/`.
