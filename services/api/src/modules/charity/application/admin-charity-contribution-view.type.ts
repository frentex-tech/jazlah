import type { Page } from '@common/pagination/page.type';
import type { CharityContribution } from '../domain/charity-contribution.type';

/** One page of a sacrifice's contributions with their customers' names. */
export type AdminCharityContributionPageView = Readonly<{
  page: Page<CharityContribution>;
  names: ReadonlyMap<string, string | null>;
}>;
