import type { Ensaio } from '../../src/sim/ensaio.ts';
import type { Perfil } from '../../src/sim/perfis.ts';

/** Com que semente cada demonstração abre. Escolhidas entre várias porque nelas a cena se completa; com outra semente pode dar em nada. */
export const DEMONSTRACOES: Record<Ensaio, { semente: number; perfil: Perfil['id'] }> = {
  janela: { semente: 88, perfil: 'intenso' }, escada: { semente: 1, perfil: 'intenso' }, cadeira: { semente: 9, perfil: 'rapido' }, incendio: { semente: 2, perfil: 'medio' },
};
