// Gera ../arquivo/versoes-antigas/Roteiro-v7.html: três paradas que abrem direto na cena, já enquadradas, e uma rodada livre. Só pergunta; não sugere resposta.
// Os roteiros das versões anteriores são feitos pelos fontes guardados em arquivo/ e ficam como estão.
import { writeFileSync } from 'node:fs';
import { ESCOLHIDAS } from '../src/jogo/escolhidas.ts';
import { ESTILO } from './apoio/relatorio-pagina.ts';

const link = (titulo: string, texto: string, olhar: string) => { const e = ESCOLHIDAS.find((x) => x.titulo === titulo); if (!e) throw new Error(`Sem rodada: ${titulo}`); return `<a target="bapo" href="Ladeira-v7.html${e.codigo.slice(e.codigo.indexOf('#')).replace(/&conf=\w+$/, '').concat(`&olhar=${olhar}`).replaceAll('&', '&amp;')}">${texto}</a>`; };
interface Parada { nome: string; minutos: string; faca: string; perguntas: [texto: string, opcoes: string[]][]; aberta?: string }
const PARADAS: Parada[] = [
  { nome: 'Briga lotada', minutos: '1 min', faca: `Abra ${link('Briga lotada', 'a briga no bar', '1.6,-0.8,8')}. A câmera começa parada em cima dela. Depois aperte <kbd>C</kbd> para a câmera automática, ou veja ${link('Briga lotada', 'a mesma briga já com ela', 'auto')}.`,
    perguntas: [['Deu para ver quem batia em quem?', ['Sim', 'Às vezes', 'Não']], ['A câmera ficou', ['Parada demais', 'Certa', 'Ainda mexe demais']]] },
  { nome: 'Gente ao volante', minutos: '1 min', faca: `Veja ${link('Dois amigos pegam um carro', 'dois amigos pegarem um carro', '-1,10.6,7')}, ${link('Fugiu de carro', 'alguém fugir de carro', '5,12,9')} e ${link('Capotou, e quem dirigia voou', 'uma capotagem com gente dentro', '17,10.5,9')}.`,
    perguntas: [['Dá para ver quem está dirigindo?', ['Sim', 'Às vezes', 'Não']], ['A quantidade de gente nos carros está', ['Pouca', 'Certa', 'Demais']], ['Sem capota ficou bom?', ['Sim', 'Tanto faz', 'Prefiro carro fechado']]] },
  { nome: 'Explosão', minutos: '30 s', faca: `Abra ${link('Dos botijões ao carro', 'a explosão em cadeia', '18.4,6.6,11')}, com som. Em três segundos ela começa.`,
    perguntas: [['O tamanho da explosão está', ['Fraco', 'Certo', 'Exagerado']], ['O som está', ['Fraco', 'Certo', 'Exagerado']], ['A tremidinha da câmera na explosão', ['Tira', 'Deixa assim', 'Pode mais']]] },
  { nome: 'Uma rodada sua', minutos: 'até cansar', faca: 'Abra <a target="bapo" href="Ladeira-v7.html">Ladeira-v7.html</a>, comece e assista em velocidade normal. Pare quando quiser.', perguntas: [['Você assistiria a outra rodada agora?', ['Sim', 'Talvez', 'Não']]],
    aberta: 'Em que momento você perdeu o interesse, e o que estava acontecendo na tela?' },
];

const T = (s: string) => s.replaceAll('&', '&amp;').replaceAll('"', '&quot;').replaceAll('<', '&lt;');
let q = 0;
const corpo = PARADAS.map((p, i) => `<section><h2>${i + 1}. ${p.nome} <small>${p.minutos}</small></h2><p>${p.faca}</p>
${p.perguntas.map(([t, o]) => { const n = `q${q++}`; return `<fieldset data-p="${T(t)}"><legend>${T(t)}</legend>${o.map((x) => `<label><input type="radio" name="${n}" value="${T(x)}"><span>${T(x)}</span></label>`).join('')}</fieldset>`; }).join('\n')}
${p.aberta ? `<label class="aberta" for="n${i}">${T(p.aberta)}</label>` : ''}<textarea id="n${i}" name="n${i}" data-n="${T(p.aberta ?? p.nome)}" rows="${p.aberta ? 3 : 1}" ${p.aberta ? 'placeholder="Exemplo: aos 50 s, quando..."' : `placeholder="Algo a mais?" aria-label="Anotação sobre ${T(p.nome)}"`}></textarea></section>`).join('\n');

const pagina = `<!doctype html><html lang="pt-BR"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>Roteiro da versão 7</title>
<style>${ESTILO}
main{max-width:760px;padding-bottom:110px}h2 small{margin-left:8px}section{border-bottom:1px solid var(--linha);padding-bottom:22px}h2{margin-top:28px}kbd{font:600 14px 'Segoe UI',sans-serif;border:1px solid var(--fraca);border-radius:4px;padding:1px 7px}
fieldset{border:0;padding:0;margin:0 0 12px}legend{font-weight:600;padding:0;margin-bottom:6px}fieldset label{display:inline-block;margin:0 8px 6px 0;cursor:pointer}fieldset input{position:absolute;opacity:0}fieldset span{display:block;border:1px solid var(--fraca);border-radius:6px;padding:6px 14px}fieldset input:checked+span{background:var(--tinta);color:var(--fundo);border-color:var(--tinta)}fieldset input:focus-visible+span{outline:3px solid var(--serie);outline-offset:1px}
label.aberta{display:block;font-weight:600;margin-bottom:6px}textarea{width:100%;font:inherit;color:inherit;background:transparent;border:1px solid var(--linha);border-radius:6px;padding:7px 10px;resize:vertical}
#pe{position:fixed;inset:auto 0 0 0;background:var(--fundo);border-top:1px solid var(--linha);padding:12px 24px}#pe div{max-width:712px;margin:auto;display:flex;gap:16px;align-items:center}button{font:600 16px 'Segoe UI',sans-serif;padding:9px 18px;border:0;border-radius:6px;background:var(--tinta);color:var(--fundo);cursor:pointer}</style>
<main><h1>Roteiro da versão 7</h1><p>Deixe esta página e <b>Ladeira-v7.html</b> na mesma pasta. O primeiro link abre o jogo em outra aba: clique em Começar. Os seguintes trocam a rodada nessa mesma aba, já no lugar e no momento certos.</p><p>Responda o que quiser. As respostas ficam só neste navegador até você copiar.</p>
${corpo}</main>
<div id="pe"><div><button id="copiar">Copiar respostas</button><span id="aviso" role="status"></span></div></div>
<script>const K='bapo.roteiro-7',campos=[...document.querySelectorAll('input,textarea')];let g={};try{g=JSON.parse(localStorage.getItem(K)||'{}')}catch{}
for(const c of campos){if(c.type==='radio')c.checked=g[c.name]===c.value;else c.value=g[c.name]||'';c.addEventListener('input',()=>{g[c.name]=c.value;try{localStorage.setItem(K,JSON.stringify(g))}catch{}})}
document.getElementById('copiar').onclick=async()=>{const l=['Respostas do roteiro, versão 7.0'];for(const s of document.querySelectorAll('section')){for(const f of s.querySelectorAll('fieldset')){const r=f.querySelector(':checked');if(r)l.push('- '+f.dataset.p+' '+r.value)}const n=s.querySelector('textarea');if(n.value.trim())l.push('- '+n.dataset.n+(/\\?$/.test(n.dataset.n)?' ':': ')+n.value.trim())}
const t=l.join('\\n'),a=document.getElementById('aviso');if(l.length===1){a.textContent='Nenhuma resposta ainda.';return}try{await navigator.clipboard.writeText(t)}catch{const x=document.createElement('textarea');x.value=t;document.body.append(x);x.select();document.execCommand('copy');x.remove()}a.textContent='Copiado: '+(l.length-1)+(l.length===2?' resposta.':' respostas.')}</script></html>`;
writeFileSync(new URL('../../arquivo/versoes-antigas/Roteiro-v7.html', import.meta.url), pagina); console.log(`Roteiro-v7.html: ${PARADAS.length} paradas, ${q} perguntas`);
