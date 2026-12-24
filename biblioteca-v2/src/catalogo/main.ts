import '@fontsource/lilita-one/latin-400.css';
import '@fontsource/barlow-semi-condensed/latin-500.css';
import '@fontsource/barlow-semi-condensed/latin-700.css';
import './estilo.css';
import textoModulos from '../../Modulos.json?raw';
import textoPecas from '../../Elementos.json?raw';
import type { Arquivo, Modulo } from '../base/tipos.ts';
import { baixar, exportar } from './exportar.ts';
import type { Camada } from './maquete.ts';
import { familia, nomeDoUso } from './usos.ts';
import { JOGO, Visor } from './visor.ts';

const el = <E extends HTMLElement>(id: string) => document.getElementById(id) as E;
const LUGARES = (JSON.parse(textoModulos) as Arquivo).modulos, PECAS = (JSON.parse(textoPecas) as Arquivo).modulos;
const num = (v: number, casas = 1) => v.toLocaleString('pt-BR', { maximumFractionDigits: casas });
const tela = el<HTMLCanvasElement>('tela'), painel = el('painel'), dica = el('dica');

let visor: Visor;
try { visor = new Visor(tela); } catch (e) { el('erro').hidden = false; for (const id of ['lista', 'painel', 'barra']) el(id).hidden = true; throw e; }
let aba: 'lugares' | 'pecas' = 'lugares', atual = LUGARES[0]; const fotos = new Map<string, string>(); const filtro = { lugares: '', pecas: '' };
const todos = () => (aba === 'lugares' ? LUGARES : PECAS), daCategoria = (q: string) => todos().filter((m) => !q || m.categoria === q);

const CAMADAS: [Camada, string, string, boolean][] = [
  ['moradores', 'Moradores de exemplo', 'Dão a escala de 1,38 m. Não vão no arquivo.', true], ['pontos', 'Pontos de rotina', 'Onde cada pessoa para, e para onde olha.', false], ['colisores', 'Colisores e portas', 'Vermelho barra a passagem. Verde é entrada.', false],
  ['livre', 'Área por onde dá para andar', 'Calculada a partir da primeira porta.', false], ['grade', 'Grade de 1 metro', '', false], ['altas', 'Manter paredes altas', 'Desligado, a parede some quando taparia o interior.', false], ['opaco', 'Vidro opaco', 'Como fica num editor sem transparência.', false],
];
for (const [id, nome, ajuda, ligada] of CAMADAS) {
  const l = document.createElement('label'); l.className = 'chave'; l.innerHTML = `<input type="checkbox" id="camada-${id}"><span>${nome}${ajuda ? `<small>${ajuda}</small>` : ''}</span>`; el('camadas').append(l);
  const c = l.querySelector('input')!; c.checked = ligada; if (ligada) visor.maquete.ligadas.add(id); c.onchange = () => { visor.maquete.ligar(id, c.checked); if (id === 'pontos' && !c.checked) marcarUso(null); visor.pedir(); };
}

function marcarUso(uso: string | null): void { visor.maquete.destacarUso(uso); for (const b of el('usos').querySelectorAll('button')) b.setAttribute('aria-pressed', String(b.dataset.uso === uso)); visor.pedir(); }
function escolher(m: Modulo, avisar = true): void {
  atual = m; visor.mostrar(m); mostrarDica(null);
  el('nome').textContent = m.nome; el('descricao').textContent = m.descricao ?? `Peça avulsa de ${(m.categoria ?? '').toLowerCase()}, no mesmo formato dos lugares.`; document.title = `${m.nome} · Biblioteca do Bapo Torano`;
  const solidas = m.pecas.filter((p) => p.solido).length, itens = new Set(m.pecas.filter((p) => p.grupo === 'mobiliario').map((p) => p.elemento)).size;
  const portas = m.portas.length + (m.passagens?.length ?? 0), dados: [string, string][] = [['Terreno', `${num(m.largura)} × ${num(m.profundidade)} m`], ['Entradas', portas ? String(portas) : 'nenhuma'], ['Móveis e objetos', String(itens)], ['Pontos de rotina', String(m.pontos.length)], ['Caixas no arquivo', `${num(m.pecas.length)} (${solidas} com colisão)`]];
  el('numeros').replaceChildren(...dados.flatMap(([a, b]) => { const t = document.createElement('dt'), d = document.createElement('dd'); t.textContent = a; d.textContent = b; return [t, d]; }));
  const conta = new Map<string, number>(); for (const p of m.pontos) conta.set(p.uso, (conta.get(p.uso) ?? 0) + 1); el('rotina').hidden = !conta.size;
  el('usos').replaceChildren(...[...conta].map(([uso, n]) => { const li = document.createElement('li'), b = document.createElement('button'); b.dataset.uso = uso; b.setAttribute('aria-pressed', 'false'); b.innerHTML = `<i style="background:${familia(uso).cor}"></i>${nomeDoUso(uso)} <b>${n}</b>`; b.onclick = () => { const liga = b.getAttribute('aria-pressed') !== 'true'; const c = el<HTMLInputElement>('camada-pontos'); if (liga && !c.checked) { c.checked = true; visor.maquete.ligar('pontos', true); } marcarUso(liga ? uso : null); }; li.append(b); return li; }));
  for (const b of el('cartoes').querySelectorAll<HTMLElement>('button')) { const sim = b.dataset.id === m.id; b.setAttribute('aria-current', String(sim)); if (sim) b.scrollIntoView({ block: 'nearest', inline: 'nearest' }); }
  const irmaos = daCategoria(m.categoria ?? '').length; el('exportar-categoria').textContent = `Categoria ${m.categoria} (${irmaos})`;
  if (avisar) history.replaceState(null, '', `#${m.id}`);
}
function trocarAba(nova: typeof aba, abrir?: Modulo): void {
  aba = nova; const categorias = [...new Set(todos().map((m) => m.categoria ?? ''))]; if (abrir && filtro[aba] && abrir.categoria !== filtro[aba]) filtro[aba] = '';
  el<HTMLSelectElement>('categoria').replaceChildren(...['', ...categorias].map((q) => new Option(`${q || 'Todas'} (${daCategoria(q).length})`, q))); el<HTMLSelectElement>('categoria').value = filtro[aba];
  const lista = daCategoria(filtro[aba]), faltam = lista.filter((m) => !fotos.has(m.id));
  el('aba-lugares').setAttribute('aria-selected', String(aba === 'lugares')); el('aba-pecas').setAttribute('aria-selected', String(aba === 'pecas'));
  if (faltam.length) visor.miniaturas(faltam, 300, 210).forEach((f, i) => fotos.set(faltam[i].id, f));
  el('cartoes').className = aba; el('cartoes').replaceChildren(...lista.map((m) => { const b = document.createElement('button'); b.dataset.id = m.id; b.innerHTML = `<img alt="" src="${fotos.get(m.id)}" width="300" height="210"><span>${m.nome}</span>`; b.onclick = () => escolher(m); return b; }));
  el('exportar-todos').textContent = aba === 'lugares' ? `Todos os ${LUGARES.length}` : `Todas as ${PECAS.length}`; escolher(abrir ?? lista[0], !!abrir);
}
el('aba-lugares').onclick = () => trocarAba('lugares', LUGARES.find((m) => !filtro.lugares || m.categoria === filtro.lugares)); el('aba-pecas').onclick = () => trocarAba('pecas', PECAS.find((m) => !filtro.pecas || m.categoria === filtro.pecas));
el<HTMLSelectElement>('categoria').onchange = (e) => { filtro[aba] = (e.target as HTMLSelectElement).value; trocarAba(aba, daCategoria(filtro[aba]).includes(atual) ? atual : daCategoria(filtro[aba])[0]); };

// exportação
const minimo = () => el<HTMLInputElement>('minimo').checked;
el('exportar-um').onclick = () => { baixar(`${atual.id}.json`, exportar([atual], minimo())); mostrarDica(`${atual.id}.json salvo. Importe esse arquivo no editor.`, 3500); };
el('exportar-todos').onclick = () => { const nome = aba === 'lugares' ? 'Modulos.json' : 'Elementos.json'; baixar(nome, exportar(aba === 'lugares' ? LUGARES : PECAS, minimo())); mostrarDica(`${nome} salvo com tudo desta aba.`, 3500); };
const semAcento = (t: string) => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-');
el('exportar-categoria').onclick = () => { const l = daCategoria(atual.categoria ?? ''), nome = `${aba === 'lugares' ? 'Modulos' : 'Elementos'}-${semAcento(atual.categoria ?? 'sem-categoria')}.json`; baixar(nome, exportar(l, minimo())); mostrarDica(`${nome} salvo com ${l.length} ${l.length === 1 ? 'item' : 'itens'}.`, 3500); };

// câmera
const acoes: Record<string, () => void> = { 'girar-e': () => visor.quarto(-1), 'girar-d': () => visor.quarto(1), mais: () => visor.aproximar(1.3), menos: () => visor.aproximar(1 / 1.3), jogo: () => visor.camera(JOGO.yaw, JOGO.pitch), cima: () => visor.camera(0, 1.55) };
for (const [id, f] of Object.entries(acoes)) el(id).onclick = f;
const TECLAS: Record<string, string> = { q: 'girar-e', e: 'girar-d', '+': 'mais', '=': 'mais', '-': 'menos', f: 'jogo', t: 'cima' };
addEventListener('keydown', (e) => {
  if (e.ctrlKey || e.metaKey || e.altKey) return; const id = TECLAS[e.key.toLowerCase()]; if (id) { acoes[id](); return; }
  if (e.target === tela && (e.key === 'ArrowDown' || e.key === 'ArrowUp')) { const l = daCategoria(filtro[aba]); escolher(l[(l.indexOf(atual) + (e.key === 'ArrowDown' ? 1 : -1) + l.length) % l.length]); e.preventDefault(); }
});

// clicar num objeto diz o que ele é
let some = 0; function mostrarDica(t: string | null, tempo = 0): void { clearTimeout(some); dica.hidden = !t; dica.textContent = t ?? ''; if (t && tempo) some = window.setTimeout(() => (dica.hidden = true), tempo); }
const bonito = (n: string) => { const s = n.replace(/-(\d+)$/, '').replaceAll('-', ' '); return s[0].toUpperCase() + s.slice(1); };
let desceu = [0, 0]; tela.addEventListener('pointerdown', (e) => { desceu = [e.clientX, e.clientY]; });
tela.addEventListener('pointerup', (e) => {
  if (Math.hypot(e.clientX - desceu[0], e.clientY - desceu[1]) > 5 || e.button) return;
  const r = visor.maquete.apontar(visor.raio(e.clientX, e.clientY)); visor.maquete.contornar(r?.elemento ?? null); visor.pedir();
  mostrarDica(!r ? null : r.ponto ? `${r.ponto.nome ?? nomeDoUso(r.ponto.uso)} · uso “${r.ponto.uso}”` : `${bonito(r.elemento!)} · ${r.tamanho!.map((v) => num(v, 2)).join(' × ')} m (largura, altura, fundo) · ${r.solido ? 'barra a passagem' : 'sem colisão'}`);
});

el('recolher').onclick = () => { const f = painel.classList.toggle('fechado'); el('recolher').setAttribute('aria-expanded', String(!f)); arrumar(); };
if (innerWidth < 860) { painel.classList.add('fechado'); el('recolher').setAttribute('aria-expanded', 'false'); }
function arrumar(): void {
  const estreito = innerWidth < 860, l = el('lista').getBoundingClientRect(), b = el('barra').getBoundingClientRect(), p = el('painel').getBoundingClientRect();
  visor.tamanho(innerWidth, innerHeight, estreito ? { esquerda: 0, direita: 0, cima: p.top + el('painel').querySelector('header')!.getBoundingClientRect().height, baixo: innerHeight - b.top } : { esquerda: l.right, direita: innerWidth - p.left, cima: 8, baixo: innerHeight - b.top });
}
const daRua = () => { const id = decodeURIComponent(location.hash.slice(1)); return [...LUGARES, ...PECAS].find((m) => m.id === id); };
addEventListener('resize', arrumar); addEventListener('hashchange', () => { const m = daRua(); if (m && m !== atual) trocarAba(PECAS.includes(m) ? 'pecas' : 'lugares', m); });
arrumar(); { const m = daRua(); trocarAba(m && PECAS.includes(m) ? 'pecas' : 'lugares', m); } arrumar();
document.fonts.ready.then(arrumar);
Object.assign(window, { catalogo: { visor, escolher, LUGARES, PECAS, get atual() { return atual; } } });
