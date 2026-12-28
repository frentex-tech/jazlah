import { Injectable } from '@nestjs/common';
import { notImplemented } from '@common/errors/not-implemented';
import type { PayAnimalDepositCommand } from './pay-animal-deposit-command.type';

/**
 * The customer pays an animal's deposit online or from the wallet (animals.md §4.2).
 * Stub: answers NOT_IMPLEMENTED until #167's logic lands.
 */
@Injectable()
export class PayAnimalDepositUseCase {
  execute(input: PayAnimalDepositCommand): Promise<never> {
    return notImplemented('#167', input);
  }
}
