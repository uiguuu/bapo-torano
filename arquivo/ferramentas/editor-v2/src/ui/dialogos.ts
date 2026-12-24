import type { Gavetas, Guardado } from '../app/guardar.ts';
import { RESERVA } from '../app/guardar.ts';
import { limpar } from '../modelo/leitor.ts';
import { LIMITES, prender } from '../modelo/limites.ts';
import type { PisoTerreno, Terreno } from '../modelo/tipos.ts';
import { escolha, numero, texto } from './campos.ts';
import { botao, el } from './dom.ts';

/** Janelas. Usam <dialog>, então Esc fecha e o foco volta sozinho para quem abriu. */
function janela(titulo: string, ...corpo: (HTMLElement | null)[]): HTMLDialogElement {
  const d = el('dialog', { 'aria-label': titulo }), fechar = () => d.close();
  d.append(el('header', {}, el('h2', {}, titulo), botao('fechar', 'Fechar', fechar, { mudo: true })), ...corpo.filter((c) => c !== null));
  d.addEventListener('close', () => d.remove()); d.addEventListener('click', (ev) => { if (ev.target === d) { const r = d.getBoundingClientRect(); if (ev.clientX < r.left || ev.clientX > r.right || ev.clientY < r.top || ev.clientY > r.bottom) fechar(); } });
  document.body.append(d); d.showModal(); return d;
}

export function janelaNovo(criar: (nome: string, t: Terreno) => void, exemplo: (qual: 'esquina' | 'ladeira') => void): void {
  let nome = '', t: Terreno = { largura: 40, profundidade: 28, piso: 'grama' };
  const campos = [texto('Nome', () => nome, (v) => { nome = limpar(v); }, LIMITES.texto, 'Mapa sem nome'), numero('Largura', () => t.largura, (v) => { t = { ...t, largura: prender(v, LIMITES.terreno) }; }, LIMITES.terreno, { passo: 1 }), numero('Profundidade', () => t.profundidade, (v) => { t = { ...t, profundidade: prender(v, LIMITES.terreno) }; }, LIMITES.terreno, { passo: 1 }), escolha<PisoTerreno>('Chão', [['grama', 'Grama'], ['terra', 'Terra'], ['cimento', 'Cimento']], () => t.piso, (v) => { t = { ...t, piso: v }; })];
  const d = janela('Novo mapa', el('p', {}, 'O mapa aberto agora fica guardado em Mapas guardados.'), el('form', { method: 'dialog', aoSubmit: () => criar(nome || 'Mapa sem nome', t) }, ...campos.map((c) => c.no), el('div', { className: 'acoes' }, el('button', { type: 'submit', className: 'forte', id: 'criar-vazio' }, 'Criar mapa vazio'), botao(null, 'Abrir o mapa de exemplo', () => { d.close(); exemplo('esquina'); }, { id: 'abrir-exemplo' }), botao(null, 'Abrir a ladeira de exemplo', () => { d.close(); exemplo('ladeira'); }, { id: 'abrir-ladeira' }))));
}

const quando = (n: number) => new Date(n).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' });
export function janelaMapas(g: Gavetas, atual: string | null, abrir: (x: Guardado) => void, copia: () => void, apagado: (id: string) => void): void {
  const lista = el('ul', { className: 'lista guardados' }), nota = el('p', { className: 'nota' });
  const mostrar = () => {
    const xs = g.lista(); nota.textContent = xs.length ? 'Ficam só neste navegador. Para levar a outro computador, exporte o arquivo.' : 'Nenhum mapa guardado neste navegador ainda.';
    lista.replaceChildren(...xs.map((x) => {
      const apagar = botao('apagar', `Apagar ${x.nome}`, () => { if (apagar.dataset.certeza) { g.apagar(x.id); apagado(x.id); mostrar(); (lista.querySelector('button') ?? d.querySelector('button'))?.focus(); return; } apagar.dataset.certeza = '1'; apagar.className = 'perigo'; apagar.textContent = 'Apagar mesmo?'; apagar.addEventListener('blur', mostrar, { once: true }); }, { mudo: true });
      return el('li', { className: 'par' }, el('button', { type: 'button', className: 'linha', aoClick: () => { d.close(); abrir(x); } }, el('span', {}, x.nome || 'Mapa sem nome', x.id === atual && el('em', {}, ' aberto agora'), x.id === RESERVA && el('em', {}, ' cópia automática do mapa anterior')), el('small', {}, `${x.pecas} ${x.pecas === 1 ? 'peça' : 'peças'}, ${quando(x.quando)}`)), apagar);
    }));
  };
  const d = janela('Mapas guardados', nota, lista, el('div', { className: 'acoes' }, botao('guardar', 'Guardar o mapa aberto como cópia nova', () => { copia(); mostrar(); }, { id: 'guardar-copia' }))); mostrar();
}

export function janelaRecusado(arquivo: string, mensagem: string, problemas: readonly string[], titulo = 'Arquivo não aberto'): void {
  const mostra = problemas.slice(0, 12);
  janela(titulo, el('p', {}, el('strong', {}, limpar(arquivo).slice(0, 80)), `. ${mensagem}`), mostra.length ? el('ul', { className: 'problemas' }, ...mostra.map((p) => el('li', {}, p)), problemas.length > mostra.length && el('li', {}, `E mais ${problemas.length - mostra.length}.`)) : null);
}

export function janelaV1(perdas: readonly string[], exportar: () => void): void {
  const d = janela('Exportar para a V1', el('p', {}, 'O primeiro editor e as ferramentas que leem bapo-mapa-1 abrem esta cópia. O seu mapa continua inteiro aqui. Na cópia, muda isto:'), el('ul', { className: 'problemas' }, ...perdas.map((p) => el('li', {}, p))), el('div', { className: 'acoes' }, botao('exportar', 'Exportar a cópia', () => { d.close(); exportar(); }, { id: 'confirmar-v1', classe: 'forte' }), botao(null, 'Cancelar', () => d.close())));
}

const ATALHOS: readonly [string, string][] = [
  ['Selecionar, mover a vista', 'V, H'], ['Rua, calçada, edifício, entrada, trajeto', 'U, C, E, P, T'], ['Relevo, escada, rampa, elevador', 'L, D, M, K'], ['Rua em curva, cruzamento, janela, destrutível', 'B, X, J, Q'], ['Subir e descer de piso, só este piso', 'Page Up, Page Down, I'], ['Girar, girar ao contrário', 'R, Shift+R'], ['Duplicar', 'Ctrl+D'], ['Apagar', 'Delete'], ['Desfazer, refazer', 'Ctrl+Z, Ctrl+Y'],
  ['Escolher tudo', 'Ctrl+A'], ['Largar a ferramenta ou a escolha', 'Esc'], ['Guardar, abrir, exportar', 'Ctrl+S, Ctrl+O, Ctrl+E'], ['Ver tudo, ver o que está escolhido', 'F, G'], ['Aproximar, afastar', '+, −'],
];
export function janelaAjuda(): void {
  const passo = (t: string, d: string) => el('li', {}, el('strong', {}, t), ` ${d}`);
  janela('Como montar um mapa', el('ol', { className: 'passos' },
    passo('Desenhe o chão.', 'Pegue Rua ou Calçada e arraste na planta. Um clique põe o tamanho padrão.'),
    passo('Levante os edifícios.', 'Arraste para dar o tamanho. Depois pegue Entrada e clique numa parede.'),
    passo('Ponha os móveis.', 'Clique numa peça da coluna da esquerda e depois na planta. R gira antes ou depois de pôr.'),
    passo('Suba.', 'Em Terreno, Inclinar faz uma ladeira; Relevo esculpe com o pincel. Na ficha do edifício, escolha quantos andares. Escada, Rampa e Elevador ligam os pisos.'),
    passo('Confira.', 'A aba Avisos mostra o que se sobrepõe e as entradas sem caminho. Trajeto testa a caminhada de um ponto a outro.'),
    passo('Leve com você.', 'Exportar cria o arquivo do mapa. Arraste um arquivo para a janela para abrir.')),
  el('h3', {}, 'Mouse e toque'), el('p', {}, 'A roda aproxima. Botão do meio, botão direito ou Espaço com arraste deslizam a planta. Shift soma peças à escolha. Alt solta da grade. Na prévia, arraste para deslizar e use o botão direito ou Shift para girar. No toque, dois dedos deslizam e aproximam.'),
  el('h3', {}, 'Só com o teclado'), el('p', {}, 'Com o foco na planta, as setas movem a mira e Enter usa a ferramenta ou escolhe a peça. Com uma peça escolhida, as setas movem a peça; Shift anda 5 m. A aba Lista tem todas as peças.'),
  el('h3', {}, 'Atalhos'), el('dl', { className: 'atalhos' }, ...ATALHOS.flatMap(([d, t]) => [el('dt', {}, d), el('dd', {}, t)])),
  el('h3', {}, 'O que este editor não faz'), el('p', {}, 'Ele monta e confere mapas, mas ainda não roda a briga: o jogo não abre estes arquivos. Parede e vidro destrutíveis são só marcas no arquivo, para quem for simular depois. Os trajetos testam uma pessoa andando sozinha.'));
}
