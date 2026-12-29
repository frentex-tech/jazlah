import { Inject, Injectable } from '@nestjs/common';
import { AppError } from '@common/errors/app-error';
import { ErrorCode } from '@common/errors/error-code.enum';
import { TransactionRunner } from '@infra/database/transaction-runner';
import { LockOccasionRequestForLinkUseCase } from '@modules/occasions';
import { FeatureFlagsService } from '@modules/settings';
import { ReservedAnimalStateMachine } from '../domain/reserved-animal.state-machine';
import {
  RESERVED_ANIMALS,
  type ReservedAnimalRepository,
} from '../domain/ports/reserved-animal-repository.port';
import {
  RESERVED_ANIMAL_VENDORS,
  type ReservedAnimalVendors,
} from '../domain/ports/reserved-animal-vendors.port';
import type { LinkAnimalOccasionCommand } from './link-animal-occasion-command.type';
import { loadOneAnimalView } from './load-one-animal-view';
import { ReservedAnimalViewLoader } from './reserved-animal-view-loader';
import type { ReservedAnimalView } from './reserved-animal-view.type';

/**
 * The customer links a paid-deposit animal to one of their open occasion requests
 * (animals.md §4.4), in one transaction: FEATURE_DISABLED (`details.feature: "occasions"`)
 * while the `occasions` flag is off (C11); NOT_FOUND for another customer's animal or
 * request; the request locked first (`LockOccasionRequestForLinkUseCase`), then the
 * animal; ANIMAL_STATUS_CONFLICT unless `deposit_paid`; ANIMAL_NOT_LINKABLE with
 * `details.reason`: `vendor_not_platform` (D7), `occasion_not_open` (not `needs_quote`,
 * A2), `occasion_has_animal`; ANIMAL_OCCASION_COOKED (409) for a request with a cooked line. The animal becomes `linked_occasion`; its deposit and credit
 * then count as paid toward the request (the occasions module reads them).
 */
@Injectable()
export class LinkAnimalOccasionUseCase {
  constructor(
    @Inject(RESERVED_ANIMALS)
    private readonly animals: Pick<
      ReservedAnimalRepository,
      'findForUser' | 'lockForWrite' | 'save'
    >,
    @Inject(RESERVED_ANIMAL_VENDORS)
    private readonly vendors: ReservedAnimalVendors,
    @Inject(LockOccasionRequestForLinkUseCase)
    private readonly requests: Pick<
      LockOccasionRequestForLinkUseCase,
      'execute'
    >,
    @Inject(FeatureFlagsService)
    private readonly flags: Pick<FeatureFlagsService, 'assertEnabled'>,
    @Inject(TransactionRunner)
    private readonly transactions: Pick<TransactionRunner, 'run'>,
    @Inject(ReservedAnimalViewLoader)
    private readonly views: Pick<ReservedAnimalViewLoader, 'load'>,
  ) {}

  async execute(input: LinkAnimalOccasionCommand): Promise<ReservedAnimalView> {
    await this.flags.assertEnabled('occasions');
    const animal = await this.transactions.run(async () => {
      const owned = await this.animals.findForUser(
        input.animalId,
        input.userId,
      );
      if (owned === null) throw new AppError(ErrorCode.NOT_FOUND);
      const refusal = await this.requests.execute(
        input.userId,
        input.occasionRequestId,
      );
      const locked = await this.animals.lockForWrite(owned.id);
      if (locked === null) throw new AppError(ErrorCode.NOT_FOUND);
      const linked = ReservedAnimalStateMachine.linkOccasion(
        locked,
        input.occasionRequestId,
      );
      const vendor = (await this.vendors.vendorsOf([locked.vendorId])).get(
        locked.vendorId,
      );
      const reason =
        vendor?.isPlatform === true ? refusal : 'vendor_not_platform';
      if (reason === 'occasion_cooked')
        throw new AppError(ErrorCode.ANIMAL_OCCASION_COOKED);
      if (reason !== null)
        throw new AppError(ErrorCode.ANIMAL_NOT_LINKABLE, {
          details: { reason },
        });
      return this.animals.save(linked);
    });
    return loadOneAnimalView(this.views, animal, 'customer');
  }
}
