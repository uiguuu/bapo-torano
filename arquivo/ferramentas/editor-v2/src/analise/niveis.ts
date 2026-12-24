import { alturasDe, andarDe, ateDe, lanceDe, NOME_DO_ANDAR } from '../modelo/alturas.ts';
import { INCLINACAO } from '../modelo/limites.ts';
import { menorRaio } from '../modelo/manchas.ts';
import { passagens } from '../modelo/geometria.ts';
import type { Item, Ligacao, Mapa } from '../modelo/tipos.ts';
import { aspas, metros, type Aviso } from './avisos.ts';
import type { Malha } from './malha.ts';

const porCento = (v: number) => `${(Math.round(v * 1000) / 10).toLocaleString('pt-BR')}%`;
/** O que só dá errado quando há altura: piso que não existe, escada que não chega, andar sem acesso. E curva fechada demais. */
export function niveis(mapa: Mapa, m: Malha): Aviso[] {
  const saida: Aviso[] = [], a = alturasDe(mapa);
  const por = (i: Item, chave: string, nivel: Aviso['nivel'], texto: string) => saida.push({ id: `n:${i.id}:${chave}`, nivel, grupo: 'altura', texto, itens: [i.id], x: i.x, z: i.z });
  for (const i of mapa.itens) {
    const eu = aspas(i, mapa);
    if (i.tipo === 'via') { const r = menorRaio(i), meia = i.largura / 2 + i.calcada; if (r < meia) por(i, 'curva', 'atencao', `${eu} tem uma curva fechada demais para a largura: o lado de dentro se dobra. Afaste os pontos.`); }
    if ((i.tipo === 'movel' || i.tipo === 'modulo') && andarDe(i) && a.superficie(i.x, i.z, andarDe(i)) === null) por(i, 'solto', 'problema', `${eu} está no ${NOME_DO_ANDAR(andarDe(i))}, mas ali não existe esse piso.`);
    if (i.tipo === 'ligacao') ligacao(i, eu);
  }
  for (const p of a.plataformas) {
    if (p.item.tipo !== 'edificio' || !p.item.portas.length) continue; const portas = passagens(p.item, mapa);
    for (let k = 0; k < p.pisos; k++) {
      // No térreo com porta, o aviso é da porta.
      if (p.pisos === 1 || (k === 0 && portas.some((q) => !q.andar))) continue; let livre = false, chega = false;
      m.varrer(p.r, -0.3, (i) => { const c = i + k * m.n; if (m.livre[c]) { livre = true; if (m.publicas.has(m.regiao[c])) chega = true; } });
      if (livre && !chega) { const terraco = k === p.pisos - 1 && p.item.telhado === 'terraco'; por(p.item, `andar${k}`, terraco ? 'atencao' : 'problema', `Ninguém chega ao ${terraco ? 'terraço' : k ? NOME_DO_ANDAR(k) : 'térreo'} de ${aspas(p.item, mapa)}. Falta escada, elevador ou uma entrada nesse piso.`); }
    }
  }
  return saida;

  function ligacao(l: Ligacao, eu: string): void {
    const k = lanceDe(l, mapa), ate = ateDe(l), de = andarDe(l), destino = ate ? `ao ${NOME_DO_ANDAR(ate)}` : 'ao terreno do outro lado';
    if (de && a.superficie(l.x, l.z, de) === null) { por(l, 'solto', 'problema', `${eu} começa no ${NOME_DO_ANDAR(de)}, mas ali não existe esse piso.`); return; }
    if (k.alvo === null) { por(l, 'topo', 'problema', `${eu} não chega a lugar nenhum: não há ${NOME_DO_ANDAR(ate)} no topo.`); return; }
    if (!k.achou) { const d = k.y1 - k.alvo; por(l, 'topo', 'problema', `${eu} acaba ${metros(Math.abs(d))} ${d > 0 ? 'acima' : 'abaixo'} do piso, em vez de chegar ${destino}.`); return; }
    if (Math.abs(k.sobe) < 0.1) { por(l, 'nada', 'atencao', `${eu} não vence altura nenhuma. Ponha num desnível ou escolha o piso do topo.`); return; }
    if (l.forma === 'escada' && k.inclinacao > INCLINACAO.escada) por(l, 'ingreme', 'problema', `${eu} é íngreme demais: sobe ${metros(Math.abs(k.sobe))} em ${metros(k.corre)}. Aumente a profundidade para pelo menos ${metros(Math.ceil((Math.abs(k.sobe) / INCLINACAO.escada) * 10) / 10)}.`);
    if (l.forma === 'rampa' && k.inclinacao > INCLINACAO.rampa) por(l, 'ingreme', 'problema', `${eu} é íngreme demais: ${porCento(k.inclinacao)}. Aumente a profundidade para pelo menos ${metros(Math.ceil((Math.abs(k.sobe) / INCLINACAO.rampa) * 10) / 10)}.`);
    const tapados = m.tapados.get(l.id) ?? []; if (tapados.length) por(l, 'porta', 'problema', `${eu} está com a porta tapada ${ate === de ? 'em um dos lados' : `no ${tapados.map((n) => (n ? `${n}º andar` : 'térreo')).join(', no ')}`}.`);
  }
}
