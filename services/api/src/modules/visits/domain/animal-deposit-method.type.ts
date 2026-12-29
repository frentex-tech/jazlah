import type { ANIMAL_DEPOSIT_METHODS } from './animal-deposit-methods.constants';

export type AnimalDepositMethod = (typeof ANIMAL_DEPOSIT_METHODS)[number];
