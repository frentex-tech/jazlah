import { Money } from '@common/money/money';

/**
 * The visit fee an animal takes as credit (animals.md §3.1, A1): the booking's free credit,
 * capped at agreed − deposit so deposit + credit never pass the agreed price; never below 0.
 */
export function animalVisitCredit(
  bookingFeeCredit: Money,
  agreedPrice: Money,
  deposit: Money,
): Money {
  const room = agreedPrice.subtract(deposit);
  const credit = bookingFeeCredit.isGreaterThan(room) ? room : bookingFeeCredit;
  return credit.isLessThan(Money.zero()) ? Money.zero() : credit;
}
