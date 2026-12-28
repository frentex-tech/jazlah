import { depositDueSoonLead } from './deposit-due-soon-lead';

/** Whether `now` is within the lead before `dueAt` and not yet past it (the caller checks the animal is still `reserved` and unnotified). */
export function isDepositDueSoon(
  dueAt: Date,
  now: Date,
  depositPayHours: number,
): boolean {
  const left = dueAt.getTime() - now.getTime();
  return left > 0 && left <= depositDueSoonLead(depositPayHours);
}
