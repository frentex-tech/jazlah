import { Inject, Injectable } from '@nestjs/common';
import { AppError } from '@common/errors/app-error';
import { ErrorCode } from '@common/errors/error-code.enum';
import type { PageRequest } from '@common/pagination/page-request.type';
import { CLOCK, type Clock } from '@common/time/clock.port';
import {
  CHARITY_CONTRIBUTIONS,
  type CharityContributionRepository,
} from '../domain/ports/charity-contribution.repository.port';
import {
  CHARITY_CUSTOMER_NAMES,
  type CharityCustomerNames,
} from '../domain/ports/charity-customer-names.port';
import {
  CHARITY_SACRIFICES,
  type CharitySacrificeRepository,
} from '../domain/ports/charity-sacrifice.repository.port';
import type { AdminCharityContributionPageView } from './admin-charity-contribution-view.type';

/** An admin reads who bought which shares of a sacrifice, newest first; NOT_FOUND for an unknown sacrifice. */
@Injectable()
export class ListSacrificeContributionsUseCase {
  constructor(
    @Inject(CHARITY_SACRIFICES)
    private readonly sacrifices: Pick<
      CharitySacrificeRepository,
      'findSacrifice'
    >,
    @Inject(CHARITY_CONTRIBUTIONS)
    private readonly contributions: Pick<
      CharityContributionRepository,
      'listOfSacrifice'
    >,
    @Inject(CHARITY_CUSTOMER_NAMES)
    private readonly customers: CharityCustomerNames,
    @Inject(CLOCK) private readonly clock: Clock,
  ) {}

  async execute(
    sacrificeId: string,
    page: PageRequest,
  ): Promise<AdminCharityContributionPageView> {
    if (
      (await this.sacrifices.findSacrifice(sacrificeId, this.clock.now())) ===
      null
    )
      throw new AppError(ErrorCode.NOT_FOUND);
    const found = await this.contributions.listOfSacrifice(sacrificeId, page);
    const names = await this.customers.namesOf([
      ...new Set(found.items.map((item) => item.userId)),
    ]);
    return { page: found, names };
  }
}
