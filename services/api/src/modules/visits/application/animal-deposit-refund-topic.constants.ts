/** The outbox topic a deposit's provider refund waits on (animals.md §3.1); payload `{ paymentId, animalId, kind }`, `kind` `deposit` (a vendor cancel) or `late` (a late capture). */
export const ANIMAL_DEPOSIT_REFUND_TOPIC = 'payments.animal-deposit-refund';
