import RAPIER from '@dimforge/rapier3d-deterministic-compat';
import '@fontsource/barlow-semi-condensed/latin-500.css';
import '@fontsource/barlow-semi-condensed/latin-600.css';
import '@fontsource/barlow-semi-condensed/latin-700.css';
import '@fontsource/lilita-one/latin-400.css';
import './ui/estilo.css';
import { type Motor, usarMotor } from './fisica/motor.ts';
import { Laboratorio } from './laboratorio.ts';

await usarMotor(RAPIER as unknown as Motor);
/** Fica à vista para os testes e para quem quiser cutucar pelo console. */
(window as unknown as { lab: Laboratorio }).lab = new Laboratorio();
