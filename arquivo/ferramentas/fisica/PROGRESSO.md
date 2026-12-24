# Laboratório de física: progresso

**Regra:** só se escreve dentro de `fisica/`. O resto do projeto é só leitura. Não publicar.

## Situação: entregue em 23 de dezembro de 2026
1. [x] Base e arquivo único offline
2. [x] Bapinho articulado e escadaria
3. [x] Pilhas e prateleiras
4. [x] Vidro, parede e laje
5. [x] Batida de carros e incêndio
6. [x] Tela, controles, diagnóstico, celular e pixel art
7. [x] Testes, capturas, benchmark e relatório

## Último marco válido
`Laboratorio.html` gerado por `npm run build`, com 122 testes da simulação e os testes de navegador passando.

## Arquivos
- `README.md`: uso, comandos e organização. `RELATORIO.md`: custos, limites e integração.
- `src/`: `fisica`, `cenas`, `desenho`, `ui` e `do-jogo` (cópias exatas, trazidas por `copiar-do-jogo.mjs`).
- `testes/`, `capturas/`, `medicoes/`. `saidas/` é rascunho e pode ser apagada.

## Decisões
- Motor Rapier 3D 0.21, versão determinística, Apache-2.0, embutido. As versões comum e SIMD servem só ao benchmark.
- A simulação não conhece tela. Reiniciar recria o mundo; repetir refaz os mesmos comandos nos mesmos passos.
- Parede, laje e vidro são pedaços ligados por emendas, com âncoras e carga.
- Boneco entalado solta os músculos em vez de dormir à força: forçar o sono com as juntas tensas fazia a pilha saltar.
- A câmera desloca a posição, não o enquadramento, porque o pixel art do jogo exige enquadramento simétrico.

## Próximo passo de retomada
Nada pendente. Depois que Igor jogar, o passo sugerido é levar o tombo da escada para o jogo como ilha temporária, descrito em `RELATORIO.md`.
