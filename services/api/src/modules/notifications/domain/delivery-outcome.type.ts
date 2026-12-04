export type DeliveryOutcome = Readonly<{
  status: 'sent' | 'pending' | 'failed';
  reason: string | null;
  messageId: string | null;
  nextAttemptAt: Date;
}>;
