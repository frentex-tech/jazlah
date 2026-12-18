import type { CharitySacrifice } from '../domain/charity-sacrifice.type';

/** A sacrifice with the cap per contribution it is sold under. */
export type CharitySacrificeView = Readonly<{
  sacrifice: CharitySacrifice;
  maxSharesPerContribution: number;
}>;
