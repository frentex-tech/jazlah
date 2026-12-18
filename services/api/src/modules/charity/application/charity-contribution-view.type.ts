import type { CharityContribution } from '../domain/charity-contribution.type';
import type { CharitySacrifice } from '../domain/charity-sacrifice.type';

/** A contribution with its sacrifice as it is now. */
export type CharityContributionView = Readonly<{
  contribution: CharityContribution;
  sacrifice: CharitySacrifice;
  maxSharesPerContribution: number;
}>;
