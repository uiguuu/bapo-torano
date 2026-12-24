import { type Ajustes, AJUSTES_PADRAO } from './parametros.ts';

/** Conjuntos prontos de ajustes, para comparar a mesma semente. São só ponto de partida: qualquer controle pode mudar depois. */
export interface Perfil { id: 'v3' | 'rapido' | 'carregado' | 'medio' | 'intenso'; nome: string; efeito: string; ajustes: Readonly<Partial<Ajustes>> }

export const PERFIS: readonly Perfil[] = [
  { id: 'rapido', nome: 'Golpe rápido', efeito: 'O golpe sai quase na hora. O resto é igual à versão 3', ajustes: { preparo: 0.25, perigos: 1, transito: 1 } },
  { id: 'medio', nome: 'Caos médio', efeito: 'Golpe rápido, e a briga puxa mais gente', ajustes: { preparo: 0.25, contagio: 1.6, teimosia: 1.6, fragilidade: 1.3, letalidade: 1.2, perigos: 1, transito: 1 } },
  { id: 'intenso', nome: 'Caos intenso', efeito: 'Golpe rápido, a briga toma o quarteirão e elimina perto da metade', ajustes: { preparo: 0.25, contagio: 2.6, teimosia: 3, fragilidade: 2, letalidade: 2, perigos: 1, transito: 1 } },
  { id: 'carregado', nome: 'Golpe carregado', efeito: 'Igual ao golpe rápido, mas com a espera da versão 3 antes de acertar', ajustes: { perigos: 1, transito: 1 } },
  { id: 'v3', nome: 'Regras da versão 3', efeito: 'Tudo em 1×, sem botijões nem trânsito', ajustes: {} },
];
export const doPerfil = (id: Perfil['id']): Ajustes => ({ ...AJUSTES_PADRAO, ...PERFIS.find((p) => p.id === id)!.ajustes });
/** Opções à parte: ligar ou desligar uma delas não faz a rodada sair do perfil. */
export const AVULSOS: ReadonlySet<keyof Ajustes> = new Set<keyof Ajustes>(['tiroteio', 'briga', 'espalha', 'motoristas']);
/** Leva as opções à parte de um conjunto para outro: trocar de perfil não desliga os tiros nem troca de briga. */
export const comAvulsos = (a: Ajustes, de: Ajustes): Ajustes => { const r = { ...a }; for (const k of AVULSOS) r[k] = de[k]; return r; };
/** Como a ladeira abria nas versões 5 e 6, para comparar e para os códigos antigos. */
export const LADEIRA_V6: Readonly<Ajustes> = { ...doPerfil('intenso'), tiroteio: 1, briga: 1, espalha: 1 }, LADEIRA_V5: Readonly<Ajustes> = { ...doPerfil('intenso'), tiroteio: 1 };
/** Como a ladeira abre: a briga da versão 6, com moradores ao volante. */
export const LADEIRA_V7: Readonly<Ajustes> = { ...LADEIRA_V6, motoristas: 1 };
/** Como a vila abre. Com mil pessoas o contágio da ladeira tomaria o mapa em um minuto: aqui a briga anda de um lugar para o outro. */
export const DA_VILA: Readonly<Ajustes> = { ...LADEIRA_V7, contagio: 1.25 };
/** Qual perfil corresponde a estes ajustes, ou null se alguém mexeu num controle. */
export const perfilDe = (a: Ajustes): Perfil | null => PERFIS.find((p) => { const b = doPerfil(p.id); return (Object.keys(b) as (keyof Ajustes)[]).every((k) => AVULSOS.has(k) || a[k] === b[k]); }) ?? null;
