import { adhaCheckoutDayOf } from './adha-checkout-day-of';
import type { AdhaDayRules } from './adha-day-rules.type';
import type { CheckoutDay } from './checkout-day.type';

/**
 * The days an Adha cart can be fulfilled on (#131, adha contract §4.3): the season days
 * only, in date order, as `adhaCheckoutDayOf` decides each; a day whose methods exclude
 * the cart's method is left out. The booking horizon, the closed days and the ordinary
 * day capacity do not apply.
 */
export function computeAdhaCheckoutDays(rules: AdhaDayRules): CheckoutDay[] {
  return rules.season.days
    .filter((day) => day.methods === 'both' || day.methods === rules.method)
    .map((day) => adhaCheckoutDayOf(day, rules));
}
