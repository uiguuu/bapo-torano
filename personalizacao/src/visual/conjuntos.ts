import type { Encaixe } from '../pecas/tipos.ts';
import { vestir, type Visual } from './formato.ts';

/** Uniformes e trajes prontos. Todos genéricos e originais, sem marca nem escudo. Cada um é só uma lista de peças do catálogo. */
type Receita = Partial<Record<Encaixe, [id: string, ...cores: string[]]>>;
const RECEITAS: [nome: string, Receita][] = [
  ['Cozinha', { chapeu: ['chef'], bigode: ['bigodao'], roupa: ['dolma'], calca: ['pijama', '#39405e', '#5b648a'], sapato: ['social'] }],
  ['Garçom', { cabelo: ['curto'], bigode: ['fininho'], roupa: ['colete-social'], calca: ['comprida', '#2b2f3a', '#1b1e27'], sapato: ['social', '#20222c', '#3a3d4a'] }],
  ['Feirante', { chapeu: ['palha'], bigode: ['bigodao', '#5b2c17'], roupa: ['avental'], calca: ['bermuda'], sapato: ['chinelo'] }],
  ['Obra', { chapeu: ['obra'], bigode: ['ferradura', '#5b2c17'], roupa: ['refletivo'], calca: ['jeans'], sapato: ['bota'] }],
  ['Limpeza urbana', { chapeu: ['bone', '#f2662a', '#e6f56a'], roupa: ['limpeza'], calca: ['refletiva'], sapato: ['bota', '#3a3d4a', '#20222c'], extra: ['apito'] }],
  ['Bombeiro', { chapeu: ['bombeiro'], roupa: ['bombeiro'], calca: ['refletiva', '#c9a04e', '#f5f06a'], sapato: ['galocha', '#2b2f3a', '#ffcf3f'] }],
  ['Enfermagem', { cabelo: ['coque', '#3a2418', '#fdfbf4'], roupa: ['enfermagem'], calca: ['comprida', '#4fb3a0', '#3b9384'], sapato: ['tenis', '#fdfbf4', '#cfd8dc'], extra: ['estetoscopio'] }],
  ['Laboratório', { cabelo: ['espetado', '#e9e4d6'], oculos: ['redondo', '#3464a8'], roupa: ['jaleco'], calca: ['comprida'], sapato: ['social'] }],
  ['Carteiro', { chapeu: ['quepe'], roupa: ['social', '#ffd45e', '#2b4a86'], calca: ['comprida', '#2b4a86', '#1f3563'], sapato: ['tenis', '#20222c', '#fff8ea'], extra: ['bolsa'] }],
  ['Oficina', { chapeu: ['bone-virado', '#3464a8', '#1f3f6b'], roupa: ['macacao', '#3464a8', '#fff4e0'], sapato: ['bota'] }],
  ['Futebol de várzea', { chapeu: ['faixa'], roupa: ['varzea'], calca: ['esporte'], sapato: ['chuteira'], extra: ['medalha'] }],
  ['Escritório', { cabelo: ['coroinha'], oculos: ['quadrado', '#20222c'], roupa: ['terno'], calca: ['comprida', '#39405e', '#20222c'], sapato: ['social'] }],
  ['São João', { chapeu: ['palha', '#f2c95c', '#3f7fd0'], cabelo: ['chiquinhas'], roupa: ['vestido'], sapato: ['bota'] }],
  ['Arrasta-pé', { chapeu: ['couro'], bigode: ['cavanhaque'], roupa: ['xadrez'], calca: ['jeans'], sapato: ['bota'], extra: ['violao'] }],
  ['Praia', { chapeu: ['pescador', '#fff4e0', '#36a9c9'], oculos: ['escuro'], roupa: ['florida'], calca: ['esporte', '#36a9c9', '#ffe08a'], sapato: ['chinelo'], extra: ['boia'] }],
  ['Bloco de rua', { chapeu: ['flor'], cabelo: ['black'], oculos: ['estrela'], roupa: ['regata', '#36a9c9', '#ffd45e'], calca: ['saia', '#d8317f', '#ffd45e'], sapato: ['tenis', '#ffcf3f', '#fff8ea'] }],
  ['Domingo de manhã', { cabelo: ['cachos'], roupa: ['listrada', '#fdfbf4', '#9fd0e8'], calca: ['pijama'], sapato: ['pantufa'] }],
  ['Achado na rua', { chapeu: ['cone'], oculos: ['natacao'], bigode: ['enrolado'], roupa: ['moletom', '#ff8a3d', '#fff4e0'], sapato: ['galocha'] }],
];
export const CONJUNTOS: readonly Visual[] = RECEITAS.map(([nome, r]) => ({ nome, pecas: Object.fromEntries(Object.entries(r).map(([e, [id, ...cores]]) => [e, vestir(`${e}.${id}`, cores)])) }));
