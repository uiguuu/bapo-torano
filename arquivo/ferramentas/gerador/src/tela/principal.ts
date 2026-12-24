import './fontes.css';
import './estilo.css';
import { Malha } from '../editor-v1/analise/malha.ts';
import { testarTrajeto, type Resultado } from '../editor-v1/analise/trajeto.ts';
import { lerTexto } from '../editor-v1/modelo/arquivo.ts';
import { oficina } from '../editor-v1/cena/oficina.ts';
import { montarAcervo, type Acervo } from '../nucleo/acervo.ts';
import { codigoDe, FAIXAS, lerCodigo, MINIMO, PADRAO, type Config } from '../nucleo/config.ts';
import { exportar, exportarPopulacao, gerar, Impossivel, type Bairro } from '../nucleo/gerar.ts';
import embutida from '../../dados/embutida.json?raw';
import { botao, el, id, trocarFilhos } from './dom.ts';
import type { Maquete } from './maquete.ts';
import { Maquete as FabricaDeMaquete } from './maquete.ts';
import { pintarPedido } from './pedido.ts';
import { Planta, type Camadas } from './planta.ts';
import { pintarResumo } from './resumo.ts';

const v1: unknown = JSON.parse(embutida), original = montarAcervo([v1], 'Biblioteca v1');
let acervo: Acervo = original, config: Config = { ...PADRAO }, bairro: Bairro | null = null, rotas: Resultado[] = [], vista: 'planta' | 'maquete' = 'planta', maquete: Maquete | null = null, maqueteEmDia = false, erro: string[] = [];
const passado: Config[] = [];
const planta = new Planta(id<HTMLCanvasElement>('planta'), (l) => { planta.destaque = l; planta.pedir(); dizerOnde(l); }, (l) => dizerOnde(l >= 0 ? l : planta.destaque));

// ---------- topo ----------
const voltar = botao('desfazer', 'Bairro anterior', () => { const c = passado.pop(); if (c) pedir(c, false); }, { id: 'voltar' });
const baixar = botao('exportar', 'Baixar mapa', () => { if (bairro) salvar(`${apelido(bairro)}.mapa.json`, exportar(bairro)); }, { id: 'baixar' });
id('acoes').append(voltar, botao('dado', 'Gerar outra', () => sortear(), { classe: 'forte', id: 'outra' }), baixar);

// ---------- barra da prévia ----------
const abas = (['planta', 'maquete'] as const).map((v) => el('button', { type: 'button', 'data-vista': v, 'aria-pressed': String(v === vista), aoClick: () => mudarVista(v) }, v === 'planta' ? 'Planta' : '3D'));
const camada = (nome: keyof Camadas, rotulo: string) => el('button', { type: 'button', 'data-camada': nome, 'aria-pressed': String(planta.camadas[nome]), aoClick: (e: Event) => { planta.camadas[nome] = !planta.camadas[nome]; (e.currentTarget as HTMLElement).setAttribute('aria-pressed', String(planta.camadas[nome])); planta.pedir(); if (nome !== 'nomes') { maqueteEmDia = false; atualizar3D(false); } } }, rotulo);
const modos = ([['abertas', 'Abertas'], ['fechadas', 'Fechadas']] as const).map(([m, nome]) => el('button', { type: 'button', 'data-modo': m, 'aria-pressed': String(m === 'abertas'), aoClick: () => { maquete?.modo(m); modos.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.modo === m))); } }, nome));
const so3d = el('div', { className: 'grupo', role: 'group', 'aria-label': 'Casas na maquete', hidden: true }, ...modos, botao('anti', 'Girar para a esquerda', () => maquete?.girar(-Math.PI / 8), { mudo: true }), botao('horario', 'Girar para a direita', () => maquete?.girar(Math.PI / 8), { mudo: true }));
const zoom = (f: number) => { if (vista === 'planta') { planta.vista.aproximar(f); planta.pedir(); } else maquete?.aproximar(f); };
const nomes = camada('nomes', 'Nomes');
id('barra').append(el('div', { className: 'grupo', role: 'group', 'aria-label': 'Prévia' }, ...abas), el('div', { className: 'grupo', role: 'group', 'aria-label': 'Mostrar' }, camada('pessoas', 'Pessoas'), nomes, camada('caminhos', 'Caminhos')), so3d, el('div', { className: 'grupo fim', role: 'group', 'aria-label': 'Aproximar' }, botao('menos', 'Afastar', () => zoom(1 / 1.3), { mudo: true }), botao('mais', 'Aproximar', () => zoom(1.3), { mudo: true }), botao('tudo', 'Ver tudo', () => (vista === 'planta' ? planta.tudo() : maquete?.tudo()), { mudo: true })));

function mudarVista(v: 'planta' | 'maquete'): void {
  vista = v; abas.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.vista === v))); so3d.hidden = v !== 'maquete'; nomes.hidden = v === 'maquete';
  id('planta').hidden = v !== 'planta'; id('sem-3d').hidden = true;
  if (v === 'maquete') {
    const tela = id<HTMLCanvasElement>('maquete'); tela.hidden = false; const nova = !maquete;
    if (!maquete) try { maquete = new FabricaDeMaquete(tela); } catch { tela.hidden = true; const p = id('sem-3d'); p.hidden = false; p.textContent = 'Este navegador não abriu o 3D. A planta e o arquivo do mapa funcionam normalmente.'; return; }
    medir(); atualizar3D(nova);
  } else { id('maquete').hidden = true; medir(); }
}
function atualizar3D(enquadra: boolean): void { if (vista !== 'maquete' || !maquete || !bairro || maqueteEmDia) return; maquete.mostrar(bairro, rotas, planta.camadas.pessoas, planta.camadas.caminhos, enquadra); maqueteEmDia = true; }
function dizerOnde(l: number): void { const b = bairro, q = b?.lotes[l], n = b?.populacao.porLote[l] ?? 0; id('onde').textContent = q ? `${q.nome}, ${n} ${n === 1 ? 'pessoa' : 'pessoas'}` : ''; }
let medida = '';
function medir(): void { const m = document.querySelector<HTMLElement>('.moldura')!, w = m.clientWidth, h = m.clientHeight, k = `${w}x${h}x${devicePixelRatio}`; if (vista === 'planta') { if (k !== medida) { medida = k; planta.tamanho(w, h); } else planta.pedir(); } else maquete?.palco.tamanho(w, h); }
new ResizeObserver(medir).observe(document.querySelector('.moldura')!);

// ---------- gerar ----------
const PALAVRAS = ['COXINHA', 'PAMONHA', 'CAJUZINHO', 'PIPOCA', 'BRIGADEIRO', 'TAPIOCA', 'FAROFA', 'GOIABADA', 'CANJICA', 'PASTEL', 'PACOCA', 'MARIOLA', 'JILO', 'CUSCUZ', 'QUINDIM', 'MANDIOCA'];
function sortear(): void { const n = crypto.getRandomValues(new Uint32Array(2)); pedir({ ...config, semente: `${PALAVRAS[n[0] % PALAVRAS.length]}${n[1] % (PALAVRAS[n[0] % PALAVRAS.length].length > 9 ? 100 : 1000)}` }); }
function pedir(c: Config, guarda = true): void {
  if (guarda && !erro.length && codigoDe(c, acervo) !== codigoDe(config, acervo)) { passado.push(config); if (passado.length > 60) passado.shift(); }
  const mesmoTamanho = bairro && !erro.length && c.largura === config.largura && c.profundidade === config.profundidade; config = c; erro = [];
  try {
    bairro = gerar(c, acervo); const m = new Malha(bairro.mapa); rotas = bairro.mapa.trajetos.map((t) => testarTrajeto(t, m, bairro!.mapa));
    planta.mostrar(bairro, rotas, !mesmoTamanho); maqueteEmDia = false; atualizar3D(!mesmoTamanho);
    pintarResumo(id('resumo'), bairro, { irAte: (l) => { planta.irAte(l); if (vista === 'maquete') maquete?.irAte(bairro!, l); dizerOnde(l); }, baixarPopulacao: () => { if (bairro) salvar(`${apelido(bairro)}.populacao.json`, exportarPopulacao(bairro)); } });
    try { history.replaceState(null, '', `#${bairro.codigo}`); } catch { /* sem endereço para guardar */ }
    id('planta').setAttribute('aria-label', `Planta de ${bairro.mapa.nome}: ${bairro.planta.quadras.length} quadras e ${bairro.lotes.length} lugares. A lista completa está em Resultado.`);
  } catch (e) { if (!(e instanceof Impossivel)) throw e; erro = e.motivos; }
  mostrarErro(); voltar.disabled = !passado.length; baixar.disabled = erro.length > 0; dizerOnde(-1);
  document.body.classList.toggle('parado', erro.length > 0);
  pintarPedido(id('pedido'), config, codigoDe(config, acervo), acervo, acervo !== original, { mudar: (p) => pedir({ ...config, ...p }), sortear, colar, copiar, biblioteca: () => seletor.click(), original: () => trocarAcervo(original) });
}
/** Diz por que não dá e oferece o pedido possível mais próximo. */
function mostrarErro(): void {
  const c = id('impossivel'); c.hidden = !erro.length; if (!erro.length) return;
  trocarFilhos(c, el('h2', {}, 'Este bairro não cabe no pedido'), ...erro.map((e) => el('p', {}, e)), botao('certo', 'Ajustar para o mais próximo que cabe', () => pedir(ajustar(config), false), { classe: 'forte', id: 'ajustar' }));
}
function ajustar(c: Config): Config {
  const prende = (v: number, [a, b]: readonly [number, number], min = a) => Math.min(b, Math.max(a, min, Math.round(v) || a)), [l, p] = MINIMO[c.tracado], largura = prende(c.largura, FAIXAS.largura, l), profundidade = prende(c.profundidade, FAIXAS.profundidade, p);
  return { ...c, largura, profundidade, populacao: Math.min(prende(c.populacao, FAIXAS.populacao), Math.floor((largura * profundidade) / 6)) };
}
function colar(t: string): void {
  if (!t.trim()) { pedir(config, false); return; }
  try { const l = lerCodigo(t, acervo); pedir(l.config); if (l.aviso) recado(l.aviso, true); } catch (e) { recado((e as Error).message, true); pedir(config, false); }
}
async function copiar(): Promise<void> {
  const c = codigoDe(config, acervo);
  try { await navigator.clipboard.writeText(c); recado('Código copiado.'); } catch { const i = id<HTMLInputElement>('codigo'); i.focus(); i.select(); recado('O código está selecionado. Use Ctrl+C para copiar.'); }
}

// ---------- biblioteca de fora ----------
const seletor = el('input', { type: 'file', accept: '.json,application/json', hidden: true, id: 'seletor', multiple: true, 'aria-label': 'Biblioteca de módulos', aoChange: () => { void abrir([...(seletor.files ?? [])]); seletor.value = ''; } }); document.body.append(seletor);
async function abrir(arquivos: File[]): Promise<void> {
  if (!arquivos.length) return;
  try {
    const crus: unknown[] = [];
    for (const a of arquivos) { const t = await a.text(), lido = lerTexto(t); if (lido.tipo !== 'modulos') throw new Error('Este arquivo é um mapa pronto. Aqui entra uma biblioteca de módulos; mapas se abrem no editor.'); crus.push(JSON.parse(t.replace(/^\ufeff/, ''))); }
    const nome = arquivos.length === 1 ? arquivos[0].name.replace(/\.json$/i, '').slice(0, 40) : `${arquivos.length} arquivos`;
    // Os módulos da v1 continuam valendo. Um id repetido usa a versão do arquivo aberto.
    const novo = montarAcervo([v1, ...crus], `Biblioteca v1 e ${nome}`), novos = novo.modulos.filter((m) => !original.modulos.some((o) => o.id === m.id)).length, trocados = novo.modulos.filter((m) => { const o = original.modulos.find((q) => q.id === m.id); return o && JSON.stringify(o) !== JSON.stringify(m); }).length;
    if (!novos && !trocados) { recado(novo.recusados.length ? `Nenhum módulo deste arquivo serviu. ${novo.recusados[0]}` : 'Esta biblioteca é igual à que já está em uso.', novo.recusados.length > 0); if (novo.recusados.length) trocarAcervo({ ...original, recusados: novo.recusados }); return; }
    trocarAcervo(novo); recado(`${novos} ${novos === 1 ? 'módulo novo' : 'módulos novos'}, ${trocados} ${trocados === 1 ? 'atualizado' : 'atualizados'}, ${novo.recusados.length} de fora.`);
  } catch (e) { recado((e as Error).message, true); }
}
function trocarAcervo(a: Acervo): void { acervo = a; passado.length = 0; const ids = new Set(a.comercios.map((t) => t.id)); pedir({ ...config, tipos: config.tipos?.filter((t) => ids.has(t)) ?? null }, false); }
const solta = id('soltar'), temArquivo = (e: DragEvent) => e.dataTransfer?.types.includes('Files');
window.addEventListener('dragover', (e) => { if (temArquivo(e)) { e.preventDefault(); solta.hidden = false; } }); window.addEventListener('dragleave', (e) => { if (!e.relatedTarget) solta.hidden = true; });
window.addEventListener('drop', (e) => { if (!temArquivo(e)) return; e.preventDefault(); solta.hidden = true; void abrir([...e.dataTransfer!.files]); });

// ---------- miudezas ----------
const apelido = (b: Bairro) => `${b.mapa.nome.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^0-9a-zA-Z]+/g, '-').replace(/^-|-$/g, '').toLowerCase()}-${b.config.semente.toLowerCase()}`;
function salvar(nome: string, texto: string): void { const u = URL.createObjectURL(new Blob([texto], { type: 'application/json' })), a = el('a', { href: u, download: nome }); document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 10_000); recado(`${nome} foi para os seus downloads.`); }
let some = 0;
function recado(t: string, aviso = false): void { clearTimeout(some); const fecha = () => id('recados').replaceChildren(); trocarFilhos(id('recados'), el('div', { className: aviso ? 'recado aviso' : 'recado' }, el('span', {}, t), botao('fechar', 'Fechar aviso', fecha, { mudo: true }))); some = window.setTimeout(fecha, aviso ? 12_000 : 5_000); }
addEventListener('keydown', () => document.body.classList.add('teclado')); addEventListener('pointerdown', () => document.body.classList.remove('teclado'));
addEventListener('hashchange', () => { const h = decodeURIComponent(location.hash.slice(1)); if (h && h !== bairro?.codigo) colar(h); });

medir();
const inicial = (() => { try { return decodeURIComponent(location.hash.slice(1)); } catch { return ''; } })();
if (inicial) colar(inicial); if (!bairro && !erro.length) pedir(config, false);
void document.fonts?.ready.then(() => planta.pedir());
/** Porta de serviço para os testes de navegador. */
Object.assign(window, { gerador: { get bairro() { return bairro; }, get config() { return config; }, get acervo() { return acervo; }, get maquete() { return maquete; }, planta, oficina, exportar: () => (bairro ? exportar(bairro) : '') } });
