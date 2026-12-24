// Gera ../Roteiro-10-minutos.html com links para as rodadas de src/jogo/escolhidas.ts. Só pergunta; não sugere resposta.
import { writeFileSync } from 'node:fs';
import { ESCOLHIDAS } from '../src/jogo/escolhidas.ts';
import { ESTILO } from './apoio/relatorio-pagina.ts';

const link = (titulo: string, texto: string) => { const e = ESCOLHIDAS.find((x) => x.titulo === titulo); if (!e) throw new Error(`Sem rodada: ${titulo}`); return `<a target="bapo" href="Quarteirao.html${e.codigo.slice(e.codigo.indexOf('#')).replaceAll('&', '&amp;')}">${texto}</a>`; };
interface Parada { nome: string; minutos: string; faca: string; perguntas: [texto: string, opcoes: string[]][] }
const PARADAS: Parada[] = [
  { nome: 'Antes da briga', minutos: '1 min', faca: `Abra ${link('Uma discussão e só', 'a rodada em que ninguém briga')} e deixe correr até o fim.`,
    perguntas: [['O quarteirão parece ter vida quando nada acontece?', ['Sim', 'Mais ou menos', 'Não']]] },
  { nome: 'O tempo do golpe', minutos: '1 min e meio', faca: `Abra ${link('A briga fica no bar', 'esta briga no bar')} e assista uns 20 segundos. Aperte <kbd>X</kbd> para ver a mesma rodada com o golpe carregado da versão 3. Aperte de novo para voltar.`,
    perguntas: [['Qual tempo de golpe fica?', ['Rápido', 'Carregado', 'Um meio-termo']], ['No rápido, dá para entender quem bateu em quem?', ['Sim', 'Às vezes', 'Não']]] },
  { nome: 'Uma briga que anda', minutos: '1 min e meio', faca: `Abra ${link('Do bar para a praça', 'a briga que vai do bar para a praça')}. Use <kbd>3</kbd> para acelerar e <kbd>2</kbd> para voltar ao normal.`,
    perguntas: [['Você entendeu por que ela mudou de lugar?', ['Sim', 'Mais ou menos', 'Não']], ['O tamanho desta briga está bom para uma rodada comum?', ['Pequena', 'Boa', 'Grande']]] },
  { nome: 'Quanto caos', minutos: '2 min', faca: `Abra ${link('Caos médio no quarteirão', 'o caos médio')} e depois ${link('Caos intenso, mais da metade morre', 'o caos intenso')}. Um minuto em cada.`,
    perguntas: [['Qual deve ser o normal do jogo?', ['Golpe rápido', 'Caos médio', 'Caos intenso', 'Entre dois deles']], ['No intenso, dá vontade de olhar ou cansa?', ['Dá vontade', 'Depende', 'Cansa']]] },
  { nome: 'Perigos', minutos: '1 min', faca: `Abra ${link('Caos intenso com botijões', 'as três explosões')} e depois ${link('Caos intenso na rua', 'os atropelamentos')}. Perdeu a hora? <kbd>T</kbd> repete o lance em câmera lenta.`,
    perguntas: [['A explosão tem a força certa?', ['Fraca', 'Certa', 'Exagerada']], ['O carro ajuda ou atrapalha a briga?', ['Ajuda', 'Tanto faz', 'Atrapalha']]] },
  { nome: 'Pixel art', minutos: '1 min e meio', faca: 'Na rodada que estiver aberta, aperte <kbd>O</kbd> para trocar entre o visual original e o pixel art. Funciona até pausado. Aproxime e afaste com a roda do mouse. Os outros dois tamanhos de pixel estão em Ajustes, Aparência.',
    perguntas: [['Qual visual fica?', ['Original', 'Pixel art', 'Os dois, à escolha']], ['Qual tamanho de pixel?', ['Mais detalhe', 'Médio', 'Pixels grandes']], ['De longe, dá para acompanhar a briga em pixel art?', ['Sim', 'Mais ou menos', 'Não']]] },
  { nome: 'Câmera', minutos: '1 min', faca: 'Ainda na mesma rodada, aperte <kbd>C</kbd> e solte o mouse por uns 40 segundos.',
    perguntas: [['A câmera automática mostrou o que você queria ver?', ['Sim', 'Às vezes', 'Não']], ['O ritmo dos cortes está bom?', ['Lento', 'Bom', 'Rápido']]] },
  { nome: 'Para fechar', minutos: '30 s', faca: 'Sem abrir nada.', perguntas: [['Você assistiria a outra rodada agora?', ['Sim', 'Talvez', 'Não']]] },
];

const T = (s: string) => s.replaceAll('&', '&amp;').replaceAll('"', '&quot;').replaceAll('<', '&lt;');
let q = 0;
const corpo = PARADAS.map((p, i) => `<section><h2>${i + 1}. ${p.nome} <small>${p.minutos}</small></h2><p>${p.faca}</p>
${p.perguntas.map(([t, o]) => { const n = `q${q++}`; return `<fieldset data-p="${T(t)}"><legend>${T(t)}</legend>${o.map((x) => `<label><input type="radio" name="${n}" value="${T(x)}"><span>${T(x)}</span></label>`).join('')}</fieldset>`; }).join('\n')}
<textarea name="n${i}" data-n="${T(p.nome)}" rows="1" placeholder="Algo a mais?" aria-label="Anotação sobre ${T(p.nome)}"></textarea></section>`).join('\n');

const pagina = `<!doctype html><html lang="pt-BR"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>Roteiro de 10 minutos</title>
<style>${ESTILO}
main{max-width:760px;padding-bottom:110px}h2 small{margin-left:8px}section{border-bottom:1px solid var(--linha);padding-bottom:22px}h2{margin-top:28px}kbd{font:600 14px 'Segoe UI',sans-serif;border:1px solid var(--fraca);border-radius:4px;padding:1px 7px}
fieldset{border:0;padding:0;margin:0 0 12px}legend{font-weight:600;padding:0;margin-bottom:6px}fieldset label{display:inline-block;margin:0 8px 6px 0;cursor:pointer}fieldset input{position:absolute;opacity:0}fieldset span{display:block;border:1px solid var(--fraca);border-radius:6px;padding:6px 14px}fieldset input:checked+span{background:var(--tinta);color:var(--fundo);border-color:var(--tinta)}fieldset input:focus-visible+span{outline:3px solid var(--serie);outline-offset:1px}
textarea{width:100%;font:inherit;color:inherit;background:transparent;border:1px solid var(--linha);border-radius:6px;padding:7px 10px;resize:vertical}
#pe{position:fixed;inset:auto 0 0 0;background:var(--fundo);border-top:1px solid var(--linha);padding:12px 24px}#pe div{max-width:712px;margin:auto;display:flex;gap:16px;align-items:center}button{font:600 16px 'Segoe UI',sans-serif;padding:9px 18px;border:0;border-radius:6px;background:var(--tinta);color:var(--fundo);cursor:pointer}</style>
<main><h1>Roteiro de 10 minutos</h1><p>Deixe esta página e <b>Quarteirao.html</b> na mesma pasta. O primeiro link abre o jogo em outra aba: clique em Começar. Os seguintes trocam a rodada nessa mesma aba, já no momento certo.</p><p>Responda o que quiser. As respostas ficam só neste navegador até você copiar.</p>
${corpo}</main>
<div id="pe"><div><button id="copiar">Copiar respostas</button><span id="aviso" role="status"></span></div></div>
<script>const K='bapo.roteiro',campos=[...document.querySelectorAll('input,textarea')];let g={};try{g=JSON.parse(localStorage.getItem(K)||'{}')}catch{}
for(const c of campos){if(c.type==='radio')c.checked=g[c.name]===c.value;else c.value=g[c.name]||'';c.addEventListener('input',()=>{g[c.name]=c.value;try{localStorage.setItem(K,JSON.stringify(g))}catch{}})}
document.getElementById('copiar').onclick=async()=>{const l=['Respostas do roteiro, versão 4.0'];for(const s of document.querySelectorAll('section')){for(const f of s.querySelectorAll('fieldset')){const r=f.querySelector(':checked');if(r)l.push('- '+f.dataset.p+' '+r.value)}const n=s.querySelector('textarea');if(n.value.trim())l.push('- '+n.dataset.n+': '+n.value.trim())}
const t=l.join('\\n'),a=document.getElementById('aviso');if(l.length===1){a.textContent='Nenhuma resposta ainda.';return}try{await navigator.clipboard.writeText(t)}catch{const x=document.createElement('textarea');x.value=t;document.body.append(x);x.select();document.execCommand('copy');x.remove()}a.textContent='Copiado: '+(l.length-1)+(l.length===2?' resposta.':' respostas.')}</script></html>`;
writeFileSync(new URL('../../Roteiro-10-minutos.html', import.meta.url), pagina); console.log(`Roteiro-10-minutos.html: ${PARADAS.length} paradas, ${q} perguntas`);
