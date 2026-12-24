# Gerador de bairros

Cria mapas de bairros brasileiros prontos para abrir no nosso editor. Abra [Gerador.html](Gerador.html) com dois cliques: funciona sem internet e sem instalar nada.

![Bairro gerado, com a planta no meio, o pedido à esquerda e o resumo à direita](capturas/02-bairro-misturado.png)

## Usar

1. Escolha terreno, ruas, ocupação, mistura, população e tipos de comércio. O bairro muda na hora.
2. **Gerar outra** troca só a semente e mantém o resto. **Bairro anterior** volta.
3. **Baixar mapa** salva um `.mapa.json`. No Editor de mapas, arraste o arquivo para a janela ou use **Abrir**.

Na planta, arraste para andar, use a roda para aproximar e clique num lugar para destacá-lo. **Pessoas**, **Nomes** e **Caminhos** ligam e desligam camadas. **3D** mostra a maquete, com as casas abertas ou fechadas.

| Escolha | Opções |
| --- | --- |
| Terreno | de 40 a 200 m em cada lado |
| Ruas | Xadrez, Avenida larga (com canteiro), Desencontrado, Vila com becos, Praça da matriz |
| Ocupação | Espalhado, Normal, Apertado |
| Mistura | Mais casas, Misturado, Mais comércio |
| População | de 10 a 1.000 pessoas |
| Tipos de comércio | todos, nenhum ou os que você marcar |

### Código do bairro

`G1-TORRESMO-104x80-xmm-160-T-GR4FI` guarda a semente e todas as escolhas. Quem colar o código no campo da tela, ou no endereço depois de `#`, recebe o mesmo arquivo, byte por byte.

O final (`GR4FI`) identifica a biblioteca. Com outra biblioteca o código ainda abre, com um aviso: as ruas saem iguais, mas os comércios podem mudar.

### Pedidos que não cabem

O gerador explica o motivo, trava o download e oferece **Ajustar para o mais próximo que cabe**. Os menores terrenos são 40 × 40 m (Xadrez e Desencontrado), 48 × 40 (Vila com becos), 48 × 48 (Avenida larga) e 76 × 68 (Praça da matriz). O limite de gente é uma pessoa a cada 6 m² de terreno.

Quando cabe, mas falta lugar para algum tipo de comércio, o bairro sai e o resumo diz o que ficou de fora.

## Bibliotecas de módulos

A biblioteca v1, com 10 módulos, já vem dentro do HTML. **Abrir outra biblioteca** aceita qualquer arquivo `bapo-modulos-1` e soma os módulos dela aos da v1. Se um id se repetir, vale o do arquivo novo. **Voltar à v1** desfaz.

Como o gerador lê cada módulo:

- **Precisa ter porta.** O lado com mais portas vira a frente e fica voltado para a rua.
- **Categoria** com “morad”, “resid”, “casa” ou “habita” entra como moradia. As outras entram como comércio e serviço.
- **Porta de carro** é a que tem `"tipo": "veiculo"` ou, sem tipo, 3,2 m ou mais de largura.
- **Módulo com id começado em `igreja`** substitui a igreja simples do gerador.
- **Fica de fora, com o motivo na tela**, o que não tem entrada livre, é pequeno demais, não cabe numa quadra ou faria o arquivo passar do limite do editor.

Alguns módulos têm um ponto de rotina sem acesso no próprio desenho. O gerador usa o módulo, avisa que o problema vem dele e não o conta como defeito do bairro.

## O que é conferido em cada bairro

A régua é o código do editor v1, copiado sem mudanças para `src/editor-v1/`:

- toda entrada é alcançada a pé, por calçada, praça ou terreno, e a rua só é atravessada na faixa;
- nenhuma porta fica tapada;
- nenhuma peça fica em cima de outra.

O resultado aparece no resumo. Se um bairro falha, o gerador tenta de novo, até seis vezes, e mostra o melhor.

## População

É uma **estimativa de uma tarde comum**, não uma medição. A partida é 38% em comércio e serviço, 30% em casa, 20% nas calçadas e 12% nas praças. Esses números são um palpite inicial, para ajustar. Depois cada lugar é limitado pelo que cabe nele, e o excedente vai para onde houver espaço.

O formato `bapo-mapa-1` não tem campo para gente, então a estimativa sai num arquivo separado (**Baixar estimativa**, formato `bapo-populacao-estimada-1`). **Nenhum programa lê esse arquivo ainda**, nem o editor nem o jogo.

## Exemplos

| Mapa | Bairro | Terreno | Casas | Comércios | Pessoas | Código |
| --- | --- | --- | --- | --- | --- | --- |
| [1-vila-pequena.mapa.json](exemplos/1-vila-pequena.mapa.json) | Vila das Mangueiras | 64 × 48 m | 7 | 5 | 60 | `G1-PAMONHA-64x48-xmc-60-T-GR4FI` |
| [2-bairro-misturado.mapa.json](exemplos/2-bairro-misturado.mapa.json) | Bairro do Bem-te-vi | 104 × 80 m | 19 | 16 | 160 | `G1-TORRESMO-104x80-xmm-160-T-GR4FI` |
| [3-avenida-de-comercio.mapa.json](exemplos/3-avenida-de-comercio.mapa.json) | Vila da Goiabada | 144 × 112 m | 9 | 51 | 420 | `G1-CAJUZINHO-144x112-aal-420-T-GR4FI` |
| [4-vila-com-becos.mapa.json](exemplos/4-vila-com-becos.mapa.json) | Alto do Pão de Queijo | 120 × 90 m | 23 | 12 | 150 | `G1-JILO-120x90-vbc-150-T-GR4FI` |
| [5-praca-da-matriz.mapa.json](exemplos/5-praca-da-matriz.mapa.json) | Alto da Jaca Mole | 144 × 120 m | 35 | 27 | 300 | `G1-QUINDIM-144x120-pmm-300-T-GR4FI` |
| [6-ruas-desencontradas.mapa.json](exemplos/6-ruas-desencontradas.mapa.json) | Recanto das Mangueiras | 160 × 120 m | 45 | 32 | 400 | `G1-CANJICA-160x120-dam-400-T-GR4FI` |
| [7-so-comida.mapa.json](exemplos/7-so-comida.mapa.json) | Recanto do Pão de Queijo | 104 × 80 m | 4 | 14 | 260 | `G1-PASTEL-104x80-dml-260-S309-GR4FI` |
| [8-mil-pessoas.mapa.json](exemplos/8-mil-pessoas.mapa.json) | Jardim do Dominó | 200 × 160 m | 70 | 61 | 1000 | `G1-BRIGADEIRO-200x160-aam-1000-T-GR4FI` |

O exemplo 2 traz também a [estimativa de população](exemplos/2-bairro-misturado.populacao.json).

| 3D aberto | 3D de perto | Caminhos | No editor |
| --- | --- | --- | --- |
| ![Maquete com casas abertas](capturas/10-3d-casas-abertas.png) | ![Igreja, casas e carros de perto](capturas/12-3d-de-perto.png) | ![Quatro trajetos de exemplo](capturas/13-caminhos-de-exemplo.png) | ![O mesmo mapa aberto no editor v1](capturas/16-aberto-no-editor-v1.png) |

As outras telas estão em [capturas](capturas/).

## Limites

- **Sem integração com o jogo ou a simulação.** O gerador entrega arquivos que o editor abre, e só.
- O chão é plano e as ruas são retas, com 6 m de largura. Relevo, curva e outros andares não existem no `bapo-mapa-1`.
- Até 2.800 peças por mapa. O editor aceita 3.000, e a folga serve para você continuar mexendo.
- Casas, botecos, mercearias e a igreja são edifícios simples do editor, mobiliados pelo gerador. Só os módulos têm interior detalhado.
- Os fundos das quadras maiores ficam como quintal aberto, sem muro.
- Mudar a biblioteca, ou a versão do gerador, muda o que um código antigo produz. Para guardar um bairro, guarde o `.mapa.json`.
- No navegador, só o Edge do computador foi testado. O celular foi testado apenas como tela pequena no Edge, não num aparelho. Sem WebGL, o 3D não abre, mas a planta e o download continuam.

## Hospedar

`Gerador.html` é um arquivo só e não pede nada à rede. Funciona em qualquer pasta de um site estático, inclusive uma subpasta do GitHub Pages. Nada foi publicado nem configurado.

## Desenvolver

Precisa de Node 24 e, para os testes de tela, do Edge.

| Comando | Faz |
| --- | --- |
| `npm ci` | instala as dependências nesta pasta |
| `npm run dev` | abre a tela em desenvolvimento |
| `npm run build` | confere os tipos e gera `Gerador.html` |
| `npm test` | regras, contrato com o editor e 240 bairros |
| `npm run lote -- 700 - 0/4` | lote maior; as partes 0/4 a 3/4 podem rodar juntas |
| `npm run lote -- 240 ../../../biblioteca-v2/Modulos.json` | lote com outra biblioteca |
| `npm run navegador` | uso real no Edge, com ida e volta nos editores |
| `npm run exemplos`, `npm run capturas` | refazem `exemplos/` e `capturas/` |

| Pasta | Tem |
| --- | --- |
| `src/nucleo/` | geração, sem nada de tela |
| `src/tela/` | painéis, planta e 3D |
| `src/editor-v1/` | cópia do editor usada como régua; não edite |
| `dados/` | cópia da biblioteca v1 |
| `testes/`, `scripts/` | verificações e ferramentas |

Se o editor mudar, `testes/contrato.test.ts` avisa que a cópia ficou para trás. Os testes leem `../editor`, `../editor-v2` e `../../../biblioteca-v2`, mas nunca escrevem lá.
