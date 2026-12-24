import '../ui/fontes.css';
import '../ui/estilo.css';
import { analisar, type Aviso } from '../analise/avisos.ts';
import { Malha } from '../analise/malha.ts';
import { testarTrajeto, type Resultado } from '../analise/trajeto.ts';
import type { Modo } from '../cena/construcoes.ts';
import { alturasDe, andarDe, aparece, NOME_DO_ANDAR } from '../modelo/alturas.ts';
import { extensoes } from '../modelo/versoes.ts';
import { limpar } from '../modelo/leitor.ts';
import { prender } from '../modelo/limites.ts';
import { mapaDeExemplo } from '../modelo/exemplo.ts';
import { CORES_DE_ROTA } from '../planta/sobreposto.ts';
import { Mao, medida } from '../gestos/mao.ts';
import { Planta } from '../planta/planta.ts';
import { falar, recado } from '../ui/avisador.ts';
import { janelaAjuda } from '../ui/dialogos.ts';
import { botao, el, icone, id } from '../ui/dom.ts';
import { Inspetor, proximoGiro } from '../ui/inspetor.ts';
import { ListaDePecas, mostrarAvisos, mostrarTrajetos, type Ligacoes } from '../ui/listas.ts';
import { Maquete } from '../ui/maquete.ts';
import { Paleta } from '../ui/paleta.ts';
import { Arquivos } from './arquivos.ts';
import { ligarAtalhos } from './atalhos.ts';
import { Editor } from './editor.ts';
import { gavetaDoNavegador, Gavetas } from './guardar.ts';
import { AJUSTES, Loja } from './loja.ts';

/** Liga as partes. Não tem regra de mapa aqui. */
const gavetas = new Gavetas(gavetaDoNavegador()), pref = gavetas.preferencias(), estragado = gavetas.rascunhoEstragado, rascunho = gavetas.rascunho();
const loja = new Loja(rascunho ?? mapaDeExemplo()), editor = new Editor(loja), arquivos = new Arquivos(loja, editor, gavetas);
if (rascunho && typeof pref.atual === 'string' && gavetas.lista().some((x) => x.id === pref.atual)) arquivos.atual = pref.atual;
const encaixes = [0, 0.25, 0.5, 1]; loja.ajustes = { ...AJUSTES, encaixe: encaixes.includes(pref.encaixe as number) ? (pref.encaixe as number) : 0.5, levarDentro: pref.levarDentro !== false };
editor.falar = (t, tom) => recado(t, tom === 'aviso' ? 'aviso' : 'normal', tom === 'desfazer' ? { nome: 'Desfazer', faz: () => editor.desfazer() } : undefined);

// ——— topo ———
const nome = id<HTMLInputElement>('nome-do-mapa'); nome.addEventListener('change', () => { const v = limpar(nome.value); if (v !== loja.mapa.nome) loja.gravar('Mudar nome do mapa', { ...loja.mapa, nome: v }); nome.value = v; });
const desfaz = botao('desfazer', 'Desfazer', () => editor.desfazer(), { atalho: 'Ctrl+Z', mudo: true, id: 'desfazer' }), refaz = botao('refazer', 'Refazer', () => editor.refazer(), { atalho: 'Ctrl+Y', mudo: true, id: 'refazer' }); id('historico').append(desfaz, refaz);
const paraV1 = botao('exportar', 'Para a V1', () => arquivos.exportarV1(), { id: 'exportar-v1' }); paraV1.title = 'Exporta uma cópia simplificada, que o primeiro editor abre';
id('arquivo').append(botao('novo', 'Novo', () => arquivos.novo(), { id: 'novo' }), botao('abrir', 'Abrir', () => arquivos.escolher(), { id: 'abrir', atalho: 'Ctrl+O' }), botao('guardar', 'Guardar', () => arquivos.guardar(), { id: 'guardar', atalho: 'Ctrl+S' }), botao('mapas', 'Mapas guardados', () => arquivos.mapas(), { id: 'mapas' }), botao('exportar', 'Exportar', () => arquivos.exportar(), { id: 'exportar', atalho: 'Ctrl+E', classe: 'forte' }), paraV1, botao('ajuda', 'Ajuda', janelaAjuda, { id: 'ajuda' }));

// ——— planta e maquete ———
const mao = new Mao(loja, editor), planta = new Planta(id<HTMLCanvasElement>('planta'), loja, mao), maquete = new Maquete(loja, mao, guardarPreferencias), palco = maquete.palco; mao.falar = falar;
mao.aoMudar = () => { planta.pedir(); palco?.naMao(mao.fantasma); palco?.pedir(); };
const encaixe = el('select', { id: 'encaixe', aoChange: () => { loja.ajustar({ encaixe: Number(encaixe.value) }); guardarPreferencias(); } }, ...[['1', '1 m'], ['0.5', '0,5 m'], ['0.25', '0,25 m'], ['0', 'livre']].map(([v, t]) => el('option', { value: v }, t))); encaixe.value = String(loja.ajustes.encaixe);
const VISTAS = [['planta', 'Planta'], ['ambas', 'As duas'], ['maquete', '3D']] as const, mesa = id('mesa');
const vistas = () => VISTAS.map(([v, t]) => el('button', { type: 'button', 'data-ver': v, aoClick: () => { mudarVista(v); guardarPreferencias(); } }, t));
function mudarVista(v: string): void { mesa.dataset.vista = v; document.querySelectorAll('[data-ver]').forEach((b) => b.setAttribute('aria-pressed', String((b as HTMLElement).dataset.ver === v))); medir(); }
id('barra-planta').append(el('div', { className: 'grupo', role: 'group', 'aria-label': 'Vista da planta' }, botao('menos', 'Afastar a planta', () => planta.aproximar(1 / 1.3), { mudo: true }), botao('mais', 'Aproximar a planta', () => planta.aproximar(1.3), { mudo: true }), botao('tudo', 'Ver tudo', verTudo, { atalho: 'F', id: 'ver-tudo' })), el('label', {}, 'Encaixe', encaixe), el('div', { className: 'grupo fim', role: 'group', 'aria-label': 'O que mostrar' }, ...vistas()));
id('barra-maquete').append(el('div', { className: 'grupo fim', role: 'group', 'aria-label': 'O que mostrar' }, ...vistas()));

// ——— pisos: só aparecem quando o mapa tem mais de um ———
const pisos = [id('barra-planta'), id('barra-maquete')].map((barra) => {
  const lista = el('select', { 'aria-label': 'Piso mostrado', title: 'Piso mostrado (Page Up e Page Down)', aoChange: () => loja.verAndar(Number(lista.value)) }), so = el('button', { type: 'button', title: 'Esconde os outros pisos (I)', aoClick: () => loja.verAndar(loja.andar, !loja.so) }, 'Só este'), no = el('div', { className: 'grupo pisos', role: 'group', 'aria-label': 'Pisos' }, icone('pilha'), lista, so); barra.querySelector('.fim')!.before(no); return { no, lista, so };
});
function mostrarPisos(): void {
  const n = loja.pisos; if (!loja.mexendo && (loja.andar >= n || (n === 1 && loja.so))) { loja.verAndar(Math.min(loja.andar, n - 1), loja.so && n > 1); return; }
  for (const { no, lista, so } of pisos) { no.hidden = n < 2; if (lista.options.length !== n) lista.replaceChildren(...Array.from({ length: n }, (_, k) => el('option', { value: String(k) }, NOME_DO_ANDAR(k)))); lista.value = String(loja.andar); so.setAttribute('aria-pressed', String(loja.so)); }
}
let enquadrou = false;
function medir(): void {
  const a = id('planta').parentElement!, b = id('maquete').parentElement!; if (a.clientWidth && a.clientHeight) planta.tamanho(a.clientWidth, a.clientHeight); if (b.clientWidth && b.clientHeight) maquete.tamanho(b.clientWidth, b.clientHeight);
  if (!enquadrou && (a.clientWidth || b.clientWidth)) { enquadrou = true; verTudo(); }
}
function verTudo(): void { planta.enquadrar(); palco?.enquadrar(); }
function verEscolha(): void { if (!loja.selecao.size) { verTudo(); return; } planta.enquadrar(loja.selecao); const r = palco?.caixa(loja.selecao); if (r) palco!.enquadrar({ x0: r.x0 - 2, x1: r.x1 + 2, z0: r.z0 - 2, z1: r.z1 + 2 }); }

const divisa = id('divisa'); let parte = 55;
const mudarParte = (p: number) => { parte = Math.round(prender(p, [20, 80])); mesa.style.setProperty('--parte', `${parte}%`); divisa.setAttribute('aria-valuenow', String(parte)); medir(); };
divisa.addEventListener('pointerdown', (ev) => { divisa.setPointerCapture(ev.pointerId); ev.preventDefault(); }); divisa.addEventListener('pointermove', (ev) => { if (!divisa.hasPointerCapture(ev.pointerId)) return; const r = mesa.getBoundingClientRect(); mudarParte(getComputedStyle(mesa).flexDirection === 'column' ? ((ev.clientY - r.top) / r.height) * 100 : ((ev.clientX - r.left) / r.width) * 100); }); divisa.addEventListener('pointerup', guardarPreferencias);
divisa.addEventListener('keydown', (ev) => { const d = { ArrowLeft: -5, ArrowUp: -5, ArrowRight: 5, ArrowDown: 5 }[ev.key]; if (d) { ev.preventDefault(); mudarParte(parte + d); guardarPreferencias(); } });

// ——— ficha ———
const ABAS = [['peca', 'Peça'], ['avisos', 'Avisos'], ['trajetos', 'Trajetos'], ['lista', 'Lista']] as const; let aba: string = 'peca';
const conta = el('span', { className: 'conta', hidden: true }), abas = ABAS.map(([k, t]) => el('button', { type: 'button', role: 'tab', id: `aba-${k}`, 'aria-controls': `painel-${k}`, aoClick: () => mudarAba(k) }, t, k === 'avisos' && conta)); id('abas').append(...abas);
function mudarAba(k: string): void { aba = k; ABAS.forEach(([q], i) => { const sim = q === k; abas[i].setAttribute('aria-selected', String(sim)); abas[i].tabIndex = sim ? 0 : -1; id(`painel-${q}`).hidden = !sim; }); if (k === 'lista') lista.mostrar(); }
id('abas').addEventListener('keydown', (ev) => { const d = { ArrowLeft: -1, ArrowRight: 1 }[(ev as KeyboardEvent).key]; if (!d) return; ev.preventDefault(); const n = (ABAS.findIndex(([k]) => k === aba) + d + ABAS.length) % ABAS.length; mudarAba(ABAS[n][0]); abas[n].focus(); });
const ligacoes: Ligacoes = { loja, editor, irPara: (x, z, ids = []) => { const alvo = loja.mapa.itens.filter((i) => ids.includes(i.id)); if (alvo.length && !alvo.some((i) => aparece(i, loja.mapa, loja.andar, loja.so))) loja.verAndar(andarDe(alvo[0]), false); planta.irPara(x, z); if (palco) { palco.camera.irPara(x, z, 18, palco.piso(x, z)); palco.pedir(); } }, realcar: (ids) => { planta.realce = ids; planta.pedir(); if (maquete.sobre) maquete.sobre.realce = ids; palco?.pedir(); } };
const lista = new ListaDePecas(id('painel-lista'), ligacoes); new Paleta(id('paleta'), loja, editor, () => arquivos.escolher(), () => { const usados = new Set(loja.mapa.itens.map((i) => (i.tipo === 'modulo' ? i.modulo : ''))), modulos = loja.mapa.modulos.filter((m) => usados.has(m.id)), n = loja.mapa.modulos.length - modulos.length; if (n) loja.gravar('Tirar módulos sem uso', { ...loja.mapa, modulos }); editor.falar(n ? `${n} ${n === 1 ? 'módulo tirado' : 'módulos tirados'} da paleta.` : 'O mapa usa todos os módulos.', n ? 'desfazer' : undefined); if (loja.ferramenta.tipo === 'modulo') loja.usar({ tipo: 'selecionar' }); });
new Inspetor(id('painel-peca'), loja, editor); mudarAba('peca');

// ——— conferência: espera a mão parar por um instante e refaz as contas ———
let avisos: Aviso[] = [], rotas: Resultado[] = [], espera = 0, conferido: unknown = null;
function conferir(): void {
  const { mapa } = loja; if (conferido === mapa) return; conferido = mapa;
  const malha = new Malha(mapa); avisos = analisar(mapa, malha); rotas = mapa.trajetos.map((t) => testarTrajeto(t, malha, mapa)); planta.avisos = avisos; planta.rotas = rotas; planta.pedir(); palco?.mostrarRotas(rotas, CORES_DE_ROTA);
  conta.hidden = !avisos.length; conta.textContent = String(avisos.length); conta.classList.toggle('grave', avisos.some((a) => a.nivel === 'problema')); mostrarAvisos(id('painel-avisos'), avisos, ligacoes); mostrarTrajetos(id('painel-trajetos'), rotas, ligacoes);
}

// ——— rascunho e preferências ———
let relogio = 0; const salvo = id('salvo');
function guardarRascunho(): void { clearTimeout(relogio); relogio = 0; if (loja.mexendo) return; const ok = gavetas.guardarRascunho(loja.mapa); salvo.classList.toggle('falhou', !ok); salvo.textContent = ok ? `Rascunho guardado às ${new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}` : 'Rascunho não guardado. Exporte o arquivo.'; }
function guardarPreferencias(): void { gavetas.guardarPreferencias({ encaixe: loja.ajustes.encaixe, levarDentro: loja.ajustes.levarDentro, vista: mesa.dataset.vista, parte, modo: palco?.modo, andando: palco?.andando, desenho: palco?.grossura ?? 'liso', atual: arquivos.atual }); }
arquivos.aoTrocar = () => { guardarPreferencias(); verTudo(); };
window.addEventListener('pagehide', () => { if (relogio) guardarRascunho(); });
window.addEventListener('storage', (ev) => { if (Gavetas.ehRascunho(ev.key)) recado('Outra aba do editor também está guardando o rascunho. Vale a última que mexer; use Guardar para separar os mapas.', 'aviso'); });

const DICAS: Record<string, string> = { selecionar: 'Clique para escolher. Arraste a peça para mover, na planta ou no 3D. No chão da planta, arrastar cerca várias.', mao: 'Arraste para deslizar a planta.', rua: 'Arraste na planta ou no 3D para desenhar a rua.', calcada: 'Arraste na planta ou no 3D para desenhar a calçada.', edificio: 'Arraste na planta ou no 3D para levantar o edifício.', entrada: 'Clique na parede de um edifício.', janela: 'Clique na parede de um edifício para pôr uma janela no piso mostrado.', quebra: 'Clique numa parede para marcar o trecho que pode ser destruído. É só um dado no arquivo.', relevo: 'Arraste para esculpir o terreno. O pincel, o raio e a força ficam na aba Peça.', via: 'Clique ponto a ponto. Enter ou clique duplo termina, Backspace volta um ponto, Esc larga.' };
function mostrarDica(): void { const f = loja.ferramenta; id('dica').textContent = f.tipo === 'ligacao' ? `Clique onde vai ficar. O pé está ${proximoGiro(editor.giroNovo)} e sobe para o lado oposto. R gira. Esc larga.` : f.tipo === 'movel' || f.tipo === 'modulo' || f.tipo === 'cruzamento' ? `Clique na planta ou no 3D para pôr. R gira; a frente está ${proximoGiro(editor.giroNovo)}. Esc larga.` : f.tipo === 'trajeto' ? 'Clique na partida e depois no destino. Esc larga.' : DICAS[f.tipo]; }
mao.aoMoverPonteiro = (p) => { id('onde').textContent = p ? `X ${medida(p.x)}  Z ${medida(p.z)}${alturasDe(loja.mapa).plano ? '' : `  Y ${medida(alturasDe(loja.mapa).ate(p.x, p.z, loja.andar).y)}`}` : ''; };

loja.ouvir(['mapa'], () => { palco?.montar(loja.mapa); clearTimeout(espera); espera = window.setTimeout(conferir, 90); clearTimeout(relogio); relogio = window.setTimeout(guardarRascunho, 500); });
loja.ouvir(['mapa', 'andar'], mostrarPisos); loja.ouvir(['mapa'], () => { paraV1.hidden = !extensoes(loja.mapa).length; });
loja.ouvir(['mapa', 'selecao'], () => { if (aba === 'lista') lista.mostrar(); if (document.activeElement !== nome) nome.value = loja.mapa.nome; const d = loja.podeDesfazer, r = loja.podeRefazer; desfaz.disabled = !d; refaz.disabled = !r; desfaz.title = d ? `Desfazer: ${d} (Ctrl+Z)` : 'Nada para desfazer'; refaz.title = r ? `Refazer: ${r} (Ctrl+Y)` : 'Nada para refazer'; });
loja.ouvir(['selecao'], () => { if (loja.selecao.size && aba !== 'lista' && aba !== 'avisos') mudarAba(loja.mapa.trajetos.some((t) => loja.selecao.has(t.id)) ? 'trajetos' : 'peca'); });
loja.ouvir(['ferramenta'], () => { mostrarDica(); if (loja.ferramenta.tipo === 'trajeto') mudarAba('trajetos'); else if (['entrada', 'relevo', 'via'].includes(loja.ferramenta.tipo) && !loja.selecao.size) mudarAba('peca'); }); loja.ouvir(['ajustes'], guardarPreferencias);
ligarAtalhos({ loja, editor, mao, aproximar: (f) => { if (mesa.dataset.vista === 'maquete') { palco?.camera.aproximar(f); palco?.pedir(); } else planta.aproximar(f); }, arquivos, verTudo, verEscolha });

// O contorno de foco da planta só aparece para quem anda pelo teclado.
window.addEventListener('keydown', (ev) => { if (ev.key === 'Tab' || ev.key.startsWith('Arrow')) document.body.classList.add('teclado'); }, true); window.addEventListener('pointerdown', () => document.body.classList.remove('teclado'), true);

// ——— arrastar arquivo para a janela ———
let camadas = 0; const temArquivo = (ev: DragEvent) => !!ev.dataTransfer?.types.includes('Files'), solta = id('soltar');
window.addEventListener('dragenter', (ev) => { if (temArquivo(ev)) { camadas++; solta.hidden = false; } }); window.addEventListener('dragleave', () => { camadas = Math.max(0, camadas - 1); if (!camadas) solta.hidden = true; });
window.addEventListener('dragover', (ev) => { if (temArquivo(ev)) ev.preventDefault(); }); window.addEventListener('drop', (ev) => { if (!temArquivo(ev)) return; ev.preventDefault(); camadas = 0; solta.hidden = true; void arquivos.receber([...ev.dataTransfer!.files]); });

// ——— primeira vista ———
palco?.montar(loja.mapa); if (['fechadas', 'cortadas'].includes(pref.modo as string)) maquete.mudarModo(pref.modo as Modo); if (typeof pref.desenho === 'string') maquete.mudarDesenho(pref.desenho); if (pref.andando === false || (pref.andando === undefined && matchMedia('(prefers-reduced-motion: reduce)').matches)) maquete.mudarAndar(false);
mudarVista(VISTAS.some(([v]) => v === pref.vista) ? (pref.vista as string) : matchMedia('(max-width: 900px)').matches ? 'planta' : 'ambas'); mudarParte(typeof pref.parte === 'number' && Number.isFinite(pref.parte) ? pref.parte : 55); new ResizeObserver(medir).observe(mesa); mostrarDica(); loja.avisar('mapa', 'selecao'); conferir();
// As fontes vêm embutidas, mas só valem no canvas depois de abertas.
void Promise.all(['400 20px "Lilita One"', '600 13px "Barlow Semi Condensed"', '700 13px "Barlow Semi Condensed"'].map((f) => document.fonts.load(f))).then(() => { planta.pedir(); palco?.refazerPlacas(); });
if (estragado) recado('O rascunho guardado estava com defeito e não abriu. O mapa de exemplo está no lugar.', 'aviso'); else if (!gavetas.funciona) recado('Este navegador não está guardando dados do site. Exporte o arquivo antes de fechar.', 'aviso');
Object.assign(window, { editorDeMapas: { loja, planta, palco, maquete, mao, get avisos() { return avisos; }, get rotas() { return rotas; } } });
