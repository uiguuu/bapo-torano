// Gera ../Roteiro-da-Ladeira.html com links para as rodadas de src/jogo/escolhidas.ts. Só pergunta; não sugere resposta.
import { writeFileSync } from 'node:fs';
import { DEMONSTRACOES } from '../src/jogo/demonstracoes.ts';
import { escreverEndereco } from '../src/jogo/endereco.ts';
import { ESCOLHIDAS } from '../src/jogo/escolhidas.ts';
import { rodadaPadrao } from '../src/jogo/partida.ts';
import type { Ensaio } from '../src/sim/ensaio.ts';
import { doPerfil } from '../src/sim/perfis.ts';
import { ESTILO } from './apoio/relatorio-pagina.ts';

const ancora = (h: string, texto: string) => `<a target="bapo" href="Ladeira.html${h.replaceAll('&', '&amp;')}">${texto}</a>`;
const link = (titulo: string, texto: string) => { const e = ESCOLHIDAS.find((x) => x.titulo === titulo); if (!e) throw new Error(`Sem rodada: ${titulo}`); return ancora(e.codigo.slice(e.codigo.indexOf('#')).replace(/&conf=\w+$/, ''), texto); };
/** Demonstração provocada, a partir de alguns segundos antes da cena. */
const provocada = (e: Ensaio, t: number, texto: string) => ancora(`${escreverEndereco({ ...rodadaPadrao('ladeira', DEMONSTRACOES[e].semente), ajustes: doPerfil(DEMONSTRACOES[e].perfil), ensaio: e })}&t=${t}`, texto);
/** O tiroteio é opção: a mesma ladeira, no caos médio, com ele ligado. */
const TIRO = (texto: string) => ancora(`${escreverEndereco({ ...rodadaPadrao('ladeira', 22), ajustes: { ...doPerfil('medio'), tiroteio: 1 } })}&t=44`, texto);
interface Parada { nome: string; minutos: string; faca: string; perguntas: [texto: string, opcoes: string[]][] }
const PARADAS: Parada[] = [
  { nome: 'O bairro', minutos: '1 min', faca: `Abra ${link('A ladeira sem briga', 'a rodada em que ninguém briga')} e deixe correr até o fim. Aproxime com a roda do mouse.`,
    perguntas: [['Dá para ver de cara o que é alto e o que é baixo?', ['Sim', 'Mais ou menos', 'Não']], ['O mapa parece um bairro?', ['Sim', 'Mais ou menos', 'Não']]] },
  { nome: 'Da janela para o carro', minutos: '1 min e meio', faca: `Abra ${link('Da janela ao carro em chamas', 'esta rodada comum')} e assista. Depois aperte <kbd>K</kbd>, clique na primeira jogada e veja a repetição.`,
    perguntas: [['Era essa a cena que você imaginava?', ['Sim', 'Quase', 'Não']], ['A lista da jogada explicou como começou?', ['Sim', 'Mais ou menos', 'Não']], ['O capotamento tem o peso certo?', ['Leve', 'Certo', 'Exagerado']]] },
  { nome: 'Escada', minutos: '40 s', faca: `Abra ${link('Escada abaixo', 'quem perdeu o pé na escada')}.`,
    perguntas: [['Rolar a escada é divertido de ver?', ['Sim', 'Mais ou menos', 'Não']], ['A queda dura o tempo certo?', ['Curta', 'Certa', 'Longa']]] },
  { nome: 'Cadeira de rodas', minutos: '1 min', faca: `Abra ${link('Cadeira de rodas na briga', 'uma vez em que aconteceu sozinho')} e depois ${provocada('cadeira', 4, 'a demonstração provocada')}.`,
    perguntas: [['A cadeira embala como você queria?', ['Pouco', 'Certo', 'Demais']], ['O tom ficou engraçado ou incomoda?', ['Engraçado', 'Neutro', 'Incomoda']]] },
  { nome: 'Fogo e bombeiros', minutos: '1 min', faca: `Abra ${link('Fogo e bombeiros', 'um incêndio que surgiu da briga')}. Se quiser ver de novo, há ${provocada('incendio', 24, 'uma demonstração provocada')}.`,
    perguntas: [['O jato empurra do jeito certo?', ['Fraco', 'Certo', 'Forte']], ['Bombeiro que também se mete na briga?', ['Mais disso', 'Está bom', 'Só apagar o fogo']]] },
  { nome: 'Quanto caos', minutos: '2 min', faca: `Abra ${link('Um pouco de tudo', 'o caos médio')} e depois ${link('Caos intenso na ladeira', 'o caos intenso')}. Um minuto em cada.`,
    perguntas: [['Qual deve ser o normal da ladeira?', ['Golpe rápido', 'Caos médio', 'Caos intenso', 'Entre dois deles']], ['Aqui a briga se espalha menos que no quarteirão. Como fica?', ['Assim está bom', 'Quero que espalhe mais', 'Tanto faz']], ['Acidentes grandes devem ser', ['Mais raros', 'Como estão', 'Mais comuns']]] },
  { nome: 'Câmera', minutos: '1 min', faca: 'Na mesma rodada, aperte <kbd>C</kbd> e solte o mouse por uns 40 segundos.',
    perguntas: [['A câmera seguiu bem quem caiu de um andar para outro?', ['Sim', 'Às vezes', 'Não']], ['O ritmo dos cortes está bom?', ['Lento', 'Bom', 'Rápido']]] },
  { nome: 'Pixel art', minutos: '40 s', faca: 'Aperte <kbd>O</kbd> para trocar o visual, até com a rodada pausada.',
    perguntas: [['Qual visual fica melhor na ladeira?', ['Original', 'Pixel art', 'Os dois, à escolha']], ['Em pixel art, a altura continua clara?', ['Sim', 'Mais ou menos', 'Não']]] },
  { nome: 'Tiroteio, experimento', minutos: '1 min', faca: `Vem desligado. Abra ${TIRO('uma rodada com ele ligado')} e assista até alguém atirar.`,
    perguntas: [['O tiroteio fica?', ['Fica, ligado', 'Fica, desligado', 'Tira']], ['Dá para acompanhar a bala?', ['Sim', 'Às vezes', 'Não']]] },
  { nome: 'Para fechar', minutos: '30 s', faca: 'Sem abrir nada.', perguntas: [['Você assistiria a outra rodada agora?', ['Sim', 'Talvez', 'Não']], ['O que melhorar primeiro?', ['Acidentes', 'Briga', 'Mapa', 'Visual', 'Câmera']]] },
];

const T = (s: string) => s.replaceAll('&', '&amp;').replaceAll('"', '&quot;').replaceAll('<', '&lt;');
let q = 0;
const corpo = PARADAS.map((p, i) => `<section><h2>${i + 1}. ${p.nome} <small>${p.minutos}</small></h2><p>${p.faca}</p>
${p.perguntas.map(([t, o]) => { const n = `q${q++}`; return `<fieldset data-p="${T(t)}"><legend>${T(t)}</legend>${o.map((x) => `<label><input type="radio" name="${n}" value="${T(x)}"><span>${T(x)}</span></label>`).join('')}</fieldset>`; }).join('\n')}
<textarea name="n${i}" data-n="${T(p.nome)}" rows="1" placeholder="Algo a mais?" aria-label="Anotação sobre ${T(p.nome)}"></textarea></section>`).join('\n');

const pagina = `<!doctype html><html lang="pt-BR"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>Roteiro da ladeira</title>
<style>${ESTILO}
main{max-width:760px;padding-bottom:110px}h2 small{margin-left:8px}section{border-bottom:1px solid var(--linha);padding-bottom:22px}h2{margin-top:28px}kbd{font:600 14px 'Segoe UI',sans-serif;border:1px solid var(--fraca);border-radius:4px;padding:1px 7px}
fieldset{border:0;padding:0;margin:0 0 12px}legend{font-weight:600;padding:0;margin-bottom:6px}fieldset label{display:inline-block;margin:0 8px 6px 0;cursor:pointer}fieldset input{position:absolute;opacity:0}fieldset span{display:block;border:1px solid var(--fraca);border-radius:6px;padding:6px 14px}fieldset input:checked+span{background:var(--tinta);color:var(--fundo);border-color:var(--tinta)}fieldset input:focus-visible+span{outline:3px solid var(--serie);outline-offset:1px}
textarea{width:100%;font:inherit;color:inherit;background:transparent;border:1px solid var(--linha);border-radius:6px;padding:7px 10px;resize:vertical}
#pe{position:fixed;inset:auto 0 0 0;background:var(--fundo);border-top:1px solid var(--linha);padding:12px 24px}#pe div{max-width:712px;margin:auto;display:flex;gap:16px;align-items:center}button{font:600 16px 'Segoe UI',sans-serif;padding:9px 18px;border:0;border-radius:6px;background:var(--tinta);color:var(--fundo);cursor:pointer}</style>
<main><h1>Roteiro da ladeira</h1><p>Deixe esta página e <b>Ladeira.html</b> na mesma pasta. O primeiro link abre o jogo em outra aba: clique em Começar. Os seguintes trocam a rodada nessa mesma aba, já no momento certo.</p><p>Responda o que quiser. As respostas ficam só neste navegador até você copiar.</p>
${corpo}</main>
<div id="pe"><div><button id="copiar">Copiar respostas</button><span id="aviso" role="status"></span></div></div>
<script>const K='bapo.roteiro.ladeira',campos=[...document.querySelectorAll('input,textarea')];let g={};try{g=JSON.parse(localStorage.getItem(K)||'{}')}catch{}
for(const c of campos){if(c.type==='radio')c.checked=g[c.name]===c.value;else c.value=g[c.name]||'';c.addEventListener('input',()=>{g[c.name]=c.value;try{localStorage.setItem(K,JSON.stringify(g))}catch{}})}
document.getElementById('copiar').onclick=async()=>{const l=['Respostas do roteiro, versão 5.0'];for(const s of document.querySelectorAll('section')){for(const f of s.querySelectorAll('fieldset')){const r=f.querySelector(':checked');if(r)l.push('- '+f.dataset.p+' '+r.value)}const n=s.querySelector('textarea');if(n.value.trim())l.push('- '+n.dataset.n+': '+n.value.trim())}
const t=l.join('\\n'),a=document.getElementById('aviso');if(l.length===1){a.textContent='Nenhuma resposta ainda.';return}try{await navigator.clipboard.writeText(t)}catch{const x=document.createElement('textarea');x.value=t;document.body.append(x);x.select();document.execCommand('copy');x.remove()}a.textContent='Copiado: '+(l.length-1)+(l.length===2?' resposta.':' respostas.')}</script></html>`;
writeFileSync(new URL('../../Roteiro-da-Ladeira.html', import.meta.url), pagina); console.log(`Roteiro-da-Ladeira.html: ${PARADAS.length} paradas, ${q} perguntas`);
