/** Os usos dos pontos, em quatro famílias. A cor e o nome aparecem no catálogo e no README. */
const FAMILIAS = {
  trabalho: { cor: '#ffd23f', nome: 'Trabalho' }, compra: { cor: '#4fd8ff', nome: 'Compra' }, pausa: { cor: '#ff8ac0', nome: 'Pausa' }, lazer: { cor: '#7dff9a', nome: 'Lazer e esporte' },
} as const;
const USOS: Record<string, [familia: keyof typeof FAMILIAS, nome: string]> = {
  atendente: ['trabalho', 'Atender'], caixa: ['trabalho', 'Ficar no caixa'], trabalhar: ['trabalho', 'Trabalhar'], cozinhar: ['trabalho', 'Cozinhar'], mecanico: ['trabalho', 'Consertar carro'], frentista: ['trabalho', 'Abastecer'],
  vigiar: ['trabalho', 'Vigiar'], limpar: ['trabalho', 'Limpar'], medicar: ['trabalho', 'Cuidar de paciente'],
  cliente: ['compra', 'Ser atendido'], pagar: ['compra', 'Pagar'], fila: ['compra', 'Esperar na fila'], pegar: ['compra', 'Pegar algo'], apostar: ['compra', 'Fazer aposta'], calibrar: ['compra', 'Calibrar pneu'], entrar: ['compra', 'Entrar'],
  consultar: ['compra', 'Ser consultado'], embarcar: ['compra', 'Embarcar'],
  sentar: ['pausa', 'Sentar'], comer: ['pausa', 'Comer'], beber: ['pausa', 'Beber'], esperar: ['pausa', 'Esperar'], olhar: ['pausa', 'Olhar'], agua: ['pausa', 'Beber água'], trocar: ['pausa', 'Usar o armário'],
  deitar: ['pausa', 'Deitar'], dormir: ['pausa', 'Dormir'], rezar: ['pausa', 'Rezar'], banheiro: ['pausa', 'Usar o banheiro'],
  assistir: ['lazer', 'Assistir'], dancar: ['lazer', 'Dançar'], tocar: ['lazer', 'Tocar'], lutar: ['lazer', 'Lutar'], brincar: ['lazer', 'Brincar'],
  treinar: ['lazer', 'Treinar'], alongar: ['lazer', 'Alongar'], jogar: ['lazer', 'Jogar'], musica: ['lazer', 'Música'],
};
export const familia = (uso: string) => FAMILIAS[USOS[uso]?.[0] ?? 'pausa'];
export const nomeDoUso = (uso: string) => USOS[uso]?.[1] ?? uso;
export const usosConhecidos = Object.keys(USOS);
