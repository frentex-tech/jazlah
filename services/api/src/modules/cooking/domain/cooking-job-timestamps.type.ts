/** When each step of a cooking job happened (UTC); each null until then. */
export type CookingJobTimestamps = Readonly<{
  assignedAt: Date | null;
  meatPreparingAt: Date | null;
  meatSentAt: Date | null;
  meatReceivedAt: Date | null;
  cookingAt: Date | null;
  readyAt: Date | null;
  pickedUpAt: Date | null;
  deliveredAt: Date | null;
  cancelledAt: Date | null;
}>;
