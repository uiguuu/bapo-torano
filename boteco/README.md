# Código do jogo

Como o jogo é organizado, quais são as regras e onde mudar cada coisa. A apresentação está no [README principal](../README.md).

## Como as partes se encaixam

```
sim ──► cena ──► jogo ◄── ui, controles
 └──────► medicao ◄── cena
```

- `src/sim/` decide tudo. Anda em passos fixos de 1/60 s, com sorteio por semente, e não conhece a tela. Desenho, câmera e som só leem o que ela produz.
- `sim/mundo.ts` guarda o estado e a ordem do passo. As regras recebem o mundo e ficam uma por arquivo.
- `src/jogo/jogo.ts` liga as partes e não tem regra de jogo.
- Jogo, testes e medição usam o mesmo `Mundo` e o mesmo `Palco`. Não há versão paralela para teste.

`testes/arquitetura.test.ts` falha se uma pasta importar o que não deve, se surgir importação circular ou se um arquivo passar de 220 linhas.

**Contas na simulação:** use `sim/contas.ts` no lugar de `Math.sin`, `Math.cos`, `Math.atan2` e `Math.exp`. Essas funções mudam no último dígito entre navegadores, o que fazia a mesma semente dar outra rodada. O teste acusa se alguém esquecer.

## Comandos

Os testes de navegador usam o Edge e o HTML já empacotado: rode `npm run build` antes.

```
npm run dev           # servidor local; /modelo.html mostra o personagem em todas as poses
npm run build         # confere os tipos e gera o HTML na raiz do repositório
npm test              # regras, rodadas gravadas e fronteiras do código
npm run navegador     # abre o HTML pronto e confere telas, câmera e controles
npm run rodadas       # estatísticas de muitas rodadas
npm run endereco      # escreve o endereço de uma rodada
npm run estabilidade  # troca de rodada muitas vezes e confere a memória
npm run medir         # desempenho; feche outros programas antes
npm run modelo        # fotografa o personagem
npm run letras        # refaz as letras da interface
```

## Rodadas por endereço

O endereço da página leva a rodada: `#mapa=ladeira&rodada=5&moradores=120&…`. Quem abrir o mesmo endereço vê a mesma coisa. `node testes/apoio/endereco.ts 5 intenso` escreve um pronto.

- `mapa`: `ladeira`, `quarteirao`, `boteco` ou `patio`. **Outra rodada** continua no mesmo lugar.
- `t=52.5` abre naquele segundo. `olhar=x,z,altura` põe a câmera num ponto e `olhar=auto` liga a automática.
- `demonstracao=janela`, `escada`, `cadeira` ou `incendio` arma uma cena na ladeira. Ela não entra no placar geral.
- Uma lista com mais nomes do que moradores faz o bairro crescer, e a rodada passa a ser outra.

As regras também cabem no endereço, para os testes. O valor 1 é o ponto de partida:

- `preparo`: a espera antes de acertar. `contagio`: até onde uma briga puxa gente. `teimosia`: quanto demora para cansar e fugir. `fragilidade`: quanto cada pancada machuca. `letalidade`: quanto do estrago vira morte em vez de desmaio.
- `perigos`, `transito`, `tiroteio`, `motoristas`, `briga` e `espalha`: 1 liga. Os três últimos são os moradores ao volante, a briga completa e a briga que anda pelo bairro.

Os perfis prontos estão em `src/sim/perfis.ts`. A ladeira abre no caos intenso.

## Como se morre

Cada pancada tira **vida** e soma **trauma**. A vida volta em parte quando a pessoa acorda; o trauma não volta até o fim da rodada. Quando a vida chega a zero, a pessoa desmaia. Ela morre, em vez de desmaiar, em dois casos:

1. **Acumulou demais:** o trauma chegou a 88.
2. **Pancada pesada demais:** o último impacto foi de cadeira, garrafa, mesa, parede ou queda após ser jogado, e passou em 14 ou mais do que restava de vida.

O trauma é o dano multiplicado por um peso: soco 0,6; empurrão e encontrão 0,4; tropeço e escorregão 0,7; cadeira 0,9; mesa e garrafa 1,2; ser jogado 1,4; parede 1,5. Não há sorteio de morte. A `letalidade` multiplica trauma e sobra; no zero ninguém morre. Tudo está em `LETALIDADE`, em `src/sim/parametros.ts`.

Quem morre solta o que segurava, deixa de ser alvo e não age mais até a próxima rodada. No visual, o desmaiado continua rosa, de olhos fechados. O morto fica lilás, com X nos olhos, mesmo com o sangue desligado.

## Como se pontua

| Feito | Pontos |
| --- | --- |
| Eliminar alguém | 8 |
| Nocautear alguém | 6 |
| Virar uma mesa | 4 |
| Jogar uma pessoa | 4 |
| Queda em cadeia que você causou | 3 |
| Tombo em cadeira largada ou bebida derramada por você | 3 |
| Acertar cadeira ou garrafa em alguém | 2 |
| Derrubar alguém | 2 |
| Quebrar uma garrafa | 1 |
| Cada 10 de dano causado | 1 |

- Errar, apanhar, ameaçar e machucar a si mesmo não valem nada.
- Cada queda conta em uma linha só. Se ela virar nocaute ou eliminação, vale apenas o feito maior.
- O crédito é de quem causou, não de quem a vítima culpa. Acidente sem responsável não dá ponto.
- Um efeito que termina depois da morte do autor ainda conta para ele, mas morto não entra na disputa.
- **Desempate:** quem atingiu mais pessoas diferentes. Se continuar igual, a posição é dividida: 1º, 1º, 3º.
- Sem sobreviventes ou sem sobrevivente com pontos, a rodada não tem vencedor.

Valores em `BAGUNCA`, em `parametros.ts`; regras em `src/sim/regras/bagunca.ts`; classificação em `src/sim/placar.ts`.

## Onde mudar cada coisa

| Quero mudar | Arquivo |
| --- | --- |
| Força, alcance, chances, gravidade, limites do endereço | `src/sim/parametros.ts` |
| Quem são os moradores e o temperamento deles | `src/sim/elenco.ts` |
| Os perfis prontos | `src/sim/perfis.ts` |
| Posição de móveis do boteco | `src/sim/planta.ts` |
| Mapa da ladeira: alturas, lojas, móveis, paradas | `src/sim/ladeira/`; a regra de altura é `src/sim/relevo.ts` |
| Quem dirige, embarca, desce e foge de carro | `src/sim/volante/`: `embarque.ts`, `conducao.ts`, `saida.ts`, `inicio.ts`; vagas e bancos em `lugares.ts` |
| Carro aberto e gente sentada nele | `src/cena/quarteirao/conversivel.ts`, `src/cena/quarteirao/assento.ts` |
| Tamanho, cor e duração das explosões | `src/cena/explosao/receitas.ts`; som em `src/jogo/sons/explosao.ts` |
| Limite e descanso do balanço da câmera | `src/cena/impulso.ts` |
| Cadeira de rodas e carrinho | `src/sim/rodas/` |
| Incêndio, jato de água e bombeiros | `src/sim/fogo/` |
| Golpes, esquiva, cadeirada e espalhamento | `src/sim/porrada/`; números em `tabela.ts` |
| Poses e tranco da briga | `src/cena/poses-briga.ts`, `tranco.ts` |
| Pombos, cachorro, bandeirinhas e varal | `src/cena/ladeira/vida.ts` |
| Tiroteio | `src/sim/tiroteio/`; desenho em `src/cena/ladeira/balas.ts` |
| Demonstrações provocadas | `src/sim/ensaio.ts` e `testes/apoio/demonstracoes.ts` |
| Desenho da ladeira, fogo e água | `src/cena/ladeira/` |
| Mapa do quarteirão: lojas, portas, vitrines, paradas, refúgios | `src/sim/bairro/regioes.ts`, `paradas.ts` |
| Vidro, botijão, explosão e carro | `src/sim/ambiente/` |
| Contágio e testemunhas | `contagio.ts`, `testemunhas.ts`, em `src/sim/regras/` |
| Quem revida, foge, assiste ou separa | `src/sim/regras/motivos.ts`, `fuga.ts`, `plateia.ts` |
| Como uma briga anda e termina | `src/sim/regras/briga.ts` |
| Socos e arremessos | `src/sim/regras/combate.ts` |
| Agarrar e jogar, escudo, quedas em cadeia, tropeços | `agarrao.ts`, `defesa.ts`, `cadeia.ts`, `acidentes.ts`, em `src/sim/regras/` |
| O que começa a confusão e quando ela acaba | `src/sim/regras/incidentes.ts` |
| Como a briga volta quando esfria, e quantos de pé bastam para acabar | `src/sim/regras/retorno.ts` |
| Movimento, colisão e voo | `src/sim/fisica/` |
| Quanto machuca, quem morre | `LETALIDADE` em `parametros.ts` e `src/sim/regras/ferimentos.ts` |
| Quanto vale cada bagunça | `BAGUNCA` em `parametros.ts` e `src/sim/regras/bagunca.ts` |
| Ordem do ranking e desempate | `src/sim/placar.ts` |
| Corpo e cores do Bapinho | `src/cena/modelos/` |
| Gestos e poses | `src/cena/poses.ts` |
| Impactos, poeira e sangue | `src/cena/efeitos/` |
| Pixel art: tons, contorno, tamanho do pixel | `src/cena/pixel/` |
| Fachadas, placas, copas e carro | `src/cena/quarteirao/` |
| Cenário, luz, móveis, câmera | `src/cena/` |
| Câmera automática, volta no tempo, nomes do chat, preferências | `src/jogo/` |
| Rodadas para testar | `testes/apoio/escolhidas.ts` |
| Teclado e mouse | `src/controles/` |
| Textos, Achar, ficha, Opções, lista completa | `src/ui/` |
| Início, cartaz do resultado, tamanho do pixel da interface | `src/ui/telas/` |
| Pincel, papel, lousa, muro, selo | `src/ui/tinta/` |
| Poses e enquadramento das fotos dos cartazes | `src/cena/retrato.ts` |
| Pausa, reinício, endereço, som | `src/jogo/` |
| O que a medição mede | `src/medicao/plano.ts` |

## Trocar o modelo do personagem

1. Crie um arquivo em `src/cena/modelos/` que devolva as oito peças descritas em `modelo.ts`: cabeça, três pares de olhos, tronco, dois braços e perna. Cada peça tem a origem na própria junta.
2. Use as medidas de `medidas.ts` para as juntas baterem com as poses.
3. Registre o modelo em `catalogo.ts` e, se for o novo padrão, mude `MODELO_PADRAO`.

Simulação, poses, sangue e pontuação não mudam. `npm run modelo` fotografa todas as poses para conferir. O esqueleto é de peças rígidas: um modelo com deformação de malha ou animação própria pediria mudar também `personagens.ts`.

## Definições

- **Foco:** grupo de duas ou mais pessoas em que alguém ataca alguém. Grupos a menos de 3 m, sem parede no meio, contam como um só.
- **Envolvido:** deu ou recebeu golpe ou impacto de objeto, ou foi arremessado. Quem só levou encontrão ou perdeu a mesa conta como afetado.
- **Fim da rodada:** seis segundos sem ninguém brigando, fugindo ou desmaiado e sem nada voando, com menos da metade do bairro de pé. O quanto varia de rodada para rodada, de 30% a 48%. Se ninguém acertar ninguém por 45 segundos, ou depois de 10 minutos, acaba do jeito que estiver. O placar congela nesse momento.
