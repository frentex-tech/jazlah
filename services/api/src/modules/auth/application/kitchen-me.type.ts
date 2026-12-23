import type { KitchenSummary } from '@common/auth/kitchen-summary.type';
import type { CurrentUserProfile } from './current-user-profile.type';

/** The signed-in kitchen user, with the kitchen they work for (null: none, or the flag is off). */
export type KitchenMe = CurrentUserProfile &
  Readonly<{ kitchen: KitchenSummary | null }>;
