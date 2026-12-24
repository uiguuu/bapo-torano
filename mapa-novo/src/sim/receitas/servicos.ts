import { type Armario, atendimento, COMPRAR, defronte, type Feito, naFrente, seixo, VER } from './comida.ts';
import { DE_COSTAS, type Obreiro, PARA_D, PARA_E, PARA_NOBRE, ret } from './obreiro.ts';

export function farmacia(o: Obreiro): Feito {
  const { r } = o, estante: Armario = { nome: 'estante-remedio', w: [1.8, 2.8], d: 0.42, h: 1.9 }, ilhas = r.chance(0.6); o.abrir({ portas: o.comp(o.rua) > 10.5 ? 2 : 1 });
  const b = atendimento(o, [estante, estante, estante], 'balcao-remedio', { frac: [0.55, 0.85], prof: 0.65 }); o.botijoes.length = 0;
  for (let i = 0; i < Math.max(1, Math.round(o.C / 4)); i++) defronte(o, ilhas ? o.ilha('gondola-remedio', r.entre(1.6, 2.6), 0.85, 1.2, seixo(o, b.v + 1.2, 0.9), 1.05, 1) : o.encostar('estante-remedio', r.entre(1.4, 2.2), 0.42, 1.5, ['E', 'D'], { de: 0.4 }), COMPRAR, 1.3);
  defronte(o, o.encostar('balanca', 0.6, 0.6, 1.3, naFrente(o), { de: 0.3 }), VER); o.encostar('cadeiras', r.entre(1.6, 2.4), 0.55, 0.85, naFrente(o), { de: 0.3 }); if (r.chance(0.6)) defronte(o, o.encostar('cosmeticos', 1.2, 0.45, 1.4, ['E', 'D', 'L'], { de: 0.3 }), VER);
  return { equipe: 2, estilo: ilhas ? 'com gôndolas' : 'com estantes nas paredes' };
}

export function barbearia(o: Obreiro): Feito {
  const { r } = o, beleza = r.chance(0.45); o.abrir({ portas: 1, cozinha: 2.6 });
  const [a, b] = o.util, passo = r.entre(1.55, 1.85), n = Math.max(2, Math.min(5, Math.floor((b - a - 0.2) / passo))), l = n * passo, u0 = r.chance(0.5) ? a + 0.05 : b - l - 0.05;
  o.por('bancada-espelho', ret(u0, u0 + l, 0, 0.42), o.teto('N', 1.9));
  for (let i = 0; i < n; i++) { const u = u0 + (i + 0.5) * passo; o.por(beleza ? 'cadeira-salao' : 'cadeira-barbeiro', ret(u - 0.36, u + 0.36, 1.05, 1.8), 1.15, 2); o.parada(u, 2.3, PARA_NOBRE, VER); if (i < n - 1) o.posto(u + passo / 2, 1.45, i % 2 ? PARA_E : PARA_D); }
  o.encostar('sofa', r.entre(1.7, 2.4), 0.75, 0.8, naFrente(o), { de: 0.35 }); if (o.C * o.F > 50) for (let i = 0; i < 3; i++) defronte(o, o.encostar('cadeiras', r.entre(1.4, 1.9), 0.55, 0.85, ['E', 'D', o.rua, 'L'], { de: 0.3 }), VER);
  defronte(o, o.encostar('caixa', 1.2, 0.6, 1.05, [o.rua, 'E', 'D'], { de: 0.4 }), COMPRAR); o.encostar('lavatorio', 1.4, 0.7, 1, ['E', 'D', 'L'], { de: 0.3 });
  if (!beleza || r.chance(0.3)) defronte(o, o.encostar('fliperama', 0.75, 0.75, 1.6, ['E', 'D', 'L'], { de: 0.35 }), ['vibrar', 'nada', 'falar']); if (r.chance(0.6)) o.encostar('vaso', 0.5, 0.5, 0.9, ['L', 'E', 'D'], { de: 0.4 });
  o.garrafas.push({ x: u0 + l * 0.4, z: 0.25 }); return { equipe: Math.min(2, n - 1), estilo: beleza ? 'salão de beleza' : 'barbearia' };
}

export function oficina(o: Obreiro): Feito {
  const { r, C, F } = o; o.abrir({ portas: o.comp(o.rua) > 10 ? 2 : 1, largura: [3.4, 4.2], vidro: false, cozinha: 2.4 });
  const [a, b] = o.util, bl = Math.min(r.entre(3, 4.6), (b - a) * 0.6), esq = r.chance(0.5), u0 = esq ? a + 0.05 : b - bl - 0.05; defronte(o, o.por('bancada-oficina', ret(u0, u0 + bl, 0, 0.7), o.teto('N', 1.5)), ['limpar', 'nada'], 1.3);
  const u1 = esq ? u0 + bl + 0.3 : a + 0.05, resto = (esq ? b : u0 - 0.3) - u1; if (resto > 1.5) { const w = Math.min(resto - 0.1, 1.6); o.por('armario-ferramentas', ret(u1, u1 + w, 0, 0.6), o.teto('N', 1.8)); } if (resto > 2.7) { o.por('compressor', ret(u1 + 1.75, u1 + 2.6, 0, 0.55), 0.95); if (resto > 3.4) o.botijoes.push({ x: u1 + 2.95, z: 0.28 }); }
  let carros = 0; const querem = C * F > 120 ? 3 : 2, estilo = r.chance(0.5) ? 'carro' : 'fusca';
  for (let i = 0; i < querem; i++) { const p = o.ilha(i % 2 ? 'carro-desmontado' : `${estilo}-no-macaco`, r.entre(3.4, 3.8), 1.65, 1.5, seixo(o, 1.9, 0.8), 1.05, r.int(2)); if (!p) continue; carros++; const deitado = p.vira % 2 === 0; for (const s of [-1, 1]) { const x = deitado ? p.x0 + (p.x1 - p.x0) * 0.6 : (s < 0 ? p.x0 : p.x1) + s * 0.42, z = deitado ? (s < 0 ? p.z0 : p.z1) + s * 0.42 : p.z0 + (p.z1 - p.z0) * 0.6, dir = deitado ? (s < 0 ? DE_COSTAS : PARA_NOBRE) : s < 0 ? PARA_D : PARA_E; if (s < 0) o.posto(x, z, dir); else o.parada(x, z, dir, VER); } }
  for (let i = 0; i < 3; i++) o.encostar('pneus', 0.95, 0.95, r.entre(0.7, 1.2), ['E', 'D', 'L'], { frente: 0.7 }); o.encostar('tambores', 1.2, 0.6, 0.9, ['E', 'D', 'L']); o.encostar('cadeiras', 1.7, 0.55, 0.85, ['E', 'D', o.rua], { de: 0.4 }); if (r.chance(0.7)) o.ilha('motor', 0.9, 0.8, 1.4, seixo(o, 1.9, 0.8), 0.9);
  return { equipe: Math.min(2, Math.max(1, carros)), estilo: `${carros} carros` };
}

export function saude(o: Obreiro): Feito {
  const { r, C, F } = o, raio = r.chance(0.55); o.abrir({ portas: o.comp(o.rua) > 11 ? 2 : 1, largura: [2.5, 3.2], cozinha: 3.6 });
  const [a, b] = o.util, passo = r.entre(2.05, 2.35), sala = raio ? 2.3 : 0, n = Math.max(2, Math.min(6, Math.floor((b - a - sala - 0.2) / passo))), esq = r.chance(0.5), u0 = esq ? a + 0.1 : b - 0.1 - n * passo;
  for (let i = 0; i < n; i++) { const u = u0 + i * passo; o.por('leito', ret(u + 0.05, u + 1.05, 0, 2.05), 0.8); const lado = u + 1.05 + (passo - 1.05) / 2 + 0.02; if (i % 2 === 0) o.posto(lado, 1.15, PARA_E); else o.parada(lado, 1.15, PARA_E, VER); }
  if (raio) { const u = esq ? b - 2.15 : a + 0.15; o.por('raio-x', ret(u, u + 1.9, 0, 0.9), o.teto('N', 1.9)); o.parada(u + 0.95, 1.4, PARA_NOBRE, VER); }
  const w = r.entre(2.6, 3.6), rec = o.ilha('balcao-saude', w, 0.7, 1.05, ret(1, C - 1, 4.4, Math.max(5.2, F - 2.2)), 1.05, 0) ?? o.encostar('balcao-saude', w, 0.7, 1.05, ['L', 'E', 'D'], { frente: 1.2 }); defronte(o, rec, COMPRAR); if (rec && rec.vira === 0) o.posto((rec.x0 + rec.x1) / 2, rec.z0 - 0.45, DE_COSTAS);
  for (let i = 0; i < Math.max(2, Math.round((C * F) / 45)); i++) o.encostar('cadeiras', r.entre(1.8, 2.6), 0.55, 0.85, ['L', 'E', 'D'], { de: 0.35 }); for (let i = 0; i < Math.max(1, Math.round((C * F) / 70)); i++) o.ilha('cadeiras', 2.2, 0.55, 0.85, ret(1, C - 1, 4.2, F - 1), 1, 0);
  for (let i = 0; i < 2; i++) o.encostar('vaso', 0.5, 0.5, 0.9, ['L', 'E', 'D'], { de: 0.3 });
  defronte(o, o.encostar('bebedouro', 0.5, 0.45, 1.2, ['E', 'D', 'L'], { de: 0.35 }), ['beber', 'nada']); o.encostar('armario-remedio', 1.3, 0.45, 1.5, ['E', 'D'], { de: 0.1 }); if (r.chance(0.7)) o.ilha('maca', 1.9, 0.75, 0.85, ret(1, C - 1, 3.4, F - 1), 1);
  return { equipe: 3, estilo: `${n} leitos${raio ? ' e raio-x' : ''}` };
}
