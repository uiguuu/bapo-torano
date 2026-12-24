import RAPIER from '@dimforge/rapier3d-deterministic-compat';
import { type Motor, usarMotor } from '../src/fisica/motor.ts';
await usarMotor(RAPIER as unknown as Motor);
