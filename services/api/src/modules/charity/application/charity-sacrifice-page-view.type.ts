import type { Page } from '@common/pagination/page.type';
import type { CharitySacrifice } from '../domain/charity-sacrifice.type';

/** One page of sacrifices, with the cap per contribution they are sold under. */
export type CharitySacrificePageView = Readonly<{
  page: Page<CharitySacrifice>;
  maxSharesPerContribution: number;
}>;
