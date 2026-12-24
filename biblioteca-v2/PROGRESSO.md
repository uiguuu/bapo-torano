# Progresso da Biblioteca v2

**Pasta de trabalho:** só `biblioteca-v2/`. A v1, o editor e o jogo não são alterados.

## Plano
1. [x] Copiar fontes e configs da v1, instalar dependências, provar a base (18 testes, JSON idêntico ao da v1).
2. [x] Lote 1: hospital, delegacia, bombeiros, restaurante.
3. [x] Lote 2: hotel, igreja, cinema, escola-de-samba.
4. [x] Lote 3: banco, construcao, condominio, estacionamento.
5. [x] Lote 4: lava-jato, salao-de-festas, arena-de-luta, eletronicos.
6. [x] Lote 5: pet-shop, sorveteria, loja-de-moveis, terminal-de-onibus.
7. [x] Catálogo v2 com filtro e exportação por categoria, `Catalogo-v2.html`.
8. [x] Prova no `editor/Editor.html`, trajetos, ida e volta, capturas, README.

## Último marco válido
Entrega completa: 30 lugares e 186 avulsos (os 10 lugares e 56 avulsos da v1 idênticos), 40 testes passando, catálogo com filtro e exportação por categoria.
No `editor/Editor.html`: 216 módulos aceitos, 731 trajetos chegam a todos os pontos de rotina, nenhum aviso, ida e volta idêntica. O mesmo passou no `editor-v2/Editor-v2.html` de 23/12/2026, ainda em construção.
Saídas das provas em `resultados/`, imagens em `capturas/`.

Limite conhecido: com os 30 lugares importados, o botão Guardar do editor não cabe no espaço do navegador. Exportar funciona.

## Próximo passo
Nada pendente nesta frente. Não foi publicado nem configurado nenhum deploy.

## Como continuar
Cada lugar é um arquivo em `src/modulos/`, registrado em `src/modulos/todos.ts`. Móveis novos em `src/mobiliario/`, avulsos em `src/modulos/elementos-novos.ts`.
Depois de cada mudança: `sh testes/lote.sh`, `npm run build` e, em paralelo, `npm run navegador` e `npm run editor`. Para provar outro editor: `EDITOR_HTML=../../arquivo/ferramentas/editor-v2/Editor-v2.html node testes/editor.mjs`.
