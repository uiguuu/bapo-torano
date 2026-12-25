# Bapo Torano

Documento de design em evolução · 22 de dezembro de 2026

**A pergunta do primeiro protótipo é simples. Dá vontade de assistir a uma segunda briga no mesmo boteco?**

Uma pessoa joga uma cadeira, erra o alvo e derruba a mesa de quem estava quieto no canto. Quem perdeu a mesa levanta pra tirar satisfação. O espectador consegue apontar quem começou, entende por que o terceiro entrou e quer saber como isso vai acabar. Essa é uma cena que o sistema deve conseguir produzir por conta própria. Não é uma sequência a roteirizar.

## Visão do jogo

Uma cidade brasileira em miniatura, habitada por participantes de uma live. Cada pessoa do chat que entrar na partida ganha um morador autônomo. A ideia nasceu da vontade de criar algo pra comunidade do Felps, que chama o chat de Bapo, abreviação de bate-papo. A referência de participação coletiva é o [Gude Gude](https://github.com/FelpsFelpsFelps/gude-gude-editor).

O streamer abre um link no navegador. Depois das inscrições, a simulação roda sozinha no computador dele. A audiência acompanha pela transmissão. Ninguém escolhe ataques, vota em desastres ou controla os moradores. Pausar a exibição ou mudar a câmera não deve alterar as decisões deles.

### O que já decidimos

- **Formato.** Cenário e personagens 3D com câmera ortográfica. Deslocamento, percepção e decisões acontecem principalmente no chão, em duas dimensões. Altura pode entrar nos arremessos, quedas e colisões.
- **Início.** A cidade começa intacta e funcionando. Um incidente local dá origem à confusão. Cada partida restaura o cenário e a população.
- **Consequências.** Desmaiar tira o morador de ação temporariamente. Ele pode acordar. Eventos graves podem matar e a morte elimina de vez naquela rodada.
- **Resultado.** Só os sobreviventes disputam o ranking de quem fez mais bagunça. A primeira regra de contagem está na terceira versão do boteco, abaixo. Não há missões individuais.
- **Variedade.** O interesse em assistir de novo vem das combinações entre comportamento, objetos, interiores, trânsito e acidentes. O teste mais útil é repetir a mesma planta e observar o quanto as histórias mudam.
- **Escala pretendida.** Chegar a 1.000 moradores numa máquina que também transmite a live. Essa capacidade ainda precisa ser medida.

### O problema de atenção

Se todo mundo brigar junto, a tela vira um “ruído rosa”. Se a briga ficar num canto, boa parte do chat pode passar a rodada inteira sem ter uma chance de participar. O objetivo é que a confusão circule e que o público consiga acompanhar a causa e o efeito de cada virada.

Uma partida hipotética de 10 minutos com 1.000 pessoas exigiria 100 estreias na confusão por minuto para alcançar todo mundo. Com 30 pessoas envolvidas em média, haveria 18 segundos de envolvimento por pessoa, somadas todas as passagens. Esses números ilustram o problema. Ainda não há duração nem limite fixo de brigões.

## Primeiro protótipo · O boteco

**Escopo autorizado agora.** Uma cena pequena, completa e reiniciável no navegador, com 20 a 30 moradores originais provisórios, distinguíveis pela silhueta, roupa ou cor. Usar nomes fictícios. A arte final dos personagens fica pra depois.

**Atualização da segunda versão.** Todos os moradores usam o mesmo corpo, o Bapinho em 3D, sem roupa nem acessório. O que diferencia cada um é o nome e o temperamento, que aparecem ao clicar.

**Atualização da terceira versão.** A rodada agora fecha: há morte, sobreviventes e ranking de bagunça. O Bapinho virou low poly, provisório até um artista fazer o definitivo. Decisões tomadas para testar:

- **Morte sem sorteio.** Zerar a vida faz desmaiar. Só morre quem já acumulou muito trauma ou leva um impacto pesado bem além do que aguentava. O trauma não se cura até o fim da rodada, então quem acorda volta mais frágil.
- **Morte é possível, não obrigatória.** Em 240 rodadas, 61% tiveram alguma morte. Na maioria dessas, foram uma ou duas.
- **O efeito indireto volta para quem causou.** Quem empurra alguém que derruba um terceiro recebe a queda em cadeia. Quem larga a cadeira em que outro tropeça também. Acidente sem autor não conta para ninguém.
- **O melhor eliminado aparece, mas não vence.** O resultado conta até onde ele chegou e que não saiu com vida.
- **Sangue de desenho animado,** ligado por padrão e com opção de desligar. O morto se distingue do desmaiado mesmo sem sangue.

**Atualização de 25/12/2026: níveis no lugar dos pontos.** O dono quis que quem vai bem na rodada fique cada vez mais habilidoso, com limite. Antes, quem estava ganhando morria igual a qualquer um. Decidido:

- Níveis de 1 a 5, que zeram a cada rodada. Sobe só quem derruba gente, e derrubar alguém de nível alto vale mais. Bagunça não dá nível.
- O nível melhora a habilidade, nunca a força do soco.
- O nível 5 ganha de um comum quase sempre, sofre contra dois e perde para três ou quatro juntos.
- No nível 5, tropeçar, escorregar ou rolar a escada sozinho só desmaia. Carro, fogo e explosão continuam matando.
- Vence o vivo de maior nível; no empate, quem derrubou mais gente e, depois, quem atingiu mais pessoas. Se persistir, a posição é dividida.
- Níveis 4 e 5 usam uma faixa na testa, para dar para achar no meio da multidão.

Falta observar com público se o ranking parece justo, se 61% de rodadas com morte é o ponto certo e se a morte tira cedo demais quem a audiência estava acompanhando. As regras e os valores estão em `boteco/README.md`.

### Cena e leitura

Um boteco brasileiro, com balcão, mesas, cadeiras de plástico, garrafas e circulação suficiente entre os grupos. O enquadramento deve mostrar o salão sem uma parede ou o telhado esconderem a ação. Explorar o aspecto de maquete, com cores alegres e impactos cartunescos. Testar o tamanho dos moradores vendo a cena inteira. Evitar uma nuvem de nomes, barras e números.

Antes do incidente, deixar o público ver quem estava sentado, andando ou conversando. Começar com uma desavença pequena. Depois do primeiro gatilho, os envolvidos escolhem como agir. Uma rodada pode acabar cedo. Isso também é um resultado útil.

### Regras mínimas para experimentar

| Sistema | Comportamento observável |
| --- | --- |
| Motivação | Um morador tem um alvo e um motivo. Um atingido por engano pode revidar contra o responsável. |
| Temperamento | Diante do mesmo incidente, alguns revidam, outros fogem, se aproximam por curiosidade ou continuam a rotina. |
| Contato | Aproximação, golpe, recuo e queda são distinguíveis. Quem está caído ou inconsciente não continua atacando. |
| Objetos | Uma cadeira pode ser pega e arremessada. Uma garrafa pode se quebrar. Uma mesa pode bloquear uma passagem ou ser deslocada. Os objetos têm consequência na ação seguinte. |
| Recuperação | Quem desmaia fica fora por um tempo, acorda e pode voltar a agir. Cansaço ou desistência ajudam a encerrar uma perseguição. |
| Variação | Reiniciar restaura moradores e mobiliário. Outra rodada pode começar com outra dupla e gerar um desfecho diferente. |

Priorizar relações que o público consiga enxergar. Um aviso curto de impacto, uma expressão ou uma pausa antes de revidar podem explicar mais que um painel de estatísticas. Um arremesso precisa viajar pela cena e poder errar.

### Ferramentas de teste

Iniciar, pausar, continuar e gerar outra rodada. Se viável, permitir repetir a mesma semente para investigar um caso. Em uma visualização opcional de diagnóstico, mostrar tempo, FPS, envolvidos únicos, envolvidos atuais e desmaiados. Registrar a causa das entradas na briga ajuda a identificar reações em cadeia.

Para a primeira contagem, considerar envolvido quem deu ou recebeu um golpe ou impacto de objeto ligado à briga. Contar uma vez por rodada mesmo que volte a brigar. Separar curiosos e pessoas que apenas passaram perto. Essa definição é provisória.

### Como avaliar

1. Assistir à primeira rodada sem o diagnóstico. É possível dizer quem começou e por que a terceira pessoa entrou?
2. Observar um arremesso. O público consegue identificar de onde saiu o objeto, onde caiu e quem reagiu?
3. Verificar se uma pessoa desmaiada para de agir e se recupera. Conferir se uma fuga pode terminar sem perseguição eterna.
4. Rodar pelo menos cinco partidas na mesma planta. Anotar uma cena memorável por partida, quantos se envolveram e quando ficou difícil escolher pra onde olhar. Registrar também rodadas paradas ou repetitivas.
5. Pausar e reiniciar no meio da confusão. Conferir se o tempo para e se os objetos e os moradores voltam inteiros na nova partida.

O protótipo cumpriu seu papel se der pra avaliar essas perguntas. Se as rodadas virarem sempre a mesma pilha de gente, ajustar motivos, distâncias, ritmo e obstáculos antes de aumentar o mapa.

**Fora desta etapa** ficam Twitch, mapa procedural, trânsito, editor, câmera automática complexa, cidade com 1.000 habitantes e arte definitiva.

## Primeiro retorno do Igor sobre o feeling · 22 de dezembro

Depois de jogar a terceira versão, duas observações:

1. **“Parece que eles carregam o ataque antes. Isso só deixa as coisas meio lentas.”** O golpe deve acertar quase na hora. O peso fica no que acontece depois do contato, não na espera antes dele.
2. **“As partidas acabam com muitos sobreviventes. Teve umas em que nem metade morre.”** Vale experimentar um modo com bem mais consequência. Continua valendo que ninguém morre por sorteio nem por cota.

As duas viraram perfis para comparar na mesma semente. O comportamento da terceira versão continua disponível.

Depois, sobre o visual: **“Acho que dá pra testar o 3D pixelado. Deus me livre voxels. Acho que parecendo pixel art mesmo.”** Entrou como estilo opcional, com a mesma cena 3D e o mesmo Bapinho. O visual original continua sendo o padrão até ele decidir.

### Seis ideias dele para fenômenos

São possibilidades que devem poder acontecer, não cenas a programar.

1. Alguém é arremessado pelo vidro de um prédio, cai em cima de um carro em movimento, o carro perde o controle, capota, explode e mata quem estiver em volta.
2. Um Bapinho empurra outro numa cadeira de rodas e usa o conjunto para atropelar alguém.
3. Cair rolando escada abaixo.
4. Tiroteio.
5. Explosão cartunesca de um botijão de cozinha.
6. Bombeiros que usam o jato da mangueira nas pessoas.

**Como tratar.** Nenhuma delas ganha um roteiro próprio. Cada uma é decomposta em fenômenos que servem a várias histórias: algo quebra com impacto suficiente, um corpo leva adiante o impulso que sobrou, uma explosão empurra e machuca pela distância, uma parede protege, um veículo perde o controle quando leva uma pancada. A primeira ideia é o encontro de quatro desses fenômenos. Se o vidro, a queda, o carro e a explosão existirem cada um por si, a cena pode surgir sozinha, e também pode sair pela metade.

| Fenômeno | Serve às ideias | Situação |
| --- | --- | --- |
| Vidraça que quebra com impacto e abre passagem | 1 | funciona no quarteirão e no janelão da ladeira desde 22 de dezembro. Falta julgar o feeling |
| Explosão com distância, parede e reação em cadeia | 1, 5 | funciona no quarteirão desde 22 de dezembro. Falta julgar o feeling |
| Veículo que reage a pancada, perde o controle e capota | 1 | atropela, freia e desvia no quarteirão desde 22 de dezembro. No quarteirão nunca capotou em mais de 700 rodadas normais. Na ladeira capota sozinho, e às vezes por causa de alguém que saiu pela janela. Frequência em `arquivo/versoes-antigas/Relatorio-da-Ladeira.html` |
| Corpo com rodas empurrado por outra pessoa | 2 | cadeira de rodas e carrinho de feira funcionam na ladeira. Falta julgar o feeling |
| Desnível e queda em sequência de degraus | 3 | funciona na ladeira: rampa, escadaria com patamar e bar no andar de cima. Falta julgar o feeling |
| Ameaça e dano à distância em linha de visão | 4 | fica, e vem ligado na ladeira desde a versão 6. Falta saber se a bala agora dá para acompanhar |
| Jato contínuo que empurra e molha o chão | 6 | funciona na ladeira, com dois bombeiros que vêm quando há incêndio. Falta julgar o feeling |

## Retorno do Igor sobre a ladeira, versão 5 · 22 de dezembro

Respostas dele ao roteiro, como vieram:

> Dá para ver de cara o que é alto e o que é baixo? Sim. O mapa parece um bairro? Mais ou menos. Era essa a cena que você imaginava? Sim. A lista da jogada explicou como começou? Mais ou menos. O capotamento tem o peso certo? Leve. Rolar a escada é divertido de ver? Não. A queda dura o tempo certo? Certa. A cadeira embala como você queria? Certo. O tom ficou engraçado ou incomoda? Neutro. O jato empurra do jeito certo? Certo. Bombeiro que também se mete na briga? Está bom. Qual deve ser o normal da ladeira? Caos intenso. Aqui a briga se espalha menos que no quarteirão. Como fica? Quero que espalhe mais. Acidentes grandes devem ser Como estão. A câmera seguiu bem quem caiu de um andar para outro? Às vezes. O ritmo dos cortes está bom? Bom. Qual visual fica melhor na ladeira? Pixel art. Em pixel art, a altura continua clara? Sim. O tiroteio fica? Fica, ligado. Dá para acompanhar a bala? Não. Você assistiria a outra rodada agora? Não. O que melhorar primeiro? Briga.

**Preferências dele, que valem como decisão:** a ladeira abre em caos intenso, em pixel art e com tiroteio; a briga se espalha mais; acidentes grandes ficam na frequência atual; cadeira de rodas, jato, bombeiros, duração da queda e ritmo dos cortes ficam como estão.

**Hipóteses técnicas, ainda sem confirmação dele:** a vontade de não rever viria de golpes repetidos, golpes no vazio, espera em volta de caídos e briga presa no bar. A versão 6 mexe nisso e mede. Só ele diz se ficou mais divertido. Diagnóstico, números e custos em `arquivo/versoes-antigas/PROGRESSO-V6.md`.

## Retorno do Igor sobre a versão 6 · 22 de dezembro

Ele gostou da versão 6 e pediu para seguir. Como veio:

> Tela tremendo: quando tem muio bapinho brigando, a tremedeira na tela fica tão grande que fica difícil de ver o que tá acontecendo. Carros: porque não ter bapinhos dirigindo ou eles poderem entrar nos carros? Explosões: muito xoxas. Eu não sei se você lembra, mas eu quero que a forma de acessar o jogo seja que nem no Gude Gude, pelo GitHub Deployments. Então tem que ser compatível. Mas não vamos fazer isso agora.

**O que a versão 7 decidiu a partir disso, ainda sem avaliação dele:**

- **Golpe não mexe a câmera.** O tranco fica no corpo de quem apanha. Só explosão, capotamento e batida forte dentro do quadro dão um empurrão curto, com teto em pixels e descanso entre um e outro. Há um controle que vai até zero.
- **Quem dirige é morador.** O carro não tem piloto automático com boneco dentro: a pessoa tem nome, nível, medo e pode morrer. Ela passeia, estaciona, desce, dá carona e foge de carro. O carro ficou aberto para dar para ver quem está nele.
- **Sair do mapa não é sumir.** O carro dá a volta por fora e entra de novo pelo alto da rua. Quem está dentro continua na rodada.
- **O carro é um lugar, não o assunto.** Cinco carros para 120 moradores. O equilíbrio da briga da versão 6 foi mantido e medido.
- **Explosão maior no olho e no ouvido, igual na regra.** Alcance, dano e força são os da versão 6. Botijão é seco e curto; carro é grave e demora mais a passar.
- **Publicar depois é copiar um arquivo.** Continua um HTML só, sem servidor e sem caminho absoluto, testado numa subpasta local. Nada foi publicado.

Medidas, falhas e pendências em `arquivo/versoes-antigas/PROGRESSO-V7.md`.

## Pedido do Igor depois da versão 7 · 24 de dezembro

> Eu tô vendo um problema se formar no jogo. Ele tá inchado de coisas e ficando complicado de mais de usar. Eu quero que seja fácil e simples de usar com o mínimo de atrito possível.

**O que a versão 8 fez, ainda sem avaliação dele:** separou o jogo da oficina de testes, no mesmo arquivo. O jogo tem um botão para começar, nomes do chat opcionais, quatro botões e câmera automática. As ferramentas continuam inteiras em `?oficina`. As regras da briga não mudaram.

**Régua para ideias novas, dita por ele ao recusar outras:** precisa dar para ver na live, no meio de 1.000 Bapinhos, sem pesar e sem quebrar o determinismo. Por ora, ele quer evitar conteúdo novo. Recusadas: rever a própria morte em casa, rixa entre rodadas e protagonista com missão. Motivos de briga por lugar: "pode ser". Estátua do último campeão: só como cosmético.

## Retorno do Igor sobre a versão 8 · 24 de dezembro

Ele repetiu que o jogo está "inchado de coisas e ficando complicado de mais de usar". Sobre as telas:

> Eu tô achando que esse estilo de interface não combina com o jogo. E todas ela estão meio foda-se. Tipo, não acrescentam.

Sobre os Momentos: "não faz sentido na minha cabeça... Alguém vai usar isso?" Sobre o editor de mapas: "Quem que vai se dar o trabalho de usar isso?"

**Decisão, aprovada por ele:** cortar, em vez de esconder. A versão 9 não tem mais a oficina de testes: saíram Ajustes, comparação A e B, Rever, Jogadas, Momentos e Diagnóstico. Ficam Início, a barra, Achar, ficha, Opções e Resultado, com o mesmo comportamento. As regras da briga não mudaram: mesma rodada, mesmo resultado. Os editores, o gerador, o laboratório de física e a primeira biblioteca foram para `arquivo/ferramentas/`. Nada foi apagado.

**Visual novo, naquele momento em aberto:** ele aprovou só duas imagens de proposta, em `propostas/visual-1/`: o início como placa pintada de boteco e o resultado como cartaz lambe-lambe. Aplicar isso ao jogo não foi aprovado.

**Depois, no mesmo dia, ele aprovou:** "Pode colocar o visual no jogo, junto com a otimização."

**O que a versão 10 fez, ainda sem avaliação dele:** o início e o resultado são as imagens aprovadas, funcionando com nomes, pontos, motivo e caras da rodada. Barra, Achar, ficha, Opções e avisos passaram para placa, papel e lousa. Nenhuma função nova. A letra da lousa foi refeita para dar para ler numa live vista no celular. A simulação ficou mais leve sem mudar nenhuma rodada.

**Régua que fica:** tela, botão ou tecla só entra se fizer falta a quem só quer assistir.

## Próximos experimentos

### 2 · O quarteirão

Com 100 a 200 moradores, ligar o boteco a uma rua e a outros interiores. Primeiro observar a propagação espontânea. Depois comparar com uma versão que favorece locais ainda tranquilos. Repetir as mesmas condições iniciais nas duas versões.

- **Levar a briga até as pessoas.** Entre rotas de fuga plausíveis, favorecer a que chega a uma região pouco envolvida. Um perseguidor pode levar a confusão junto.
- **Trazer as pessoas até a briga.** Usar circulação cotidiana, como a chegada de um ônibus ou a saída de uma sessão de cinema.
- **Permitir que o lugar esfrie.** Fugir, se cansar e desistir devem continuar sendo opções. Não reativar um brigão à força pra manter a ação.
- **Acompanhar a história.** A câmera pode seguir quem fugiu com uma cadeira ou quem lançou um objeto. Evitar cortes sucessivos entre ações sem relação.

Medir a parcela de moradores envolvidos, novos envolvidos por minuto, tempo sem ação e quantos focos separados coexistem. Conferir visualmente se a direção parece forçada. Participar da simulação e aparecer de forma reconhecível na live são coisas diferentes.

### 3 · A cidade

Testar 1.000 habitantes e medir o tempo de simulação e de desenho separadamente, inclusive durante uma transmissão. Investigar setores com diferentes níveis de atividade, objetos em repouso, consultas de vizinhança e desenho de malhas repetidas em lote. A câmera escolhe o que exibir. Acontecimentos relevantes fora de quadro continuam tendo consequências.

Experimentar ruas e interiores feitos à mão em combinações variadas antes de decidir quanto gerar proceduralmente. Avaliar a duração por tamanho de mapa, condição de encerramento e classificação dos sobreviventes. Para o crédito, testar o caso de quem empurrou alguém que derrubou uma bicicleta e provocou um acidente. Quanto do prejuízo volta ao primeiro empurrão?

## Decisões em aberto

- O que encerra uma rodada se a briga acabar cedo ou durar demais? No boteco, a rodada acaba com seis segundos de calma. Sem sobreviventes, não há vencedor.
- Qual parcela do chat precisa participar para a partida parecer satisfatória? Como dar visibilidade a essas pessoas?
- Hoje a sequência de acidentes credita quem causou cada queda, sem dividir com quem começou a briga. Isso basta quando a sequência for longa, como no trânsito?
- Qual o custo de física 3D necessário para quedas e objetos convincentes? Quais aproximações bastam?
- Cidade modular e mapas autorais continuam como possibilidades. O editor de mapas está guardado: o Igor não vê quem usaria. A escolha depende do que aprendermos com os primeiros interiores.

TypeScript, Three.js, Rapier e Vite são opções técnicas discutidas. A escolha das bibliotecas fica com o protótipo. A experiência desejada é abrir no navegador sem instalar um aplicativo.
