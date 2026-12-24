/** Onde um nome pode partir: depois de espaço ou sublinhado, entre minúscula e maiúscula, entre letra e número. */
function pontosDeQuebra(l: string[]): number[] {
  const r: number[] = []; for (let i = 1; i < l.length; i++) { const a = l[i - 1], b = l[i]; if (/[\s_\-.]/.test(a) || (/\p{Ll}/u.test(a) && /\p{Lu}/u.test(b)) || (/\p{L}/u.test(a) && /\d/.test(b)) || (/\d/.test(a) && /\p{L}/u.test(b))) r.push(i); } return r;
}
const partir = new Intl.Segmenter('pt-BR', { granularity: 'grapheme' });
/** Letras inteiras, com acento e figurinha composta contando uma só. */
export const letras = (s: string): string[] => [...partir.segment(s)].map((x) => x.segment);

/** Nome em uma ou duas linhas, o mais parelhas que der. cabe é quantas letras uma linha aguenta sem espremer: só então um nome sem espaço é partido no meio. */
export function quebrarNome(nome: string, cabe: number): string[] {
  const l = letras(nome.trim()), junta = (a: number, b?: number) => l.slice(a, b).join('').trim(), espacos = l.map((c, i) => (c === ' ' ? i + 1 : 0)).filter(Boolean);
  if (l.length <= 5 || (l.length <= cabe && !espacos.length)) return [junta(0)];
  const onde = espacos.length && l.length <= cabe * 2 ? espacos : pontosDeQuebra(l), melhor = (o: number[]) => o.reduce((a, i) => (Math.max(i, l.length - i) < Math.max(a, l.length - a) ? i : a), o[0]); let i = onde.length ? melhor(onde) : 0;
  if (!i || Math.max(i, l.length - i) > Math.max(cabe, l.length * 0.72)) i = melhor([...onde, Math.ceil(l.length / 2)]);
  return [junta(0, i), junta(i)].filter(Boolean);
}
/** Texto corrido em linhas que cabem na largura. Palavra maior que a linha é partida. */
export function quebrarTexto(texto: string, largura: number, medir: (t: string) => number): string[] {
  const r: string[] = []; let atual = '';
  for (let palavra of texto.split(/\s+/)) {
    if (medir(atual ? `${atual} ${palavra}` : palavra) <= largura) { atual = atual ? `${atual} ${palavra}` : palavra; continue; }
    if (atual) r.push(atual); atual = '';
    while (medir(palavra) > largura) { const l = letras(palavra); let k = l.length - 1; while (k > 1 && medir(l.slice(0, k).join('')) > largura) k--; r.push(l.slice(0, k).join('')); palavra = l.slice(k).join(''); }
    atual = palavra;
  }
  if (atual) r.push(atual); return r;
}
