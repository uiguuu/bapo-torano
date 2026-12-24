# Bapo Torano

Jogo de navegador para a comunidade da live do Felps: um bairro brasileiro em miniatura, pixel art, com Bapinhos rosa que brigam sozinhos enquanto o chat assiste. TypeScript + Three.js + Vite, num HTML único que funciona sem internet.

Primeira vez aqui? Leia `HANDOFF.md`, depois `GAME_DESIGN.md` e `boteco/README.md`.

## Falar com o Igor

- Português do Brasil, respostas curtas e simples. Ele não quer jargão nem relatório comprido.
- Ele prefere conversar enquanto subagentes fazem o trabalho pesado (Opus 5.6, effort high). Só um agente por vez em `boteco/`.
- Não proponha conteúdo novo sem ele pedir.

## O que ele decidiu

- **Simples de usar.** O mínimo de atrito possível. Ferramenta de teste fica só no código, sem tela.
- **Sem cringe.** Nada de meme, gíria forçada, trocadilho ou texto tentando ser engraçado. Nomes e placas que existiriam num bairro de verdade. A graça vem da briga.
- **Régua para ideias:** dá para ver na live, no meio de 1000 Bapinhos? É leve? Mantém o determinismo?
- **1000 Bapinhos a 60 FPS**, também em computador mais fraco que o dele (Ryzen 5 5600G, sem placa dedicada). O limite de FPS é escolha da pessoa.
- **Bonecos em 12 quadros por segundo**, com a câmera lisa.
- **Mapas por receita.** Bairro e estabelecimentos são procedurais. Sem editor manual e sem segundo andar (uma altura por ponto do mapa).
- **Visual** de letreiro, plaquinha, lousa e cartaz, em pixel art. Nada com cara de painel de aplicativo.
- **Pode quebrar e refazer.** Ninguém viu o jogo ainda, e o resultado das rodadas pode mudar entre versões. Dentro de uma versão, o mesmo código dá sempre a mesma rodada.
- **Nada de publicar** (GitHub Pages, repositório público) sem ele pedir. O jogo precisa continuar compatível com o Pages.
- Bapinhos percebem briga de costas ("eles escutam"); móvel e carro não tapam a visão. Está certo assim.

## Pastas

| Pasta | O que é |
| --- | --- |
| `boteco/` | O código do jogo. `npm ci`, `npm run build`, `npm test` |
| `mapa-novo/` | Cópia do jogo com o mapa para 1000, ainda por juntar. Veja `PROGRESSO.md` e `INTEGRAR.md` |
| `propostas/` | Imagens aprovadas do visual e a primeira otimização |
| `biblioteca-v2/`, `personalizacao/` | Lugares e roupas. Referência; fora do jogo |
| `arquivo/` | Versões antigas e ferramentas aposentadas. Não edite |

## Código

- Nomes em português, no máximo 220 linhas por arquivo, linhas legíveis.
- `src/sim` não conhece tela, relógio nem `Math.random`; use `sim/contas.ts` para seno, raiz e afins. `testes/arquitetura.test.ts` confere.
- `.gitattributes` desliga a conversão de fim de linha: `testes/preservado.ts` compara os arquivos antigos byte por byte.

## Na nuvem

Os testes de navegador abrem o Edge com a placa de vídeo do Windows (`boteco/testes/navegador/abrir.mjs`). Em Linux, use o Chromium do Playwright com desenho por software. Serve para ver se funciona e tirar fotos. **FPS e requisito mínimo só podem ser medidos no PC do Igor.**
