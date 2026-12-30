/** Why a request can't take an animal (animals.md §4.4, `ANIMAL_NOT_LINKABLE`'s `details.reason`). */
export type OccasionLinkRefusal =
  'occasion_not_open' | 'occasion_has_animal' | 'occasion_cooked';
