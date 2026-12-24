# Progresso da versão 6 · A BRIGA

Feita em 22/12/2026. Jogo novo: `Ladeira-v6.html`, na raiz. Tudo da v5 e das anteriores fica como estava (`node boteco/testes/preservado.ts` confere). Fontes da v5 em `arquivo/v5-fontes`.

## O que o Igor respondeu

As respostas literais ao roteiro da v5 estão em `GAME_DESIGN.md`. As que mandaram nesta versão:

- Melhorar primeiro: **briga**. Assistiria a outra rodada agora: **não**.
- Normal da ladeira: **caos intenso**. Pixel art. Tiroteio **ligado**. A briga deve **se espalhar mais**. Acidentes grandes **como estão**.
- Não dá para acompanhar a bala. Capotamento leve. Rolar a escada não diverte. A lista da jogada explica mais ou menos.
- Está certo e não foi mexido: impulso da cadeira de rodas, jato, bombeiros que brigam, duração da queda, ritmo dos cortes.

## Hipóteses técnicas (minhas, não dele)

O "não" para assistir de novo não diz o motivo. O diagnóstico da v5, por causa, sugeriu estes:

- Metade dos contatos era o mesmo soco, e o tempo dos brigões ia em 43% para bate-boca.
- Uma pessoa repetia golpes no vazio, e várias cercavam quem já estava caído.
- A briga acabava porque o alvo apagava, e quem ganhava ficava sem o que fazer.
- Quem fugia parava perto, então a confusão ficava no bar.

Se o tédio vier de outra coisa, estes números melhoram e a resposta dele continua "não". Por isso a última pergunta do roteiro novo é aberta.

## Decisões

- **Duas chaves, `briga` e `espalha`**, só na ladeira. Desligadas, a rodada sai idêntica à da v5 (`testes/ouro-v5.test.ts`). Código antigo não traz as chaves, então continua com a briga antiga.
- **Base de comparação justa.** Os lados A e B de fábrica são caos intenso com tiros nos dois; só a briga muda.
- **Preferências novas em gavetas novas.** `bapo.visual-6` e `bapo.lados-6`. As antigas são lidas e nunca escritas. O estilo Original guardado é ignorado na primeira vez, porque era o de fábrica e não dá para saber se foi escolhido.
- **Briga** (`sim/porrada/`): sequência de golpes com gancho, chute, voadora, contra-ataque, esquiva, pisão e cadeirada com a cadeira na mão. Quem apanha pode aguentar e devolver. Quem já bateu bastante se dá por satisfeito. Golpe leve desmaia em vez de matar.
- **Espalhamento:** quem foge vai mais longe e para outro lugar, conhecidos da vítima se metem, e quem está sentado perto levanta e abre roda. Sem alvo global, cota ou segundo incidente.
- **Bala:** risco cheio e curto com borda escura, só durante o voo. Velocidade e cadência não mudaram.

## Resultado

Lote pareado de conferência: sementes 101 a 140, caos intenso com tiros e 120 moradores nos dois lados. São 39 pares: o da 111 saiu da conta porque a v5 quebra uma regra ali. Golpes e espalhamento foram calibrados em outras sementes. Depois de ver a primeira metade do lote, só mudou a regra de quem fica entalado ao separar ou fugir, e o lote foi refeito. Média por rodada.

| | Briga da v5 | Briga da v6 |
| --- | --- | --- |
| Moradores envolvidos | 41% | 66% |
| Golpes fora do bar | 54% | 73% |
| Lugares com briga, de 13 | 6,9 | 9,8 |
| Focos ao mesmo tempo | 2,2 | 3,2 |
| Contatos por minuto de briga | 96 | 218 |
| Contatos por duelo | 2,9 | 3,8 |
| Peso do golpe mais repetido | 53% | 37% |
| Vazios seguidos da mesma pessoa | 5,0 | 1,0 |
| Eliminados | 28 | 27 |
| Desmaios | 0 | 9 |

Somados nos 39 pares: capotamentos 7 e 4, explosões 5 e 6, incêndios 7 e 6, atropelamentos 44 e 30.

**O que custou ou não melhorou**

- A rodada ficou mais longa: 99 s para 135 s em média.
- Mais tombos na escada: 54 para 89 no total. A briga passa mais por lá.
- Mais tiros: 2,2 para 3,8 por rodada. Seguem raros entre as mortes (0,6 por rodada).
- Os bolos não diminuíram: o maior de cada rodada tem 5,5 pessoas, contra 5,2.
- Duelos em que os dois batem quase não mudaram: 43% para 46%.
- Quatro casos de gente andando sem sair do lugar por mais de 8 s, contra nenhum. Todas as rodadas terminaram.
- Nem toda rodada explode: na semente 133 a briga acaba em 8 s, com 2% envolvidos.

Relatório com link para cada par: `Relatorio-da-briga-v6.html`. Dados em `boteco/medicoes/v6/`.

## Limites conhecidos

- A v5 tem um defeito raro (semente 111: alguém "carrega" quem já não está carregado). Foi mantido na opção "briga da v5" para as rodadas antigas não mudarem.
- As quatro demonstrações provocadas continuam com as regras da v5.
- As sementes de 1 a 40 foram usadas para calibrar. Os números delas não entram na tabela.

## Próximo passo

Igor joga pelo `Roteiro-da-briga-v6.html`. A resposta que mais importa é a aberta: em que momento perdeu o interesse.
