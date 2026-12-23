import type { OccasionLineChoice } from '../domain/occasion-line-choice.type';

/** One line of a `POST` or `/estimate`: the choice and its cook dish (refused until #126). */
export type OccasionDraftLineCommand = OccasionLineChoice &
  Readonly<{ cookDishId: string | null }>;
