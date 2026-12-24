# Progresso · Guarda-roupa dos Bapinhos

Frente independente. Toda escrita fica em `personalizacao/`. O jogo principal não é alterado.

## Plano
1. [x] Copiar o corpo e as poses do Bapinho (`node ferramentas/sincronizar.mjs`, cópia em `src/original/`).
2. [x] Encaixes, juntas e catálogo: 95 peças em `src/pecas/`, todas vistas na folha de prova.
3. [x] Conferência de encaixe sem navegador (`node testes/encaixe.ts`): pele, cabelo sob chapéu, olhos, movimento.
4. [x] Interface: `index.html`, `src/main.ts`, `src/ui/`, cenário em `src/cena/`.
5. [x] Tirar, restaurar, aleatório, favoritos, exportar/importar, pixel art, vitrine com vários moradores.
6. [x] Testes automáticos, navegador offline, medições, capturas.
7. [x] README.md e CONTRATO.md.

## Último marco válido
Tudo entregue: `Guarda-roupa.html` gerado, 33 de 33 testes (`npm test`) e 21 de 21 usos no navegador (`npm run navegador`). Saídas em `medicoes/`, telas em `capturas/`.

## Próximo passo de retomada
Nenhum pendente nesta frente. A integração ao jogo está descrita em CONTRATO.md e não foi feita.
