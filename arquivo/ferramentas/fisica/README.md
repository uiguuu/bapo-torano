# Laboratório de física e destruição

Abra `Laboratorio.html` com duplo clique. É um arquivo só, funciona sem internet e também dentro de uma subpasta de site. Nada do jogo atual foi trocado.

## Cenas
| Cena | O que testar |
| --- | --- |
| Escadaria | Bapinho articulado rolando degrau por degrau |
| Pilhas | Engradados, caixotes e outros objetos empilhados |
| Prateleiras | Gôndolas que caem em dominó e perdem os produtos |
| Vidraça | Vidro inteiro que racha a partir do ponto da batida |
| Parede e laje | Casa em pedaços: sem apoio, a laje cede com a caixa-d'água em cima |
| Batida | Carros com suspensão, amassados, peças que soltam e gente arremessada |
| Incêndio na feira | Fogo que passa de um objeto a outro, barracas que desabam e botijões |

## Controles
- **Mouse:** a ferramenta escolhida vale sobre os objetos. Arrastar o fundo gira, botão direito desliza, roda aproxima. No celular, um dedo usa a ferramenta e dois aproximam.
- **Ferramentas (1 a 6):** pegar, empurrar, jogar bola, isqueiro, apagar, explodir.
- **Teclado:** Enter dispara o evento, espaço pausa, ponto avança um passo, R reinicia, T repete, Q e E giram, C centra, F segue a ação, D mostra o desempenho.
- **Repetir** volta ao começo e refaz os mesmos comandos nos mesmos passos, inclusive arrastos.
- **Ajustes** muda a cena e a recomeça. Em "Simulação e aparência" ficam semente, limite de corpos, gravidade, precisão, pixel art e formas de colisão.

## Desenvolvimento
Precisa de Node 24 e do Edge instalado. Rode dentro de `fisica/`:

| Comando | Faz |
| --- | --- |
| `npm install` | instala as dependências aqui dentro |
| `npm run dev` | abre a versão de trabalho |
| `npm run build` | confere os tipos e gera `Laboratorio.html` e `LICENCAS.txt` |
| `npm test` | 122 testes da simulação, sem navegador |
| `npm run navegador` | abre o arquivo final no Edge, sem rede, com mouse, teclado e toque |
| `npm run capturas` | refaz `capturas/` |
| `npm run benchmark` | refaz `medicoes/`; rode sem mais nada aberto |
| `npm run copiar-do-jogo` | traz de novo o Bapinho e o pixel art de `boteco/src` |

## Organização
- `src/fisica/`: a simulação. Não conhece tela e roda sozinha nos testes.
- `src/cenas/`: um arquivo por cena, com seus ajustes.
- `src/desenho/`, `src/ui/`: Three.js, câmera, efeitos e controles.
- `src/do-jogo/`: cópias exatas do jogo. Não edite aqui; um teste acusa diferença.

Custos, limites e como levar para o jogo: [RELATORIO.md](RELATORIO.md).
