import type { AnimalDepositMethod } from '../domain/animal-deposit-method.type';

/** The customer pays an animal's deposit (animals.md §4.2). */
export type PayAnimalDepositCommand = Readonly<{
  userId: string;
  animalId: string;
  idempotencyKey: string;
  method: AnimalDepositMethod;
  channel: 'app' | 'web';
  locale: 'ar' | 'en';
}>;
