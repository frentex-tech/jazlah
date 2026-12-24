/** The customer pays a part of a request (contract §5.1), with its `Idempotency-Key`. */
export type PayOccasionCommand = Readonly<{
  userId: string;
  requestId: string;
  idempotencyKey: string;
  part: 'deposit' | 'balance' | 'full';
  method: 'mada' | 'card';
  /** `web` returns the browser to the web result page in `locale`. */
  channel: 'app' | 'web';
  locale: 'ar' | 'en';
}>;
